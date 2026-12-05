// `npm run early-buyers`: who bought each coin in its first seconds, and are they linked to the deployer? (read-only RPC, facts only)
//   npm run early-buyers -- [run files…] [--min-dev-sol 2] [--max-dev-sol 5] [--sample N] [--window-sec 15] [--max-txs 600] [--max-buyers 12]
//                           [--min-buy-sol 0.05] [--funding-txs 3] [--max-pages 20] [--no-outcomes] [--concurrency N (default 8 per endpoint)] [--limit N]
//                           [--max-minutes M] [--out-dir data/early] [--refetch] [--mint <address>]… (only these coins, any dev buy) [--estimate] [--no-gtfa]
//                           [--history-pages 3] [--deployer-history] [--deployer-funding] (only fill in the deployer wallets' history / funding of coins already fetched)
// --no-gtfa: don't use Helius getTransactionsForAddress (the two-step fetch everywhere; to compare the two).
// --estimate: only list each coin's curve signatures (1–2 requests per coin) and print what the full fetch would cost; writes nothing.
//   env: SOLANA_RPC_URL (needs transaction history: Helius works; the public RPC works too, slowly)
// Default input: the full runs in ./data (as `npm run refresh`). Coins: plain SOL, the real dev bought > --min-dev-sol and ≤ --max-dev-sol SOL.
// --sample N takes N of them (sorted by mint, so the same N every time). Writes data/early/<run id>.json; `npm run push-data` uploads it,
// `npm run early-report` reports it. A coin already in a file is not fetched again (its first seconds don't change) unless --refetch.
//
// Per coin (method and labels: early-core.ts):
// 1. getSignaturesForAddress(bonding curve), newest first, back to the create tx (at most --max-pages pages of 1,000, else skipped).
// 1+2 on Helius (2026-12-02): one `getTransactionsForAddress` (full transactions of the curve in the window, oldest first; 10 credits per 100 txs)
//    replaces the signature pages and the per-tx getTransaction calls; other endpoints don't serve it, so the pool sends it to Helius only, and
//    without Helius (or if it fails) the two-step fetch below runs. Same for 4 (the linked buyers' token-account histories).
// 2. getTransaction for the successful ones within --window-sec of the create (at most the first --max-txs: many are bots' txs that succeed without
//    trading, so a busy coin may be covered for fewer seconds: `coveredSec`): every Pump trade of this mint.
// 3. For the --max-buyers largest other buyers that bought ≥ --min-buy-sol (and the deployer), the newest --funding-txs transactions before
//    their buy (one getSignaturesForAddress + up to that many getTransaction): who last sent them SOL. Skipped for buyers already linked by their own tx.
// 3b. The deployer wallet's history before the create: getSignaturesForAddress pages of 1,000 back from the create (at most --history-pages):
//    how many transactions it had and the oldest one's time (the wallet's age, a lower bound when capped). 1–3 requests. --deployer-history
//    fills this in for coins already fetched (no trades refetched) and saves them with a new checkedAt.
// 4. For linked buyers (unless --no-outcomes): all transactions of their token account for this mint: what they made or lost.
// Cost: ~30 requests for a quiet coin, 300–650 for a busy one (hundreds of bots' txs that succeed without trading in its first seconds; no
// per-coin account separates them from trades, so all are fetched). Run --estimate first: it prints the exact count for the coins chosen.
import { existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { type DeployerHistory, type EarlyBuyer, type EarlyCoin, type EarlyFile, type EarlyTrade, type Funding, LINKED, fundingIn, labelBuyers, mergeEarly,
  othersBuying, outcomeOf, parseEarlyTx } from "./early-core";
import { defaultConcurrency, poolExhausted, poolSummary, rpc, rpcCalls, rpcHosts, rpcUrls } from "./rpc";
import { providerOf } from "./rpc-usage";
import { applyBudgets } from "./rpc-usage";

/** Requests issued for one coin (exact, also with several coins fetched at once; retries inside rpc() not counted). */
type Req = <T = any>(method: string, params: unknown[]) => Promise<T>;
function counter(): { req: Req; n: () => number } { let n = 0; return { req: (m, p) => { n++; return rpc(m, p); }, n: () => n }; }
import { pickFullRuns, readJson, runId } from "./runs";
import type { CoinRecord, RunFile } from "./types";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  "min-dev-sol": { type: "string", default: "2" }, "max-dev-sol": { type: "string", default: "5" }, sample: { type: "string" },
  "window-sec": { type: "string", default: "15" }, "max-txs": { type: "string", default: "600" }, "max-buyers": { type: "string", default: "12" }, "min-buy-sol": { type: "string", default: "0.05" }, estimate: { type: "boolean", default: false },
  "funding-txs": { type: "string", default: "3" }, "max-pages": { type: "string", default: "20" }, "no-outcomes": { type: "boolean", default: false },
  concurrency: { type: "string" }, limit: { type: "string" }, "max-minutes": { type: "string" },
  "out-dir": { type: "string", default: "data/early" }, refetch: { type: "boolean", default: false }, mint: { type: "string", multiple: true }, "no-budget": { type: "boolean", default: false },
  "no-gtfa": { type: "boolean", default: false }, "history-pages": { type: "string", default: "3" }, "deployer-history": { type: "boolean", default: false }, "deployer-funding": { type: "boolean", default: false },
} });
const N = (k: keyof typeof a) => Number(a[k]);
const MIN = N("min-dev-sol"), MAX = N("max-dev-sol"), WINDOW = N("window-sec"), MAX_TXS = N("max-txs"), MAX_BUYERS = N("max-buyers");
const MIN_BUY = N("min-buy-sol") * 1e9, FUND_TXS = N("funding-txs"), MAX_PAGES = N("max-pages"), CONC = a.concurrency ? N("concurrency") : defaultConcurrency(), OUT_DIR = a["out-dir"]!;
const PRIOR_LIMIT = 20, OUTCOME_MAX_TXS = 50;
const SOL_QUOTES = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
const now = () => Math.floor(Date.now() / 1000);
const DEADLINE = a["max-minutes"] ? Date.now() + Number(a["max-minutes"]) * 60_000 : Infinity;
const getTx = (req: Req, sig: string) => req<any>("getTransaction", [sig, { encoding: "json", maxSupportedTransactionVersion: 1, commitment: "finalized" }]);

