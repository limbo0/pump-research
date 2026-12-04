// `npm run bots`: the bots that buy coins in their first seconds: who they are, what triggers them, how they exit and what they make (facts).
//   npm run bots -- [early files/dirs] [--ledgers data/ledgers] [--bots-dir data/bots] [--min-coins 3] [--min-deployers 3] [--max-pairs N]
//                   [--concurrency N] [--max-minutes M] [--refetch] [--report-only] [--no-report]
//   env (fetching only): SOLANA_RPC_URL… (needs transaction history)
// A **bot** here = a wallet that bought in the early window (`npm run early-buyers`) of ≥ --min-coins coins of ≥ --min-deployers different deployers and was
// never linked to a deployer (early-core.ts labels). Buying early across unrelated deployers' coins is what a bot that would also buy *our* coin does.
// Fetch (read-only): for each (bot, coin), every transaction of the bot's token account for that mint → its trades of that coin (early-core `outcomeOf`):
// SOL in and out, sells, first buy / first and last sell times, whether it still holds. ~2–5 requests per pair. Saved to <bots-dir>/bots.json (merged per pair;
// `npm run push-data` → bots/bots.json.gz on the data branch). Already fetched pairs are skipped unless --refetch, or the bot still held tokens then.
// Report (offline): reports/bots/<ts>.md: how much early buying bots do and on which coins (their trigger), the registry (each bot's entries, exits, win
// rate, P&L), what their strategies have in common, and operators (bots sharing a funder). Facts only; "bot" is this behavioural definition, not a proof.
import { existsSync, mkdirSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { type BotFile, type BotPair, type EarlyCoin, type EarlyFile, LINKED, labelBuyers, mergeBots, othersBuying, outcomeOf, operatorWallets } from "./early-core";
import { type LedgerFile, summarize } from "./ledger-core";
import { defaultConcurrency, poolExhausted, poolSummary, rpc, rpcCalls, rpcHosts } from "./rpc";
import { applyBudgets } from "./rpc-usage";
import { readJson } from "./runs";
import { toolOf } from "./features";
import { isSpecLaunch, unlinkedPath } from "./spec";
import type { RunFile } from "./types";
import { istDay, istTime } from "./time";
import { writeReport } from "./reports";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  ledgers: { type: "string", multiple: true, default: ["data/ledgers"] }, "bots-dir": { type: "string", default: "data/bots" }, runs: { type: "string", default: "data" },
  "min-coins": { type: "string", default: "3" }, "min-deployers": { type: "string", default: "3" }, "max-pairs": { type: "string" },
  concurrency: { type: "string" }, "max-minutes": { type: "string" }, refetch: { type: "boolean", default: false },
  "report-only": { type: "boolean", default: false }, "no-report": { type: "boolean", default: false }, "no-budget": { type: "boolean", default: false },
} });
const MIN_COINS = Number(a["min-coins"]), MIN_DEP = Number(a["min-deployers"]), DIR = a["bots-dir"]!, FILE = join(DIR, "bots.json");
const DEADLINE = a["max-minutes"] ? Date.now() + Number(a["max-minutes"]) * 60_000 : Infinity;
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];
const now = () => Math.floor(Date.now() / 1000);

