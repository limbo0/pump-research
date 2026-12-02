// `npm run ledger`: fetch the on-chain facts of what each recorded coin's own dev wallets did (read-only RPC).
//   npm run ledger -- [run files…] [--since-days 7] [--settle-days 30] [--concurrency N (default 8 per endpoint, 1 on the public RPC)] [--limit N] [--max-minutes M] [--out-dir data/ledgers] [--refetch] [--no-budget]
// --max-minutes: stop taking new coins after M minutes and save (the next run continues: it's incremental). The workflow sets it below its job timeout.
//   env: SOLANA_RPC_URL (needs transaction history: Helius works; the public RPC works too, slowly)
// Default input: the full runs in ./data (same choice as `npm run refresh`). Writes data/ledgers/<run id>.json, one per run.
//
// For every coin it follows the token accounts of the dev wallets (devWallet, deployer, creator) for that mint:
// getSignaturesForAddress on each account (only this coin's buys, sells, transfers and closes touch it) plus the create tx,
// then getTransaction for each new signature, parsed by ledger-core.ts (balances + Pump event logs; nothing estimated).
// Incremental: each account keeps the newest signature fetched; a re-run fetches only newer transactions. A coin is re-checked while
// it is younger than --since-days, or its outcome isn't settled (open, moved, unresolved) and it is younger than --settle-days.
// --refetch: fetch and parse every coin's transactions again from scratch (after a change to the parser in ledger-core.ts).
import { existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ataOf } from "./pda";
import { defaultConcurrency, poolExhausted, poolSummary, rpc, rpcCalls, rpcHosts } from "./rpc";
import { applyBudgets } from "./rpc-usage";
import { pickFullRuns, readJson, runId } from "./runs";
import { FAILED_FETCH_MAX, type LedgerCoin, type LedgerFile, mergeLedgers, parseTx, summarize } from "./ledger-core";
import type { CoinRecord, RunFile } from "./types";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  "since-days": { type: "string", default: "7" }, "settle-days": { type: "string", default: "30" }, concurrency: { type: "string" },
  limit: { type: "string" }, "max-minutes": { type: "string" }, "out-dir": { type: "string", default: "data/ledgers" }, refetch: { type: "boolean", default: false }, "no-budget": { type: "boolean", default: false },
} });
const SINCE_S = Number(a["since-days"]) * 86400, SETTLE_S = Number(a["settle-days"]) * 86400, CONC = a.concurrency ? Number(a.concurrency) : defaultConcurrency(), LIMIT = a.limit ? Number(a.limit) : Infinity, OUT_DIR = a["out-dir"]!;
const SOL_QUOTES = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
const LEGACY_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const now = () => Math.floor(Date.now() / 1000);
const DEADLINE = a["max-minutes"] ? Date.now() + Number(a["max-minutes"]) * 60_000 : Infinity;
let outOfTime = false;

/** Every ledger file for a run id (a local .json and a fetched .json.gz), merged per mint: the most recently checked copy wins. */
function loadLedger(id: string): Map<string, LedgerCoin> {
  const copies = [join(OUT_DIR, `${id}.json`), join(OUT_DIR, `${id}.json.gz`)].filter(existsSync).map((f) => readJson<LedgerFile>(f));
  return new Map(mergeLedgers(id, ...copies).coins.map((c) => [c.mint, c]));
}
/** Mints already followed in other runs' ledgers (overlapping runs record the same coins): not fetched twice. */
function mintsElsewhere(except: string): Set<string> {
  const s = new Set<string>();
  if (!existsSync(OUT_DIR)) return s;
  for (const f of readdirSync(OUT_DIR).filter((x) => /\.json(\.gz)?$/.test(x) && runId(x) !== except))
    for (const c of readJson<LedgerFile>(join(OUT_DIR, f)).coins) s.add(c.mint);
  return s;
}
function save(id: string, coins: Map<string, LedgerCoin>) {
  const lf: LedgerFile = { ...mergeLedgers(id, { version: 1, run: id, updatedAt: 0, coins: [...coins.values()] }), updatedAt: now() };
  mkdirSync(OUT_DIR, { recursive: true });
  const f = join(OUT_DIR, `${id}.json`);
  writeFileSync(f + ".tmp", JSON.stringify(lf)); renameSync(f + ".tmp", f);
}

async function signaturesSince(account: string, until?: string): Promise<{ newest?: string; sigs: { sig: string; failed: boolean }[] }> {
  const sigs: { sig: string; failed: boolean }[] = []; let before: string | undefined, newest: string | undefined;
  for (;;) {
    const page = await rpc<any[]>("getSignaturesForAddress", [account, { limit: 1000, commitment: "finalized", ...(until ? { until } : {}), ...(before ? { before } : {}) }]);
    if (page.length) { newest ??= page[0].signature; before = page.at(-1).signature; }
    sigs.push(...page.map((p) => ({ sig: p.signature as string, failed: p.err != null })));
    if (page.length < 1000) return { newest, sigs };
  }
}