// Helius getTransactionsForAddress: full successful transactions of an address, oldest first. null = not available (no Helius endpoint, or it
// failed once: then this job uses the two-step fetch for the rest, so one bad answer can't stall it).
let gtfa: boolean | null = null; // null: not tried yet
let gtfaCoins = 0;
async function historyFull(req: Req, address: string, filters: object, limit: number): Promise<{ txs: any[]; more: boolean } | null> {
  if (gtfa === null) gtfa = !a["no-gtfa"] && rpcUrls().some((u) => providerOf(u) === "helius");
  if (!gtfa) return null;
  try {
    const r = await req<any>("getTransactionsForAddress", [address, { transactionDetails: "full", sortOrder: "asc", limit, encoding: "json",
      maxSupportedTransactionVersion: 1, commitment: "finalized", filters: { status: "succeeded", ...filters } }]);
    if (!r || !Array.isArray(r.data)) throw new Error("no data array in the answer");
    return { txs: r.data, more: r.data.length >= limit && !!r.paginationToken };
  } catch (e) {
    gtfa = false;
    console.log(`  getTransactionsForAddress unavailable (${String((e as Error)?.message ?? e).replace(/https?:\/\/\S+/g, "<url>").slice(0, 120)}): two-step fetch from now on`);
    return null;
  }
}
const sigOf = (tx: any): string => tx.transaction?.signatures?.[0];