// ---------- the early coins and the bots in them ----------
const coins = new Map<string, EarlyCoin>();
for (const f of (positionals.length ? positionals : ["data/early"]).flatMap(walk).sort()) {
  const ef = readJson<EarlyFile>(f); if (ef.version !== 1 || !Array.isArray(ef.coins)) continue;
  for (const c of ef.coins) { const o = coins.get(c.mint); if (!c.skip && (!o || c.checkedAt > o.checkedAt)) coins.set(c.mint, c); }
}
if (!coins.size) { console.error("no early-buyer data (run `npm run early-buyers`, or `npm run fetch-data`)"); process.exit(1); }
interface Entry { mint: string; deployer: string; devSol0: number; slots: number; t: number; sol: number; account?: string; funder?: string }
const entries = new Map<string, Entry[]>(), linkedSomewhere = new Set<string>();
// One operator's wallets that follow its own series of launches (same exact dev buy) are not bots: linked, left out (early-core.ts operatorWallets).
const operators = operatorWallets([...coins.values()]);
for (const c of [...coins.values()].sort((x, y) => (x.mint < y.mint ? -1 : 1))) {
  const labels = labelBuyers(c, operators);
  for (const [w, v] of othersBuying(c)) {
    if (v.sol <= 0) continue;
    if (LINKED.has(labels.get(w)!)) { linkedSomewhere.add(w); continue; }
    const acct = c.trades.find((t) => t.user === w && t.account)?.account;
    const funder = c.buyers.find((b) => b.wallet === w)?.funding?.funder;
    entries.set(w, [...(entries.get(w) ?? []), { mint: c.mint, deployer: c.deployer, devSol0: c.devSol0, slots: v.first.slot - c.createSlot, t: v.first.t, sol: v.sol, account: acct, funder }]);
  }
}
const bots = new Map([...entries].filter(([w, es]) => !linkedSomewhere.has(w) && es.length >= MIN_COINS && new Set(es.map((e) => e.deployer)).size >= MIN_DEP));

// ---------- fetch each (bot, coin) ----------
const loadFile = (): BotFile => mergeBots(...[FILE, FILE + ".gz"].filter(existsSync).map((f) => readJson<BotFile>(f)));
let store = loadFile();
function save() { mkdirSync(DIR, { recursive: true }); writeFileSync(FILE + ".tmp", JSON.stringify({ ...store, updatedAt: now() })); renameSync(FILE + ".tmp", FILE); }
async function fetchPair(wallet: string, e: Entry): Promise<BotPair> {
  const base = { wallet, mint: e.mint, account: e.account!, checkedAt: now() };
  const list: any[] = []; let before: string | undefined;
  for (let p = 0; p < 5; p++) {
    const page = await rpc<any[]>("getSignaturesForAddress", [e.account, { limit: 1000, commitment: "finalized", ...(before ? { before } : {}) }]);
    list.push(...page.filter((s) => s.err == null)); if (page.length < 1000) break; before = page.at(-1).signature;
  }
  const want = list.reverse().slice(0, 100), txs: any[] = [];
  for (const s of want) { const tx = await rpc<any>("getTransaction", [s.signature, { encoding: "json", maxSupportedTransactionVersion: 1, commitment: "finalized" }]); if (tx) txs.push(tx); }
  return { ...base, outcome: outcomeOf(txs, wallet, e.account!, e.mint, list.length <= 100 && txs.length === want.length) };
}
async function fetchAll() {
  const have = new Map(store.pairs.map((p) => [`${p.wallet} ${p.mint}`, p]));
  const todo = [...bots].flatMap(([w, es]) => es.filter((e) => e.account).map((e) => ({ w, e })))
    .filter(({ w, e }) => { const p = have.get(`${w} ${e.mint}`); return a.refetch || !p || (p.outcome?.holds ?? 0) > 0; })
    .slice(0, a["max-pairs"] ? Number(a["max-pairs"]) : Infinity);
  const conc = a.concurrency ? Number(a.concurrency) : defaultConcurrency();
  console.log(`bots: rpc ${rpcHosts()} (${conc} workers); ${bots.size} bots in ${coins.size} early coins; ${todo.length} (bot, coin) pairs to fetch`);
  let n = 0, failed = 0, last = Date.now();
  const fresh: BotPair[] = [], queue = [...todo];
  await Promise.all(Array.from({ length: conc }, async () => {
    for (let x = queue.shift(); x; x = queue.shift()) {
      if (Date.now() > DEADLINE || poolExhausted()) { queue.unshift(x); break; }
      try { fresh.push(await fetchPair(x.w, x.e)); } catch (err) { failed++; console.error(`  ${x.w.slice(0, 4)}… ${x.e.mint.slice(0, 4)}…: ${(err as Error).message}`); }
      if (++n % 100 === 0 || Date.now() - last > 60_000) { store = mergeBots(store, { version: 1, updatedAt: 0, pairs: fresh.splice(0) }); save(); last = Date.now(); console.log(`  ${n}/${todo.length} pairs, ${rpcCalls} requests`); }
    }
  }));
  store = mergeBots(store, { version: 1, updatedAt: 0, pairs: fresh }); save();
  console.log(`saved ${store.pairs.length} pairs to ${FILE}${failed ? `; ${failed} failed (re-run to retry)` : ""}${queue.length ? `; stopped at ${poolExhausted() ? "this job's RPC budget" : "--max-minutes"}, ${queue.length} left` : ""}`);
  console.log(`rpc: ${poolSummary()}`);
}