async function follow(c: CoinRecord, prev: LedgerCoin | undefined): Promise<LedgerCoin> {
  const devWallet = c.devWallet ?? c.creator, deployer = c.deployer ?? c.creator;
  const wallets = [...new Set([devWallet, deployer, c.creator])];
  const base: LedgerCoin = prev ?? { mint: c.mint, t0: c.t0, createSig: c.sig, deployer, wallets, accounts: [], checkedAt: 0, txs: [] };
  if (c.quoteMint && !SOL_QUOTES.has(c.quoteMint)) return { ...base, skip: `quoted in ${c.quoteMint}, not SOL`, checkedAt: now() };
  if (!base.accounts.length) {
    // devAta is stored by the collector. The other wallets' accounts need the coin's token program (older run files: plain coins, one wallet).
    base.accounts.push({ owner: devWallet, account: c.devAta });
    for (const w of wallets.filter((x) => x !== devWallet))
      base.accounts.push({ owner: w, account: await ataOf(w, c.mint, c.tokenProgram ?? LEGACY_TOKEN_PROGRAM) });
  }
  const have = new Set(base.txs.map((t) => t.sig));
  const fresh = new Set<string>(have.has(c.sig) ? [] : [c.sig]), failed = new Set<string>();
  const cursors: string[] = [];
  for (const acc of base.accounts) {
    const { newest, sigs } = await signaturesSince(acc.account, acc.until);
    for (const s of sigs) if (!have.has(s.sig) && s.sig !== c.sig) (s.failed ? failed : fresh).add(s.sig);
    cursors.push(newest ?? acc.until ?? "");
  }
  // Failed txs only cost their payer the fee. A few are fetched (a dev's own failed tx is a fact of its result); thousands are bots
  // probing the dev's account (seen on coins that pumped): counted, not fetched, so one coin can't cost thousands of calls.
  let skipped = 0;
  if (failed.size <= FAILED_FETCH_MAX) for (const s of failed) fresh.add(s); else skipped = failed.size;
  const txs = [...base.txs];
  let missing = false;
  for (const sig of fresh) {
    const tx = await rpc<any>("getTransaction", [sig, { encoding: "json", maxSupportedTransactionVersion: 1, commitment: "finalized" }]);
    if (!tx) { missing = true; continue; } // not available yet: keep the old cursors so the next run asks again
    txs.push(parseTx(tx, sig, c.mint, wallets));
  }
  txs.sort((x, y) => x.slot - y.slot || (x.idx ?? 0) - (y.idx ?? 0) || (x.sig < y.sig ? -1 : 1));
  const accounts = base.accounts.map((acc, i) => ({ ...acc, ...(missing ? {} : cursors[i] ? { until: cursors[i] } : {}) }));
  // Counted only when the cursors move on; otherwise the next run sees the same failed signatures again.
  const failedSkipped = (base.failedSkipped ?? 0) + (missing ? 0 : skipped);
  return { ...base, accounts, wallets, txs, ...(failedSkipped ? { failedSkipped } : {}), checkedAt: now() };
}

async function main() {
  if (!a["no-budget"]) await applyBudgets("ledger"); // per-endpoint budget from the providers' usage (rpc-usage.ts); the job stops when it's used up
  const files = positionals.length ? positionals : pickFullRuns("data").runs.map((r) => r.file);
  if (!files.length) { console.error("no run files (run `npm run fetch-data`, or pass files)"); process.exit(1); }
  console.log(`ledger: rpc ${rpcHosts()} (${CONC} workers), ${files.length} run file(s), re-check coins younger than ${SINCE_S / 86400} days, or unsettled and younger than ${SETTLE_S / 86400} days`);
  let budget = LIMIT;
  for (const file of files) {
    const rf = readJson<RunFile>(file), id = runId(file);
    const coins = a.refetch ? new Map<string, LedgerCoin>() : loadLedger(id), elsewhere = mintsElsewhere(id);
    const todo = rf.coins.filter((c) => {
      if (elsewhere.has(c.mint)) return false;
      const prev = coins.get(c.mint);
      if (!prev) return true;
      if (prev.skip) return false;
      const st = summarize(prev).status, age = now() - c.t0;
      // Unsettled coins are re-checked until --settle-days; after that their status stays as of `checkedAt` (e.g. dust never sold).
      return age < SINCE_S || (age < SETTLE_S && (st === "open" || st === "moved" || st === "unresolved"));
    }).slice(0, Math.max(0, budget));
    budget -= todo.length;
    console.log(`${file} → ${join(OUT_DIR, id + ".json")}: ${todo.length} of ${rf.coins.length} coins to fetch (${coins.size} already in the ledger, ${elsewhere.size} mints in other ledgers)`);
    let done = 0, failed = 0, lastSave = Date.now();
    const queue = [...todo];
    await Promise.all(Array.from({ length: CONC }, async () => {
      for (let c = queue.shift(); c; c = queue.shift()) {
        if (Date.now() > DEADLINE || poolExhausted()) { outOfTime = true; queue.unshift(c); break; }
        try { coins.set(c.mint, await follow(c, coins.get(c.mint))); }
        catch (e) { failed++; console.error(`  ${c.mint}: ${(e as Error).message}`); }
        if (++done % 50 === 0 || Date.now() - lastSave > 60_000) { save(id, coins); lastSave = Date.now(); console.log(`  ${done}/${todo.length} coins, ${rpcCalls} RPC calls`); }
      }
    }));
    if (coins.size) save(id, coins); // nothing fetched for this run yet (e.g. stopped at --max-minutes): no empty file to push
    const st = new Map<string, number>();
    for (const c of coins.values()) { const s = summarize(c).status; st.set(s, (st.get(s) ?? 0) + 1); }
    console.log(`  saved ${coins.size} coins (${[...st].sort().map(([k, v]) => `${k} ${v}`).join(", ")})${failed ? `; ${failed} failed (re-run to retry)` : ""}`);
    if (outOfTime) { console.log(`  stopped at ${poolExhausted() ? "this job's RPC budget" : "--max-minutes"}: ${queue.length} coins left in this run file, and any later run files (the next run continues)`); break; }
    if (budget <= 0) break;
  }
  console.log(`${rpcCalls} RPC calls`);
  console.log(`rpc: ${poolSummary()}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