const files = () => existsSync(OUT_DIR) ? readdirSync(OUT_DIR).filter((f) => /\.json(\.gz)?$/.test(f)) : [];
function load(id: string): Map<string, EarlyCoin> {
  const copies = [join(OUT_DIR, `${id}.json`), join(OUT_DIR, `${id}.json.gz`)].filter(existsSync).map((f) => readJson<EarlyFile>(f));
  return new Map(mergeEarly(id, WINDOW, ...copies).coins.map((c) => [c.mint, c]));
}
function save(id: string, coins: Map<string, EarlyCoin>) {
  const ef: EarlyFile = { ...mergeEarly(id, WINDOW, { version: 1, run: id, updatedAt: 0, windowSec: WINDOW, coins: [...coins.values()] }), updatedAt: now() };
  mkdirSync(OUT_DIR, { recursive: true });
  const f = join(OUT_DIR, `${id}.json`);
  writeFileSync(f + ".tmp", JSON.stringify(ef)); renameSync(f + ".tmp", f);
}

/** Who last sent `wallet` SOL before `beforeSig`: the newest --funding-txs successful transactions before it. */
async function funding(req: Req, wallet: string, beforeSig: string, buyTime: number): Promise<Funding> {
  const sigs = await req<any[]>("getSignaturesForAddress", [wallet, { limit: PRIOR_LIMIT, before: beforeSig, commitment: "finalized" }]);
  const f: Funding = { prior: sigs.length, looked: 0 };
  for (const s of sigs.filter((x) => x.err == null).slice(0, FUND_TXS)) {
    const tx = await getTx(req, s.signature); f.looked++;
    const got = tx && fundingIn(tx, wallet);
    if (got) return { ...f, funder: got.funder, sol: got.sol, sig: s.signature, secBefore: buyTime - (tx.blockTime ?? buyTime) };
  }
  return f;
}

/** The deployer's transactions before the create, newest first, up to --history-pages pages of 1,000. */
async function deployerHistory(req: Req, deployer: string, createSig: string): Promise<DeployerHistory> {
  let txs = 0, ok = 0, oldest: number | undefined, before = createSig, more = false;
  for (let p = 0; p < N("history-pages"); p++) {
    const page = await req<any[]>("getSignaturesForAddress", [deployer, { limit: 1000, before, commitment: "finalized" }]);
    txs += page.length; ok += page.filter((s) => s.err == null).length;
    if (page.length) { oldest = page.at(-1).blockTime ?? oldest; before = page.at(-1).signature; }
    more = page.length === 1000;
    if (!more) break;
  }
  return { txs, ok, more, ...(oldest ? { oldest } : {}), checkedAt: now() };
}

/** The curve's signatures, newest first, back to the create tx (null: more than --max-pages pages). */
async function curveSignatures(req: Req, c: CoinRecord): Promise<{ sigs: any[]; create: any } | null> {
  const sigs: any[] = []; let before: string | undefined;
  for (let p = 0; p < MAX_PAGES; p++) {
    const page = await req<any[]>("getSignaturesForAddress", [c.curve, { limit: 1000, commitment: "finalized", ...(before ? { before } : {}) }]);
    sigs.push(...page);
    const create = page.find((s) => s.signature === c.sig);
    if (create || page.length < 1000) return { sigs, create };
    before = page.at(-1).signature;
  }
  return null;
}
const windowOf = (sigs: any[], create: any, createTime: number) =>
  sigs.filter((s) => s.err == null && s.slot >= create.slot && (s.blockTime ?? Infinity) <= createTime + WINDOW).reverse(); // chain order