// ---------- report ----------
function report() {
  const out: string[] = [];
  const log = (s = "") => { console.log(s); out.push(s); };
  const pc = (x: number, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "–");
  const SOL = (l: number, d = 2) => (Number.isFinite(l) ? (l / 1e9).toFixed(d) : "–");
  const q = (xs: number[], f: number) => { if (!xs.length) return NaN; const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
  const med = (xs: number[]) => q(xs, 0.5);
  const short = (x: string) => `${x.slice(0, 4)}…${x.slice(-4)}`;
  const n0 = (x: number) => (Number.isFinite(x) ? String(x) : "–");
  const pairs = new Map(store.pairs.map((p) => [`${p.wallet} ${p.mint}`, p]));
  const settled = (p?: BotPair) => !!p?.outcome && p.outcome.complete && p.outcome.holds === 0 && !p.outcome.moved && p.outcome.buys > 0;
  const ledger = new Map<string, LedgerFile["coins"][number]>();
  for (const f of a.ledgers!.flatMap(walk).sort()) for (const c of readJson<LedgerFile>(f).coins) { const o = ledger.get(c.mint); if (!o || c.checkedAt > o.checkedAt) ledger.set(c.mint, c); }

  log(`# Early-buying bots (on-chain facts) — ${istTime()}`);
  log();
  log(`**${bots.size} bots** in ${coins.size} early-buyer coins. A bot here = a wallet that bought in the first seconds of ≥ ${MIN_COINS} coins of ≥ ${MIN_DEP}`);
  log("different deployers and was never linked to a deployer (bought in a create tx, signed/paid by or funded by dev wallets). That behaviour, buying");
  log("fast across unrelated deployers' coins, is what a bot that would also buy *our* coin does; it is a definition from facts, not a proof.");
  log("Their results are Pump-logged amounts for each coin (fees included; tx fees, tips and rent not), counted when the bot's trades are complete and it holds nothing.");

  // How much early buying bots do, and on which coins (their trigger).
  log(); log("## Bots' share of early buying"); log();
  log("| real dev buy | coins | coins with a bot entry | bots' share of others' early SOL | real win, coins with a bot entry | real win, without |"); log("|---|---|---|---|---|---|");
  // Round amounts (x.00 SOL) split out: in the ledger, round 2–5 SOL launches drew fast buying more often (launch-rules.ts); do bots trigger on them?
  const round = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
  const bands: [string, (x: number) => boolean][] = [...([["< 2 SOL", -Infinity, 2], ["2–2.5 SOL", 2, 2.5], ["2.5–3 SOL", 2.5, 3], ["3–3.5 SOL", 3, 3.5], ["3.5–4 SOL", 3.5, 4], ["4–5 SOL", 4, 5],
    ["> 5 SOL", 5, Infinity], ["all", -Infinity, Infinity]] as [string, number, number][]).map(([l, lo, hi]): [string, (x: number) => boolean] => [l, (x) => x > lo && x <= hi]),
    ["2–5 SOL, round amount (x.00)", (x) => x > 2 && x <= 5 && round(x)], ["2–5 SOL, other amounts", (x) => x > 2 && x <= 5 && !round(x)]];
  const winOf = (ms: string[]) => { const L = ms.map((m) => ledger.get(m)).filter(Boolean).map((c) => summarize(c!)).filter((l) => l.status === "win" || l.status === "loss");
    return L.length ? `${pc(L.filter((l) => l.status === "win").length / L.length)} (${L.length})` : "–"; };
  for (const [lab, inBand] of bands) {
    const cs = [...coins.values()].filter((c) => inBand(c.devSol0)); if (!cs.length) continue;
    let botSol = 0, allSol = 0; const withBot: string[] = [], without: string[] = [];
    for (const c of cs) {
      const labels = labelBuyers(c, operators); let has = false;
      for (const [w, v] of othersBuying(c)) { if (v.sol <= 0 || LINKED.has(labels.get(w)!)) continue; allSol += v.sol; if (bots.has(w)) { botSol += v.sol; has = true; } }
      (has ? withBot : without).push(c.mint);
    }
    log(`| ${lab} | ${cs.length} | ${pc(withBot.length / cs.length)} | ${pc(botSol / Math.max(1, allSol))} | ${winOf(withBot)} | ${winOf(without)} |`);
  }

  // The registry.
  const rows = [...bots].map(([w, es]) => {
    const ps = es.map((e) => pairs.get(`${w} ${e.mint}`)), done = ps.filter(settled) as BotPair[];
    const net = done.reduce((s, p) => s + p.outcome!.net, 0), spent = done.reduce((s, p) => s + (p.outcome!.solIn ?? 0), 0);
    const holds = done.filter((p) => p.outcome!.firstBuyAt && p.outcome!.lastSellAt).map((p) => p.outcome!.lastSellAt! - p.outcome!.firstBuyAt!);
    return { w, es, done, net, spent, wins: done.filter((p) => p.outcome!.net > 0).length, holds,
      sells: done.map((p) => p.outcome!.sells), oneSell: done.filter((p) => p.outcome!.sells === 1).length };
  }).sort((x, y) => y.es.length - x.es.length || y.net - x.net || (x.w < y.w ? -1 : 1));
  const allDone = rows.flatMap((r) => r.done);
  log(); log("## The registry (most coins entered first)"); log();
  log(`${rows.length} bots; ${allDone.length} settled (bot, coin) pairs of ${rows.reduce((s, r) => s + r.es.length, 0)} entries`
    + ` (fetched: ${rows.reduce((s, r) => s + r.es.filter((e) => pairs.get(`${r.w} ${e.mint}`)?.outcome).length, 0)}).`);
  log(); log("| bot | coins | deployers | median entry (slots / s after create) | median entry SOL | smallest dev buy entered | settled | win rate | net SOL | return on SOL in | median hold (s) | sold all in one sell |");
  log("|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows.slice(0, 25)) {
    log(`| ${short(r.w)} | ${r.es.length} | ${new Set(r.es.map((e) => e.deployer)).size} | ${med(r.es.map((e) => e.slots))} / ${med(r.es.map((e) => e.t))} | ${SOL(med(r.es.map((e) => e.sol)))}`
      + ` | ${Math.min(...r.es.map((e) => e.devSol0)).toFixed(2)} | ${r.done.length} | ${r.done.length ? pc(r.wins / r.done.length, 0) : "–"} | ${r.done.length ? SOL(r.net) : "–"}`
      + ` | ${r.spent ? pc(r.net / r.spent, 0) : "–"} | ${n0(med(r.holds))} | ${r.done.length ? pc(r.oneSell / r.done.length, 0) : "–"} |`);
  }

  // What their strategies have in common.
  log(); log("## How bots trade (all settled pairs)"); log();
  if (!allDone.length) log("No settled pairs yet: run `npm run bots` (fetch) after `npm run early-buyers`.");
  else {
    const byEntry = (lo: number, hi: number) => rows.flatMap((r) => r.es.filter((e) => e.slots >= lo && e.slots <= hi).map((e) => pairs.get(`${r.w} ${e.mint}`)).filter(settled)) as BotPair[];
    log("| entry | pairs | win rate | median return on SOL in | median hold (s) | median sells |"); log("|---|---|---|---|---|---|");
    for (const [lab, lo, hi] of [["create slot (0)", 0, 0], ["1–2 slots", 1, 2], ["3–10 slots", 3, 10], ["> 10 slots", 11, Infinity], ["all", 0, Infinity]] as [string, number, number][]) {
      const ps = byEntry(lo, hi); if (!ps.length) continue;
      const ret = ps.filter((p) => p.outcome!.solIn).map((p) => p.outcome!.net / p.outcome!.solIn!);
      const hold = ps.filter((p) => p.outcome!.firstBuyAt && p.outcome!.lastSellAt).map((p) => p.outcome!.lastSellAt! - p.outcome!.firstBuyAt!);
      log(`| ${lab} | ${ps.length} | ${pc(ps.filter((p) => p.outcome!.net > 0).length / ps.length)} | ${pc(med(ret))} | ${n0(med(hold))} | ${n0(med(ps.map((p) => p.outcome!.sells)))} |`);
    }
  }

  // ---------- the game: the exit race and whether the bots' habits pay them ----------
  // Per closed launch with no linked early buyer: when did its bots make their first sells (s after the create), and did the dev sell before them?
  {
    const isRound = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
    interface G { c: EarlyCoin; l: ReturnType<typeof summarize>; botSells: number[]; ps: BotPair[] }
    const games: G[] = [];
    for (const c of [...coins.values()].sort((x, y) => (x.mint < y.mint ? -1 : 1))) {
      const lc = ledger.get(c.mint); if (!lc) continue;
      const l = summarize(lc); if (l.status !== "win" && l.status !== "loss") continue;
      const labels = labelBuyers(c, operators); if ([...labels.values()].some((x) => LINKED.has(x))) continue;
      const ps = [...othersBuying(c).keys()].filter((w) => bots.has(w)).map((w) => pairs.get(`${w} ${c.mint}`)).filter(settled) as BotPair[];
      const botSells = ps.filter((p) => p.outcome!.firstSellAt).map((p) => p.outcome!.firstSellAt! - c.createTime);
      games.push({ c, l, botSells, ps });
    }
    const withBots = games.filter((g) => g.botSells.length >= 2);
    log(); log("## The exit race: the dev's first sell against its bots' sells (closed launches, no linked early buyer)"); log();
    log("Bots' first sells, seconds after the create, over settled (bot, coin) pairs. A dev that sells while the bots still hold sells into their buying;");
    log("after they sell, it competes with them for the remaining buyers. The dev's choice of when to sell is shown with its result (facts; the dev also");
    log("sees how the coin goes, so this is not a controlled experiment).");
    const allSells = withBots.flatMap((g) => g.botSells);
    log(); log(`Bots' first sell: 10th pct ${n0(q(allSells, 0.1))} s, 25th ${n0(q(allSells, 0.25))} s, median ${n0(med(allSells))} s, 75th ${n0(q(allSells, 0.75))} s`
      + ` (${allSells.length} pairs in ${withBots.length} launches with ≥ 2 settled bots).`);
    log(); log("| dev's first sell (Pump) | launches | win rate | result per SOL spent | median bots' first sell in them (s) |"); log("|---|---|---|---|---|");
    const rps = (gs: G[]) => { const k = gs.filter((g) => g.l.solIn > 0); const i = k.reduce((s, g) => s + g.l.solIn, 0); return i ? k.reduce((s, g) => s + g.l.result, 0) / i : NaN; };
    for (const [lab, f] of [
      ["before any of its bots sold", (g: G) => g.l.firstSellAt !== null && g.l.firstSellAt < Math.min(...g.botSells)],
      ["after the first bot, before the median bot", (g: G) => g.l.firstSellAt !== null && g.l.firstSellAt >= Math.min(...g.botSells) && g.l.firstSellAt <= med(g.botSells)],
      ["after the median bot", (g: G) => g.l.firstSellAt !== null && g.l.firstSellAt > med(g.botSells)],
      ["no Pump sell recorded", (g: G) => g.l.firstSellAt === null]] as [string, (g: G) => boolean][]) {
      const gs = withBots.filter(f); if (!gs.length) continue;
      log(`| ${lab} | ${gs.length} | ${pc(gs.filter((g) => g.l.status === "win").length / gs.length)} | ${pc(rps(gs))} | ${n0(med(gs.map((g) => med(g.botSells))))} |`);
    }
    // Do the bots' habits pay them? If buying round dev buys loses them money, they should learn to stop (the dev's edge would decay).
    log(); log("## Do the bots' habits pay them? (settled pairs, 2–5 SOL coins, no linked early buyer)"); log();
    log("If bots lose more on round-amount coins, a learning bot should stop favouring them and the round edge would fade; if they gain, it should last.");
    log(); log("| coins | settled pairs | bots' win rate | median return | total return (net / SOL in) |"); log("|---|---|---|---|---|");
    // By launch tool too (2026-12-02): the spec launches from Axiom; if bots lose there, the Axiom edge is the one at risk.
    const uri = new Map<string, string>();
    for (const f of walk(a.runs!).filter((p) => /\/\d{8}-\d{4}\.json(\.gz)?$/.test(p))) { try { for (const c of readJson<RunFile>(f).coins) if (c.uri !== undefined && !uri.has(c.mint)) uri.set(c.mint, c.uri); } catch { /* not a run file */ } }
    const axiom = (g: G) => toolOf(uri.get(g.c.mint)) === "Axiom (j7m.io)";
    for (const [lab, f] of [["round amount (x.00)", (g: G) => isRound(g.c.devSol0)], ["other amounts", (g: G) => !isRound(g.c.devSol0)],
      ["Axiom, round amount", (g: G) => axiom(g) && isRound(g.c.devSol0)], ["Axiom, other amounts", (g: G) => axiom(g) && !isRound(g.c.devSol0)],
      ["other tools (metadata recorded), round", (g: G) => uri.has(g.c.mint) && !axiom(g) && isRound(g.c.devSol0)],
      ["other tools (metadata recorded), other amounts", (g: G) => uri.has(g.c.mint) && !axiom(g) && !isRound(g.c.devSol0)]] as [string, (g: G) => boolean][]) {
      const ps = games.filter((g) => g.c.devSol0 > 2 && g.c.devSol0 <= 5 && f(g)).flatMap((g) => g.ps);
      const ret = ps.filter((p) => p.outcome!.solIn).map((p) => p.outcome!.net / p.outcome!.solIn!), inS = ps.reduce((s, p) => s + (p.outcome!.solIn ?? 0), 0);
      log(`| ${lab} | ${ps.length} | ${pc(ps.filter((p) => p.outcome!.net > 0).length / Math.max(1, ps.length))} | ${pc(med(ret))} | ${inS ? pc(ps.reduce((s, p) => s + p.outcome!.net, 0) / inS) : "–"} |`);
    }
    // The spec's own game (2026-12-04): the bots' return on spec coins (Axiom, round 2–5 SOL), where the dev sold within 3 slots of the trigger (our plan:
    // we sell into them before they sell) vs later, and per IST day. If fast dumps grow to where the bots lose on the spec overall, they have reason to stop.
    const spec = games.filter((g) => isSpecLaunch(g.c.devSol0, uri.get(g.c.mint)));
    const fastDump = (g: G) => { const { path, slots } = unlinkedPath(g.c, operators), i = path.findIndex(([t, n]) => t <= 5 && n >= 0.03);
      const W = new Set(g.c.wallets), s = g.c.trades.find((t) => W.has(t.user) && !t.buy);
      return i >= 0 && !!s && s.slot >= slots[i][0] && s.slot - slots[i][0] <= 3; };
    // Total return, and without the coin where the bots lost the most SOL (2026-12-04): one crash can carry a day's total; if the total
    // without it is near the others, the day's loss is that coin, not the bots' habit failing.
    const tot = (ps: BotPair[]) => { const inS = ps.reduce((s, p) => s + (p.outcome!.solIn ?? 0), 0); return inS ? ps.reduce((s, p) => s + p.outcome!.net, 0) / inS : NaN; };
    const row = (lab: string, gs: G[]) => { const ps = gs.flatMap((g) => g.ps), t = tot(ps);
      const net = (g: G) => g.ps.reduce((s, p) => s + p.outcome!.net, 0), worst = gs.filter((g) => g.ps.length).sort((x, y) => net(x) - net(y) || (x.c.mint < y.c.mint ? -1 : 1))[0];
      const t1 = worst ? tot(gs.filter((g) => g !== worst).flatMap((g) => g.ps)) : NaN;
      log(`| ${lab} | ${gs.filter((g) => g.ps.length).length} | ${ps.length} | ${pc(ps.filter((p) => p.outcome!.net > 0).length / Math.max(1, ps.length))} | ${pc(med(ps.filter((p) => p.outcome!.solIn).map((p) => p.outcome!.net / p.outcome!.solIn!)))}`
        + ` | ${Number.isFinite(t) ? pc(t) : "–"} | ${Number.isFinite(t1) ? pc(t1) : "–"} |`); };
    log(); log("The spec (Axiom, round 2–5 SOL; closed launches): where its dev sold within 3 slots of the trigger (+3 pts within 5 s; our plan) the bots are sold");
    log("into before they sell. Bots can't tell such a dev apart beforehand; the total return on the spec says whether buying it still pays them.");
    log("Last column: the total without the coin where the bots lost the most SOL (a day carried by one crash is not a change of habit).");
    log(); log("| coins | launches with settled bots | settled pairs | bots' win rate | median return | total return (net / SOL in) | total without the worst coin |");
    log("|---|---|---|---|---|---|---|");
    row("the spec", spec); row("… dev sold within 3 slots of the trigger (our plan)", spec.filter(fastDump)); row("… dev sold later, or before the trigger", spec.filter((g) => !fastDump(g)));
    for (const d of [...new Set(spec.map((g) => istDay(g.c.createTime)))].sort()) row(`… created ${d} (IST)`, spec.filter((g) => istDay(g.c.createTime) === d));
    // Drift: the round effect per day of creation (real devs, closed, no linked buyer, 2–5 SOL).
    log(); log("## The round-amount effect by day (real devs, closed, no linked early buyer, 2–5 SOL)"); log();
    log("| created (IST day) | round: launches | win rate | other: launches | win rate |"); log("|---|---|---|---|---|");
    const days = [...new Set(games.map((g) => istDay(g.c.createTime)))].sort();
    for (const d of days) {
      const gs = games.filter((g) => g.c.devSol0 > 2 && g.c.devSol0 <= 5 && istDay(g.c.createTime) === d);
      const r = gs.filter((g) => isRound(g.c.devSol0)), o = gs.filter((g) => !isRound(g.c.devSol0)), w = (x: G[]) => x.length ? pc(x.filter((g) => g.l.status === "win").length / x.length) : "–";
      if (gs.length) log(`| ${d} | ${r.length} | ${w(r)} | ${o.length} | ${w(o)} |`);
    }
  }

  // Operators: bots sharing a funder.
  const byFunder = new Map<string, Set<string>>();
  for (const r of rows) for (const e of r.es) if (e.funder) byFunder.set(e.funder, (byFunder.get(e.funder) ?? new Set()).add(r.w));
  const ops = [...byFunder].filter(([, ws]) => ws.size >= 2).sort((x, y) => y[1].size - x[1].size || (x[0] < y[0] ? -1 : 1));
  log(); log("## Operators (bots last funded by the same wallet)"); log();
  if (!ops.length) log("None found (funding is checked only for the 12 largest early buyers of each coin).");
  else { log("| funder | bots | coins entered |"); log("|---|---|---|"); for (const [f, ws] of ops.slice(0, 15)) log(`| ${short(f)} | ${ws.size} | ${[...ws].reduce((s, w) => s + bots.get(w)!.length, 0)} |`); }

  if (!a["no-report"]) {
    console.error(`→ ${writeReport("bots", out)}`);
  }
}

(async () => {
  if (!a["report-only"]) { if (!a["no-budget"]) await applyBudgets("bots"); await fetchAll(); }
  report();
})().catch((e) => { console.error(e); process.exit(1); });