async function fetchCoin(c: CoinRecord, r0: number): Promise<EarlyCoin> {
  const { req, n } = counter();
  const deployer = c.deployer ?? c.creator, wallets = [...new Set([c.devWallet ?? c.creator, deployer, c.creator])];
  const base: EarlyCoin = { mint: c.mint, t0: c.t0, createSig: c.sig, createSlot: 0, createTime: c.t0, deployer, wallets, devSol0: c.devSol0, r0,
    checkedAt: now(), calls: 0, curveSigs: 0, windowSigs: 0, fetchedTxs: 0, coveredSec: 0, trades: [], buyers: [] };
  let coin: EarlyCoin | undefined;
  // 1+2 on Helius: the curve's full transactions from just before the create to just after the window, oldest first (the create is among them).
  const h = await historyFull(req, c.curve, { blockTime: { gte: c.t0 - 30, lte: c.t0 + WINDOW + 30 } }, Math.min(MAX_TXS, 1000));
  const hc = h?.txs.find((t) => sigOf(t) === c.sig);
  if (h && hc) {
    const createTime = hc.blockTime ?? c.t0;
    const win = h.txs.filter((t) => t.slot >= hc.slot && (t.blockTime ?? Infinity) <= createTime + WINDOW); // chain order (slot, index)
    const last = h.txs.at(-1), capped = h.more && (last.blockTime ?? Infinity) <= createTime + WINDOW;
    const trades = win.flatMap((t) => parseEarlyTx(t, sigOf(t), c.mint, createTime)).sort((x, y) => x.slot - y.slot || (x.idx ?? 0) - (y.idx ?? 0));
    coin = { ...base, createSlot: hc.slot, createTime, curveSigs: 0, windowSigs: win.length, fetchedTxs: win.length,
      coveredSec: capped ? Math.max(0, (last.blockTime ?? createTime) - createTime - 1) : WINDOW, via: "getTransactionsForAddress", trades };
    gtfaCoins++;
  } else {
    // 1. The curve's signatures back to the create tx.
    const cs = await curveSignatures(req, c);
    if (!cs) return { ...base, calls: n(), skip: `more than ${MAX_PAGES * 1000} curve transactions` };
    const { sigs, create } = cs;
    if (!create) return { ...base, curveSigs: sigs.length, calls: n(), skip: "create tx not among the curve's signatures" };
    const createTime = create.blockTime ?? c.t0;
    // 2. The trades in the window.
    const win = windowOf(sigs, create, createTime);
    const trades: EarlyTrade[] = [], fetch = win.slice(0, MAX_TXS);
    let missing = 0;
    // Covered in full: the whole window, or (capped) the seconds before the last fetched tx's second (that second may be cut off).
    const coveredSec = fetch.length === win.length ? WINDOW : Math.max(0, (fetch.at(-1).blockTime ?? createTime) - createTime - 1);
    for (const s of fetch) {
      const tx = await getTx(req, s.signature);
      if (tx) trades.push(...parseEarlyTx(tx, s.signature, c.mint, createTime)); else missing++;
    }
    trades.sort((x, y) => x.slot - y.slot || (x.idx ?? 0) - (y.idx ?? 0));
    coin = { ...base, createSlot: create.slot, createTime, curveSigs: sigs.length, windowSigs: win.length, fetchedTxs: fetch.length,
      coveredSec, ...(missing ? { missingTxs: missing } : {}), trades };
  }
  const createTime = coin.createTime;
  // 3. Funding of the biggest other buyers (not those already linked by their own tx) and of the deployer.
  const pre = labelBuyers(coin);
  const big = [...othersBuying(coin)].filter(([, v]) => v.sol >= MIN_BUY).sort((x, y) => y[1].sol - x[1].sol || (x[0] < y[0] ? -1 : 1)).slice(0, MAX_BUYERS);
  const buyers: EarlyBuyer[] = [];
  for (const [wallet, v] of big) {
    const l = pre.get(wallet)!;
    buyers.push(l === "in the create tx" || l === "signed or paid by a dev wallet" ? { wallet } : { wallet, funding: await funding(req, wallet, v.first.sig, createTime + v.first.t) });
  }
  coin.buyers = buyers;
  // The deployer's funding, always (2026-12-05: was only when a buyer's funding was checked, so coins nobody bought had none and fell out of every
  // funding split; a launch of ours is a deployer's funding choice, so it's needed for every coin).
  coin.deployerFunding = await funding(req, deployer, c.sig, createTime);
  coin.deployerHistory = await deployerHistory(req, deployer, c.sig);
  // 4. What the linked buyers did with their tokens.
  if (!a["no-outcomes"]) {
    const labels = labelBuyers(coin);
    for (const b of buyers) {
      const acct = coin.trades.find((t) => t.user === b.wallet && t.account)?.account;
      if (!acct || !LINKED.has(labels.get(b.wallet)!)) continue;
      const ho = await historyFull(req, acct, {}, OUTCOME_MAX_TXS);
      if (ho) { b.outcome = outcomeOf(ho.txs, b.wallet, acct, c.mint, !ho.more); continue; }
      const list: any[] = []; let bef: string | undefined;
      for (let p = 0; p < 5; p++) {
        const page = await req<any[]>("getSignaturesForAddress", [acct, { limit: 1000, commitment: "finalized", ...(bef ? { before: bef } : {}) }]);
        list.push(...page.filter((s) => s.err == null)); if (page.length < 1000) break; bef = page.at(-1).signature;
      }
      const ok = list.reverse().slice(0, OUTCOME_MAX_TXS), txs: any[] = [];
      for (const s of ok) { const tx = await getTx(req, s.signature); if (tx) txs.push(tx); }
      b.outcome = outcomeOf(txs, b.wallet, acct, c.mint, list.length <= OUTCOME_MAX_TXS && txs.length === ok.length);
    }
  }
  return { ...coin, checkedAt: now(), calls: n() };
}

/** The coins a shadow session watched (`npm run shadow`, bundles left out), as the run-file fields fetchCoin reads: their early facts go to
 * early/shadow-<session>.json, so a session can be joined with the facts without a collect run beside it. t0 = when the create arrived here (±1 s
 * of its block time; the history window has 30 s of margin). The spec filter was applied live, so --min/--max-dev-sol don't apply. */
function shadowCoins(sf: { coins: { mint: string; sig: string; curve: string; deployer: string; devWallet: string; creator?: string; wallets: string[];
  devSol0: number; devTokens0: number; r0: number; uri: string; symbol: string; createMs: number; bundle?: string[] }[] }): CoinRecord[] {
  return sf.coins.filter((c) => !c.bundle && (!a.mint || a.mint.includes(c.mint))).map((c) => ({
    mint: c.mint, sig: c.sig, curve: c.curve, deployer: c.deployer, devWallet: c.devWallet, creator: c.creator ?? c.wallets[c.wallets.length - 1],
    devSol0: c.devSol0, devTokens0: c.devTokens0, r0: c.r0, uri: c.uri, symbol: c.symbol, t0: Math.round(c.createMs / 1000) }) as unknown as CoinRecord);
}

async function main() {
  // 2026-12-05: "<session file> --deployer-history" ran the fill mode, fetched nothing ("done: 0 coins") and the job still succeeded. New fetches
  // record the deployer's history and funding anyway, so the flags only fill in older coins: refuse run files with them.
  if ((a["deployer-history"] || a["deployer-funding"]) && positionals.length) {
    console.error("--deployer-history / --deployer-funding only fill in coins already fetched (new fetches record both): drop the flag to fetch "
      + positionals.join(", ") + ", or drop the files to fill in older coins."); process.exit(2); }
  if (!a["no-budget"]) await applyBudgets("early-buyers"); // per-endpoint budget from the providers' usage; the job stops when it's used up
  if (a["deployer-history"] || a["deployer-funding"]) return fillDeployer();
  const runFiles = positionals.length ? positionals : pickFullRuns("data").runs.map((r) => r.file);
  if (!runFiles.length) { console.error("no run files (run `npm run fetch-data`, or pass files)"); process.exit(1); }
  // Candidates across all run files, one per mint (the first run file that has it), minus coins already fetched.
  const done = new Set<string>();
  if (!a.refetch) for (const f of files()) for (const c of readJson<EarlyFile>(join(OUT_DIR, f)).coins) if (!c.skip) done.add(c.mint);
  const cands: { id: string; c: CoinRecord; r0: number }[] = [], seen = new Set<string>();
  for (const file of runFiles) {
    const rf = readJson<RunFile>(file), id = runId(file), R0 = Number(rf.params?.initialRealTokenReserves ?? 0);
    if ((rf as any).kind === "shadow") { for (const c of shadowCoins(rf as any)) if (!seen.has(c.mint)) { seen.add(c.mint); cands.push({ id: `shadow-${id}`, c, r0: c.r0! }); } continue; }
    for (const c of rf.coins) {
      if (seen.has(c.mint)) continue; seen.add(c.mint);
      if (c.mayhem || c.holderReward || (c.quoteMint && !SOL_QUOTES.has(c.quoteMint))) continue; // plain SOL only
      if (a.mint ? !a.mint.includes(c.mint) : !(c.devTokens0 > 0 && c.devSol0 > MIN && c.devSol0 <= MAX)) continue;
      cands.push({ id, c, r0: c.r0 ?? R0 });
    }
  }
  cands.sort((x, y) => (x.c.mint < y.c.mint ? -1 : 1));
  const picked = (a.sample ? cands.slice(0, Number(a.sample)) : cands).filter((x) => !done.has(x.c.mint)).slice(0, a.limit ? Number(a.limit) : Infinity);
  console.log(`early-buyers: rpc ${rpcHosts()} (${CONC} workers); ${cands.length} plain SOL coins with a dev buy of ${MIN}–${MAX} SOL in ${runFiles.length} run file(s);`
    + ` ${a.sample ? `sample ${a.sample}; ` : ""}${picked.length} to fetch (window ${WINDOW} s, ≤ ${MAX_TXS} txs, ≤ ${MAX_BUYERS} buyers checked, ${FUND_TXS} funding txs each)`);
  if (a.estimate) return estimate(picked.map((x) => x.c));
  const byRun = new Map<string, Map<string, EarlyCoin>>();
  const store = (id: string) => { if (!byRun.has(id)) byRun.set(id, load(id)); return byRun.get(id)!; };
  let n = 0, failed = 0, lastSave = Date.now(), outOfTime = false;
  const queue = [...picked];
  await Promise.all(Array.from({ length: CONC }, async () => {
    for (let x = queue.shift(); x; x = queue.shift()) {
      if (Date.now() > DEADLINE || poolExhausted()) { outOfTime = true; queue.unshift(x); break; }
      try {
        const ec = await fetchCoin(x.c, x.r0); store(x.id).set(ec.mint, ec);
        const L = labelBuyers(ec), linked = [...L.values()].filter((l) => LINKED.has(l)).length;
        console.log(`  ${x.c.mint}: ${ec.skip ?? `${ec.trades.length} trades in ${ec.fetchedTxs}/${ec.windowSigs} txs (first ${ec.coveredSec} s), ${L.size} other buyers (${linked} linked)`}, ${ec.calls} requests`);
      } catch (e) { failed++; console.error(`  ${x.c.mint}: ${(e as Error).message}`); }
      if (++n % 25 === 0 || Date.now() - lastSave > 60_000) { for (const [id, m] of byRun) save(id, m); lastSave = Date.now(); console.log(`  ${n}/${picked.length} coins, ${rpcCalls} RPC requests`); }
    }
  }));
  for (const [id, m] of byRun) if (m.size) save(id, m);
  console.log(`saved ${n - failed} coins to ${OUT_DIR}${failed ? `; ${failed} failed (re-run to retry)` : ""}${outOfTime ? `; stopped at ${poolExhausted() ? "this job's RPC budget" : "--max-minutes"} with ${queue.length} left (re-run continues)` : ""}`);
  if (gtfaCoins) console.log(`${gtfaCoins} coins' windows fetched with Helius getTransactionsForAddress (one request each)`);
  console.log(`rpc: ${poolSummary()}`);
  console.log(`${rpcCalls} RPC requests (${picked.length ? (rpcCalls / Math.max(1, n)).toFixed(0) : 0} per coin)`);
}
/** --deployer-history / --deployer-funding: the deployer wallets' history / funding for coins already in OUT_DIR that lack it (trades aren't refetched). */
async function fillDeployer() {
  const H = !!a["deployer-history"], F = !!a["deployer-funding"];
  const lacks = (c: EarlyCoin) => (H && !c.deployerHistory) || (F && !c.deployerFunding);
  const ids = [...new Set(files().map((f) => f.replace(/\.json(\.gz)?$/, "")))].sort();
  const todo: { id: string; c: EarlyCoin }[] = [];
  const byRun = new Map(ids.map((id) => [id, load(id)]));
  for (const [id, m] of byRun) for (const c of m.values()) if (!c.skip && lacks(c) && (!a.mint || a.mint.includes(c.mint))) todo.push({ id, c });
  const list = todo.slice(0, a.limit ? Number(a.limit) : Infinity);
  console.log(`deployer ${[H && "history", F && "funding"].filter(Boolean).join(" + ")}: rpc ${rpcHosts()} (${CONC} workers); ${list.length} of ${todo.length} coins without it`
    + (H ? ` (history: ≤ ${N("history-pages")} pages of 1,000 each)` : ""));
  let n = 0, failed = 0, lastSave = Date.now(), stopped = false;
  const queue = [...list];
  await Promise.all(Array.from({ length: CONC }, async () => {
    for (let x = queue.shift(); x; x = queue.shift()) {
      if (Date.now() > DEADLINE || poolExhausted()) { stopped = true; queue.unshift(x); break; }
      try {
        const m = byRun.get(x.id)!, c = { ...m.get(x.c.mint)! };
        if (H && !c.deployerHistory) c.deployerHistory = await deployerHistory(rpc, c.deployer, c.createSig);
        if (F && !c.deployerFunding) c.deployerFunding = await funding(rpc, c.deployer, c.createSig, c.createTime);
        m.set(c.mint, { ...c, checkedAt: now() });
      }
      catch (e) { failed++; console.error(`  ${x.c.mint}: ${(e as Error).message}`); }
      if (++n % 100 === 0 || Date.now() - lastSave > 60_000) { for (const [id, m] of byRun) save(id, m); lastSave = Date.now(); console.log(`  ${n}/${list.length} coins, ${rpcCalls} RPC requests`); }
    }
  }));
  for (const [id, m] of byRun) if (m.size) save(id, m);
  console.log(`done: ${n - failed} coins${failed ? `, ${failed} failed (re-run to retry)` : ""}${stopped ? `; stopped at ${poolExhausted() ? "this job's RPC budget" : "--max-minutes"} with ${queue.length} left (re-run to continue)` : ""}`);
  console.log(`rpc: ${poolSummary()}`);
}

/** --estimate: the curve signatures only (1–2 requests per coin), then what the full fetch would cost. Writes nothing. */
async function estimate(coins: CoinRecord[]) {
  const q = (xs: number[], f: number) => { const s = [...xs].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * f))] : 0; };
  let pages = 0, txs = 0, capped = 0, skipped = 0, done = 0; const wins: number[] = [];
  await Promise.all(Array.from({ length: CONC }, async () => {
    for (let c = coins.shift(); c; c = coins.shift()) {
      const { req, n } = counter();
      try {
        const cs = await curveSignatures(req, c); pages += n();
        if (!cs || !cs.create) { skipped++; continue; }
        const w = windowOf(cs.sigs, cs.create, cs.create.blockTime ?? c.t0).length;
        wins.push(w); txs += Math.min(w, MAX_TXS); if (w > MAX_TXS) capped++;
      } catch (e) { skipped++; console.error(`  ${c.mint}: ${(e as Error).message}`); }
      if (++done % 50 === 0) console.log(`  ${done} coins looked at, ${rpcCalls} requests`);
    }
  }));
  const fund = MAX_BUYERS * (1 + FUND_TXS) + 1 + FUND_TXS; // upper bound per coin for the funding checks (buyers ≥ --min-buy-sol only)
  console.log(`\nestimate for ${wins.length} coins (${skipped} would be skipped: > ${MAX_PAGES * 1000} curve txs, create not found or errors):`);
  console.log(`  successful txs in the first ${WINDOW} s per coin: median ${q(wins, 0.5)}, 90th pct ${q(wins, 0.9)}, max ${q(wins, 1)}; ${capped} coins above --max-txs ${MAX_TXS} (covered for fewer seconds)`);
  console.log(`  requests: ${pages} signature pages + ${txs} getTransaction (exact) + funding/outcome checks (at most ${fund} per coin, typically 20–50)`);
  console.log(`  total ≈ ${(pages + txs + 35 * wins.length).toLocaleString("en-US")} (range ${(pages + txs + 15 * wins.length).toLocaleString("en-US")}–${(pages + txs + fund * wins.length).toLocaleString("en-US")}); this estimate used ${rpcCalls} requests.`);
  console.log(`rpc: ${poolSummary()}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
