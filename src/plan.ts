// `npm run plan -- [early files/dirs] [--ledgers data/ledgers] [--runs data] [--tool "Axiom (j7m.io)"|any] [--pts 3] [--sec 5] [--stake 5] [--no-report]`
// The current launch spec, scored on on-chain facts (2026-12-02): launch tool, round 2–5 SOL dev buy, no bundle; sell everything once other
// (unlinked) wallets' net buying reaches --pts curve points within --sec seconds. Two halves, both facts:
//   1. does the buying come? (every coin of the spec with early data covering --sec s: unlinked net buying reaching --pts in time)
//   2. what did real devs get who did it? (closed launches, one buy, no co-buyers, no linked early buyer, first sell within --sec s after ≥ --pts)
// plus the combined estimate (labelled), a time split (earlier / later half by create time), and each IST day (the drift check).
// Writes reports/plan/<IST ts>.md.
import { parseArgs } from "node:util";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pickFullRuns, readJson } from "./runs";
import { closed, wilson } from "./launches";
import { type Launch, type LedgerCoin, type LedgerFile, summarize } from "./ledger-core";
import { type EarlyCoin, type EarlyFile, operatorWallets } from "./early-core";
import { isSpecLaunch, netAt as netAtPath, unlinkedPath } from "./spec";
import type { RunFile } from "./types";
import { Curve, type CurveParamsSnap } from "./curve";
import { SLOT_SEC, bankroll, failedBeforeSell, overhead, replay, replaySells, sellRace, txOverhead } from "./risk";
import { istDay, istHour, istTime } from "./time";
import { KNOWN_TICKERS, looksSpam, script, theme, tickerMatches, toolOf } from "./features";

/** 4-hour IST band of a create time, as in the launch features ("16–20 IST"). */
const band = (t: number) => { const h = Math.floor(istHour(t) / 4) * 4; return `${String(h).padStart(2, "0")}–${String(h + 4).padStart(2, "0")} IST`; };
/** Hour bands vs day (2026-12-04): a lower day may only be lower hours. Rows per band, then the latest day against the earlier days in the bands it covers. */
function hourGroups<T>(g: T[], t0: (x: T) => number): [string, T[]][] {
  const out: [string, T[]][] = [...new Set(g.map((x) => band(t0(x))))].sort().map((b) => [`hour ${b}`, g.filter((x) => band(t0(x)) === b)]);
  const last = [...new Set(g.map((x) => istDay(t0(x))))].sort().pop();
  if (!last) return out;
  const bands = new Set(g.filter((x) => istDay(t0(x)) === last).map((x) => band(t0(x))));
  const inB = g.filter((x) => bands.has(band(t0(x))));
  out.push([`${last} (latest day), its hour bands only`, inB.filter((x) => istDay(t0(x)) === last)],
    [`earlier days, the same hour bands (${[...bands].sort().join(", ")})`, inB.filter((x) => istDay(t0(x)) !== last)]);
  return out;
}
import { writeReport } from "./reports";

const { values: a, positionals } = parseArgs({ allowPositionals: true, options: {
  ledgers: { type: "string", default: "data/ledgers" }, runs: { type: "string", default: "data" }, shadow: { type: "string", default: "data/shadow" }, meta: { type: "string", default: "data/meta/metadata.json" }, tool: { type: "string", default: "Axiom (j7m.io)" },
  pts: { type: "string", default: "3" }, sec: { type: "string", default: "5" }, stake: { type: "string", default: "5" }, tip: { type: "string", default: "0.01" }, "no-report": { type: "boolean", default: false } } });
const PTS = Number(a.pts) / 100, SEC = Number(a.sec), TOOL = a.tool!;
// The forward test (2026-12-04): the spec (Axiom, round 2–5 SOL, +3 pts within 5 s, sell at 5 s otherwise) was fixed at 2026-12-02 22:12 IST
// (`reports/plan/20261202-2212.md`); coins created after it are out of sample for every choice in it.
const SPEC_FIXED = Date.UTC(2026, 11, 2, 16, 42) / 1000, FIXED_LABEL = "created after the spec was fixed (2026-12-02 22:12 IST): forward test";
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];

const early = new Map<string, EarlyCoin>();
for (const f of (positionals.length ? positionals : ["data/early"]).flatMap(walk).sort())
  for (const c of readJson<EarlyFile>(f).coins) if (!c.skip && (!early.has(c.mint) || c.checkedAt > early.get(c.mint)!.checkedAt)) early.set(c.mint, c);
const ledger = new Map<string, LedgerFile["coins"][number]>();
for (const f of walk(a.ledgers!).sort()) for (const c of readJson<LedgerFile>(f).coins) { const o = ledger.get(c.mint); if (!o || c.checkedAt > o.checkedAt) ledger.set(c.mint, c); }
const uri = new Map<string, string>();
const params = new Map<string, CurveParamsSnap>(); // each coin's run parameters (curve + fee tiers in force when it was recorded): the risk replay
const runParams: [number, CurveParamsSnap][] = [], recorded = new Set<string>();
// For the factor register (2026-12-05): each coin's ticker, every recorded create time (market heat) and the spec-like creates (Axiom round 2–5 SOL),
// and each run's discovery window (heat is only known for coins whose previous 10 minutes a run recorded).
const symbol = new Map<string, string>(), names = new Map<string, string>(), tickerTimes = new Map<string, number[]>(), creates: number[] = [], specCreates: number[] = [], windows: [number, number][] = [];
// Topical words (2026-12-05): each word of ≥ 4 letters in a recorded coin's name or ticker → [create time, deployer], to ask whether a launch rides
// a word other deployers' new coins used in the hour before (a trend). Common words are left out.
const wordTimes = new Map<string, [number, string][]>();
const STOP = new Set(["coin", "token", "the", "this", "that", "with", "from", "official", "pump", "fun", "meme", "inu", "sol", "solana", "just", "will", "your", "have", "what", "when", "more", "like", "only"]);
const wordsOf = (name: string, sym: string) => new Set(`${name} ${sym}`.toLowerCase().normalize("NFKD").split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w) && !/^\d+$/.test(w)));
const depTimes = new Map<string, number[]>(); // every recorded coin's create time per deployer: "first coin in our data" vs repeat
// The full runs only (finished, ≥ 30 min of discovery; as `refresh`): the same set wherever the data branch is fetched, so a local test run doesn't
// change "earlier coins" (2026-12-02: two 10-minute local tests made 7 first coins look like repeats here but not in the cloud agent's copy).
for (const f of pickFullRuns(a.runs!).runs.map((r) => r.file)) {
  let rf: RunFile; try { rf = readJson<RunFile>(f); } catch { continue; }
  if (rf?.version !== 1 || !Array.isArray(rf.coins)) continue;
  if (rf.params) runParams.push([rf.run.startedAt, rf.params]);
  windows.push([rf.run.startedAt, rf.run.startedAt + rf.run.collectMin * 60]);
  for (const c of rf.coins) { if (recorded.has(c.mint)) continue;
    creates.push(c.t0); if (c.symbol !== undefined) { symbol.set(c.mint, c.symbol); const T = c.symbol.trim().toUpperCase(); tickerTimes.set(T, [...(tickerTimes.get(T) ?? []), c.t0]); }
    if (c.name !== undefined) { names.set(c.mint, c.name); for (const w of wordsOf(c.name, c.symbol ?? "")) wordTimes.set(w, [...(wordTimes.get(w) ?? []), [c.t0, c.deployer ?? c.creator]]); }
    if (isSpecLaunch(c.devSol0, c.uri, TOOL)) specCreates.push(c.t0); recorded.add(c.mint); if (c.uri !== undefined) uri.set(c.mint, c.uri); if (rf.params) params.set(c.mint, rf.params); const d = c.deployer ?? c.creator; depTimes.set(d, [...(depTimes.get(d) ?? []), c.t0]); }
}
// Shadow sessions (2026-12-04): their spec coins get early facts too (`early-buyers` on the session file) but are in no run file. The session holds
// each coin's URI; the curve parameters are the nearest earlier full run's (Global changes rarely; a session doesn't snapshot it).
runParams.sort((p, q) => p[0] - q[0]);
for (const f of existsSync(a.shadow!) ? walk(a.shadow!).sort() : []) {
  let sf: { kind?: string; coins?: { mint: string; uri?: string; symbol?: string; deployer: string; createMs: number }[] }; try { sf = readJson(f); } catch { continue; }
  if (sf?.kind !== "shadow" || !Array.isArray(sf.coins)) continue;
  for (const c of sf.coins) {
    if (recorded.has(c.mint)) continue; recorded.add(c.mint); const t0 = c.createMs / 1000;
    if (c.uri !== undefined) uri.set(c.mint, c.uri); if (c.symbol !== undefined) symbol.set(c.mint, c.symbol); // shadow keeps the first 16 characters: enough for "≤ 8"
    const p = [...runParams].reverse().find(([t]) => t <= t0) ?? runParams[runParams.length - 1]; if (p) params.set(c.mint, p[1]);
    depTimes.set(c.deployer, [...(depTimes.get(c.deployer) ?? []), t0]);
  }
}

const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}% (${k} of ${n}; 90% CI ${wilson(k, n).map((v) => (100 * v).toFixed(0)).join("–")}%)` : "–");

const ops = operatorWallets([...early.values()]);
interface Row { c: EarlyCoin; lc?: LedgerCoin; l?: Launch; linked: Set<string>; t0: number; deployer: string; dev: number; prior: number; wTxs?: number; wMore?: boolean; wAgeDays?: number; cov: number; noLinked: boolean; eligible: boolean; path: [number, number][]; slots: [number, number][]; sellT: number; sellSlot: number; atSell: number;
  win: boolean; closed: boolean; result: number; reach: boolean; followed: boolean }
// unlinked net buying (curve points) after each trade, the dev's first sell: enough to score any trigger (pts, sec) on the same coins
const reachBy = (x: Row, pts: number, sec: number) => x.path.some(([t, n]) => t <= sec && n >= pts);
const followedBy = (x: Row, pts: number, sec: number) => x.eligible && x.sellT <= sec && x.atSell >= pts;
const GRID_SEC = [2, 3, 5, 10, 15], GRID_PTS = [1, 2, 3, 4, 5, 7, 10];
const all: Row[] = [];
for (const c of early.values()) {
  if (!isSpecLaunch(c.devSol0, uri.get(c.mint), TOOL) || c.coveredSec < Math.min(SEC, ...GRID_SEC)) continue;
  const W = new Set(c.wallets), { linked, path, slots } = unlinkedPath(c, ops);
  const lc = ledger.get(c.mint), l = lc ? summarize(lc) : undefined;
  const k = c.trades.findIndex((t) => W.has(t.user) && !t.buy);
  const atSell = k < 0 ? 0 : c.trades.slice(0, k).filter((t) => !W.has(t.user)).reduce((s, t) => s + (t.buy ? t.tok : -t.tok), 0) / c.r0;
  const eligible = !!l && closed(l) && l.createTxOtherBuyers === 0 && l.buys === 1 && linked.size === 0;
  const x: Row = { c, lc, l, linked, t0: c.t0, deployer: c.deployer, dev: c.devSol0, prior: new Set((depTimes.get(c.deployer) ?? []).filter((t) => t < c.t0)).size,
    ...(c.deployerHistory ? { wTxs: c.deployerHistory.txs, wMore: c.deployerHistory.more,
      wAgeDays: c.deployerHistory.oldest ? (c.createTime - c.deployerHistory.oldest) / 86400 : 0 } : {}), cov: c.coveredSec, noLinked: linked.size === 0,
    eligible, path, slots, sellT: k < 0 ? Infinity : c.trades[k].t, sellSlot: k < 0 ? Infinity : c.trades[k].slot, atSell, win: l?.status === "win", closed: !!l && closed(l), result: l && l.devBuySol ? l.result / l.devBuySol : 0, reach: false, followed: false };
  x.reach = reachBy(x, PTS, SEC); x.followed = followedBy(x, PTS, SEC);
  all.push(x);
}
const rows = all.filter((x) => x.cov >= SEC);

log(`# The launch plan, scored on facts — ${istTime()}`);
log();
log(`**Spec:** launch tool **${TOOL}**, round dev buy (x.00) of 2–5 SOL, no bundle; sell everything once unlinked wallets' net buying reaches **+${a.pts} curve points**`);
log(`within **${SEC} s** of the create. ${rows.length} coins of the spec with early data covering ${SEC} s (${early.size} early coins, ${ledger.size} ledger coins).`);
log("Both halves are on-chain facts about other deployers; the combined number is an estimate from them. A live launch is the only test of ours.");
const half = (g: Row[]) => { const r = g.filter((x) => x.noLinked), f = g.filter((x) => x.followed);
  const pr = r.length ? r.filter((x) => x.reach).length / r.length : NaN, pw = f.length ? f.filter((x) => x.win).length / f.length : NaN;
  return { r, f, pr, pw, est: pr * pw, mean: f.length ? f.reduce((s, x) => s + x.result, 0) / f.length : NaN }; };
const line = (name: string, g: Row[]) => { const h = half(g);
  log(`| ${name} | ${pc(h.r.filter((x) => x.reach).length, h.r.length)} | ${pc(h.f.filter((x) => x.win).length, h.f.length)} | ${h.f.length ? `${(100 * h.mean).toFixed(1)}%` : "–"} | ${Number.isFinite(h.est) ? `${(100 * h.est).toFixed(1)}%` : "–"} |`); };
log(); log("| group | 1. the buying comes (no linked buyer) | 2. devs who did it: won | their mean result per SOL | estimate (1 × 2) |"); log("|---|---|---|---|---|");
line("all", rows);
const sorted = [...rows].sort((x, y) => x.t0 - y.t0), mid = sorted.length ? sorted[Math.floor(sorted.length / 2)].t0 : 0;
line("earlier half (by create time)", rows.filter((x) => x.t0 < mid)); line("later half", rows.filter((x) => x.t0 >= mid));
// Deployers not seen in the earlier half (2026-12-03): a wallet that repeats the spec could carry its own luck from one half to the other.
{ const seen = new Set(rows.filter((x) => x.t0 < mid).map((x) => x.deployer));
  line("later half, wallets not seen in the earlier half", rows.filter((x) => x.t0 >= mid && !seen.has(x.deployer)));
  line(FIXED_LABEL, rows.filter((x) => x.t0 >= SPEC_FIXED)); }
for (const d of [...new Set(rows.map((x) => istDay(x.t0)))].sort()) line(`${d} (IST)`, rows.filter((x) => istDay(x.t0) === d));
for (const [name, g] of hourGroups(rows, (x) => x.t0)) line(name, g);
for (const v of [...new Set(rows.map((x) => Math.round(x.dev)))].sort()) line(`dev buy ${v}.00 SOL`, rows.filter((x) => Math.round(x.dev) === v));
line("deployer's first coin in our data (like ours)", rows.filter((x) => x.prior === 0)); line("deployer with earlier coins", rows.filter((x) => x.prior > 0));
// The deployer wallet's own on-chain history before the create (early-buyers' deployerHistory; a new wallet = like a launch from a fresh wallet).
const hist = rows.filter((x) => x.wTxs !== undefined);
if (hist.length) {
  line("deployer wallet: < 20 earlier transactions (fresh)", hist.filter((x) => x.wTxs! < 20));
  line("deployer wallet: 20–999 earlier transactions", hist.filter((x) => x.wTxs! >= 20 && x.wTxs! < 1000));
  line("deployer wallet: 1,000 or more", hist.filter((x) => x.wTxs! >= 1000));
  line("deployer wallet younger than 1 day", hist.filter((x) => !x.wMore && x.wAgeDays! < 1));
  line("deployer wallet 1–30 days old", hist.filter((x) => !x.wMore && x.wAgeDays! >= 1 && x.wAgeDays! < 30));
  line("deployer wallet 30 days or older", hist.filter((x) => x.wAgeDays! >= 30));
}
// How the deployer wallet got its SOL (2026-12-04): an incoming SOL transfer among its newest transactions before the create (early-buyers looks at 3)
// within the hour = topped up for the launch, as ours would be; none found = its last transactions were its own (an active trading wallet). Facts.
const fundedSoon = (x: Row) => !!x.c.deployerFunding?.funder && (x.c.deployerFunding.secBefore ?? Infinity) < 3600;
line("deployer wallet funded < 1 h before the create", rows.filter((x) => x.c.deployerFunding && fundedSoon(x)));
line("deployer wallet: no SOL in within the hour before (none found or older)", rows.filter((x) => x.c.deployerFunding && !fundedSoon(x)));
// Funded at all among those newest transactions (2026-12-05): "fund a wallet, then launch, nothing in between" vs a wallet busy with its own trades/launches.
const fundedLast = (x: Row) => !!x.c.deployerFunding?.funder;
const firstOf = (x: Row) => !rows.some((z) => z.deployer === x.deployer && z.t0 < x.t0);
line("deployer wallet: SOL came in among its last 3 txs before the create", rows.filter((x) => x.c.deployerFunding && fundedLast(x)));
line("… and its first spec coin in our data", rows.filter((x) => x.c.deployerFunding && fundedLast(x) && firstOf(x)));
line("deployer wallet: no SOL in among its last 3 txs (its own activity)", rows.filter((x) => x.c.deployerFunding && !fundedLast(x)));
line("… and its first spec coin in our data", rows.filter((x) => x.c.deployerFunding && !fundedLast(x) && firstOf(x)));
// One-off launchers (a single launch of the spec by this wallet in our data) vs wallets that repeat it: ours would be a one-off.
const nPer = new Map<string, number>(); for (const x of rows) nPer.set(x.deployer, (nPer.get(x.deployer) ?? 0) + 1);
line("wallet with one launch of the spec here (one-off)", rows.filter((x) => nPer.get(x.deployer) === 1)); line("wallet with 2+ launches of the spec", rows.filter((x) => nPer.get(x.deployer)! > 1));
// Following every rule we would follow (2026-12-05): the spec, a ticker of ≤ 8 characters, and the wallet's first spec coin here or all its earlier
// ones drew the buying (a fresh wallet per series, retired at its first miss). A launch of ours = the "first coin" row; later ones = the series row.
// In-sample for the ticker rule (found 2026-12-05); the forward-test row is out of sample for the spec, not for the ticker.
{
  const short = (x: Row) => symbol.has(x.c.mint) && [...symbol.get(x.c.mint)!].length <= 8;
  const earlier = (x: Row) => rows.filter((z) => z.deployer === x.deployer && z.t0 < x.t0);
  const rule = (x: Row) => short(x) && earlier(x).every((z) => z.reach);
  const R = rows.filter(rule);
  line("following every rule: ticker ≤ 8, the wallet's first spec coin or all its earlier ones drew the buying", R);
  line("… the wallet's first spec coin (a launch of ours)", R.filter((x) => earlier(x).length === 0));
  line("… a later coin of the series (all earlier ones drew the buying)", R.filter((x) => earlier(x).length > 0));
  line("… created after the spec was fixed (forward test)", R.filter((x) => x.t0 >= SPEC_FIXED));
  line("… launched 12–24 IST (a lean, free to choose)", R.filter((x) => istHour(x.t0) >= 12));
}
const noHist = rows.length - hist.length;
const noFund = rows.filter((x) => !x.c.deployerFunding).length;
log(); log(`Deployer wallet rows (facts): ${hist.length} coins with the deployer wallet's history fetched${noHist ? `, ${noHist} without (\`npm run early-buyers -- --deployer-history\`)` : ""}`
  + `${noFund ? `; ${noFund} without the deployer's funding checked (\`npm run early-buyers -- --deployer-funding\`)` : ""}.`);
// Launches aren't independent: one wallet can launch the spec 20+ times. Each wallet counted once, and a 90% interval that resamples wallets.
{ const dep = new Map<string, Row[]>(); for (const x of rows) dep.set(x.deployer, [...(dep.get(x.deployer) ?? []), x]);
  const groups = [...dep.values()], mean = (v: number[]) => v.reduce((s, y) => s + y, 0) / v.length;
  const R = groups.filter((g) => g.some((x) => x.noLinked)).map((g) => mean(g.filter((x) => x.noLinked).map((x) => +x.reach)));
  const F = groups.filter((g) => g.some((x) => x.followed)).map((g) => mean(g.filter((x) => x.followed).map((x) => +x.win)));
  let seed = 1; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 2147483648; const ests: number[] = []; // exact mod 2^31 (2026-12-05 review)
  for (let b = 0; b < 2000 && groups.length; b++) { let rr = 0, rn = 0, ww = 0, wn = 0;
    for (let i = 0; i < groups.length; i++) for (const x of groups[Math.floor(rnd() * groups.length)]) { if (x.noLinked) { rr += +x.reach; rn++; } if (x.followed) { ww += +x.win; wn++; } }
    if (rn && wn) ests.push((rr / rn) * (ww / wn)); }
  ests.sort((u, v) => u - v);
  const top = [...dep.values()].map((g) => g.length).sort((u, v) => v - u);
  log(); log(`Launches per wallet: ${rows.length} launches from ${dep.size} deployer wallets (${top.filter((n) => n >= 5).length} with 5 or more; the most ${top[0] ?? 0}).`);
  if (R.length && F.length && ests.length) log(`Each wallet counted once: the buying comes ${(100 * mean(R)).toFixed(1)}% (${R.length} wallets), devs who did it won ${(100 * mean(F)).toFixed(1)}% (${F.length}), estimate ${(100 * mean(R) * mean(F)).toFixed(1)}%. `
    + `The "all" estimate with wallets resampled (90%): ${(100 * ests[Math.floor(0.05 * (ests.length - 1))]).toFixed(1)}–${(100 * ests[Math.floor(0.95 * (ests.length - 1))]).toFixed(1)}%.`); }
log("Up to 3,000 transactions before the create are counted; the age is the oldest counted one's. A wallet with more than that is at least that old: it is in an age row only once its counted transactions already span 30 days.");
log(); log("Losses of the plan come from launches where the buying never reaches the trigger (the dev sells into nothing: fees and costs, a few %),");
log("and from bots or the tool's traders changing their habits: watch the later-half and per-day rows.");

// Drift check (2026-12-04): is the latest IST day's "the buying comes" lower than chance allows, given the earlier days? Binomial lower tail at the
// earlier days' rate, overall and split by wallets seen on earlier days vs new that day (on 12-03 the dip was the new wallets). Facts; an alarm, not a model.
{ const r = rows.filter((x) => x.noLinked), days = [...new Set(r.map((x) => istDay(x.t0)))].sort(), last = days[days.length - 1];
  const lowTail = (k: number, n: number, p: number) => { // P(X ≤ k), X ~ Binomial(n, p)
    if (p >= 1) return k >= n ? 1 : 0; let lc = 0, s = 0; for (let i = 0; i <= n; i++) { if (i) lc += Math.log(n - i + 1) - Math.log(i); if (i <= k) s += Math.exp(lc + i * Math.log(p) + (n - i) * Math.log(1 - p)); } return Math.min(1, s); };
  if (days.length >= 2) {
    const before = r.filter((x) => istDay(x.t0) < last), seen = new Set(before.map((x) => x.deployer));
    const chk = (name: string, g: Row[], ref: Row[]) => { const k = g.filter((x) => x.reach).length, p0 = ref.filter((x) => x.reach).length / ref.length;
      const pv = g.length && ref.length ? lowTail(k, g.length, p0) : NaN;
      log(`| ${name} | ${pc(k, g.length)} | ${ref.length ? `${(100 * p0).toFixed(1)}% (${ref.length})` : "–"} | ${Number.isFinite(pv) ? pv.toFixed(3) : "–"} | ${pv < 0.05 ? "**low: watch**" : Number.isFinite(pv) ? "ok" : "–"} |`); };
    const L = r.filter((x) => istDay(x.t0) === last);
    log(); log(`**Drift check, ${last} (the latest IST day) against the earlier days** (the buying comes; facts). "Chance" = of a day this low or lower if the rate`);
    log("hadn't changed (binomial at the earlier days' rate). Below 0.05 = watch; the split says whether it is the wallets launching that day or everyone."); log();
    log("| coins | latest day | earlier days | chance | |"); log("|---|---|---|---|---|");
    chk("all", L, before); chk("wallets seen on earlier days", L.filter((x) => seen.has(x.deployer)), before.filter((x) => seen.has(x.deployer)));
    const newL = L.filter((x) => !seen.has(x.deployer)), firstsBefore = before.filter((x) => !before.some((z) => z.deployer === x.deployer && z.t0 < x.t0));
    chk("wallets new that day (each one's coins)", newL, firstsBefore);
    // 2026-12-04: one spam wallet (17 dead coins in an hour) made this row "low" alone; one coin per wallet shows whether it's the market or one wallet.
    chk("wallets new that day (each one's first coin only)", newL.filter((x) => !newL.some((z) => z.deployer === x.deployer && z.t0 < x.t0)), firstsBefore); } }

// Factor register (2026-12-05, owner: "keep every small element which will impact our wins"): every choice or condition known before the launch,
// as a split A vs the rest, scored on "the buying comes" (devs who sold into it won ~100%, so this is what moves the win rate) in the earlier half,
// the later half and the forward test, with a status that updates itself each run. Facts about other deployers' coins; correlations, not causes.
// docs/win-factors.md holds the full list (also the elements this report can't score from these facts: reaction, landing, costs, …).
{ const r = rows.filter((x) => x.noLinked);
  const sortedT = [...creates].sort((u, v) => u - v), sortedS = [...specCreates].sort((u, v) => u - v);
  const countIn = (arr: number[], lo: number, hi: number) => { const lb = (v: number) => { let i = 0, j = arr.length; while (i < j) { const m = (i + j) >> 1; if (arr[m] < v) i = m + 1; else j = m; } return i; }; return lb(hi) - lb(lo); };
  const heatKnown = (x: Row) => windows.some(([s, e]) => x.t0 - 600 >= s && x.t0 <= e);
  const heat = (x: Row) => countIn(sortedT, x.t0 - 600, x.t0); // creates of every type in the 10 minutes before
  const hk = r.filter(heatKnown), heatMed = hk.length ? [...hk.map(heat)].sort((u, v) => u - v)[Math.floor(hk.length / 2)] : 0;
  const sym = (x: Row) => symbol.get(x.c.mint);
  // Market gate (2026-12-05): the spec launches of the hour before (≥ 3 with early facts, created and through their 5 s window before this create):
  // did the buying come on them? A live launcher sees this (shadow mode watches every spec launch), so a dip like 5 Dec could be waited out.
  const byT = [...r].sort((u, v) => u.t0 - v.t0);
  const recent = (x: Row) => byT.filter((z) => z.t0 < x.t0 - SEC && z.t0 >= x.t0 - 3600);
  const gateKnown = (x: Row) => recent(x).length >= 3, gateOk = (x: Row) => { const g = recent(x); return g.filter((z) => z.reach).length / g.length >= 0.8; };
  // Bayesian market gate (2026-12-06): beta-binomial with exponential forgetting. Each earlier spec coin whose 5 s window closed counts with weight
  // exp(−age/τ); prior Beta(10·p0, 10·(1−p0)) at the earlier half's rate p0 (a prior worth 10 coins). Posterior mean of "the buying comes" now.
  // Parameters fixed before looking (τ 1 h and 3 h, gate 0.85): the earlier half holds almost no dips, so tuning on it would be noise. Known when
  // the recent coins weigh ≥ 1 (otherwise the posterior is the prior).
  const half0 = byT.slice(0, Math.floor(byT.length / 2)), p0 = half0.length ? half0.filter((z) => z.reach).length / half0.length : 0.9;
  const post = (x: Row, tau: number) => { let w = 0, k = 0; for (const z of byT) { if (z.t0 >= x.t0 - SEC) break; const wi = Math.exp(-(x.t0 - z.t0) / tau); if (wi < 1e-3) continue; w += wi; k += wi * +z.reach; }
    return { w, m: (10 * p0 + k) / (10 + w) }; };
  // Each coin's public metadata (`npm run metadata`, a local cache; `--meta none` skips it): description, tweet link. 2026-12-05.
  type Meta = { ok: boolean; twitter?: string; descLen?: number; imageHost?: string };
  const metaAll: Record<string, Meta> = a.meta !== "none" && existsSync(a.meta!) ? JSON.parse(readFileSync(a.meta!, "utf8")) : {};
  const meta = (x: Row) => (metaAll[x.c.mint]?.ok ? metaAll[x.c.mint] : undefined);
  // [name, kind, applies to (the coins where the factor is known), A]
  const F: [string, string, (x: Row) => boolean, (x: Row) => boolean][] = [
    ["dev buy 4.00–5.00 SOL (vs 3.00)", "choice", () => true, (x) => x.dev >= 3.5],
    // Launch tool (2026-12-06): one-sided (left out) under the default --tool filter; with --tool any it asks whether Axiom launches draw more buying.
    ["launch tool Axiom (metadata on j7m.io; vs every other tool)", "choice", (x) => uri.has(x.c.mint), (x) => toolOf(uri.get(x.c.mint)) === "Axiom (j7m.io)"],
    ["deployer wallet funded < 1 h before (vs not)", "choice", (x) => !!x.c.deployerFunding, fundedSoon],
    ["ticker ≤ 8 characters (vs longer)", "choice", (x) => sym(x) !== undefined, (x) => [...sym(x)!].length <= 8],
    ["ticker all capitals (vs any lower case)", "choice", (x) => sym(x) !== undefined, (x) => sym(x) === sym(x)!.toUpperCase()],
    ["launch hour 12–24 IST (vs 00–12)", "choice", () => true, (x) => istHour(x.t0) >= 12],
    [`quiet market: < ${heatMed} creates of any type in the 10 min before, the median (vs busier)`, "choice", heatKnown, (x) => heat(x) < heatMed],
    ["no other spec-like launch (Axiom round 2–5 SOL) in the 60 s before (vs one or more)", "choice", heatKnown, (x) => countIn(sortedS, x.t0 - 60, x.t0) === 0],
    ["market gate: the buying came on ≥ 80% of the spec launches in the hour before (≥ 3 of them; vs fewer)", "choice", gateKnown, gateOk],
    ...[3600, 10800].map((tau) => [`Bayesian market gate: posterior P(buying) ≥ 0.85, recent spec coins weighted exp(−age/${tau / 3600} h) (vs below)`, "choice",
      (x: Row) => post(x, tau).w >= 1, (x: Row) => post(x, tau).m >= 0.85] as [string, string, (x: Row) => boolean, (x: Row) => boolean]),
    ["ticker derived from the name: equal, a prefix, the initials (vs not)", "choice", (x) => names.has(x.c.mint) && sym(x) !== undefined, (x) => tickerMatches(names.get(x.c.mint)!, sym(x)!)],
    ["new ticker: no coin of any type used it in the 60 min before (vs a copy)", "choice", (x) => sym(x) !== undefined && windows.some(([s0, e]) => x.t0 - 3600 >= s0 && x.t0 <= e),
      (x) => !(tickerTimes.get(sym(x)!.trim().toUpperCase()) ?? []).some((t) => t < x.t0 && t >= x.t0 - 3600)],
    ["topical: a word of the name used by ≥ 3 coins of other deployers in the 60 min before (vs not)", "choice",
      (x) => names.has(x.c.mint) && windows.some(([s0, e]) => x.t0 - 3600 >= s0 && x.t0 <= e), (x) => [...wordsOf(names.get(x.c.mint)!, sym(x) ?? "")].some((w) =>
        new Set((wordTimes.get(w) ?? []).filter(([t, dep]) => t < x.t0 && t >= x.t0 - 3600 && dep !== x.deployer).map(([t, dep]) => `${dep}${t}`)).size >= 3)],
    // Name content (2026-12-05): a known memecoin ticker, a theme keyword, a test-looking name, the script. Facts about the name only.
    ["ticker of a known memecoin (PEPE, DOGE, TRUMP, …; vs not)", "choice", (x) => sym(x) !== undefined, (x) => KNOWN_TICKERS.has(sym(x)!.trim().toUpperCase())],
    ["name has a theme keyword (animal, AI, politics, celebrity, money, food; vs none)", "choice", (x) => names.has(x.c.mint) && sym(x) !== undefined, (x) => theme(names.get(x.c.mint)!, sym(x)!) !== "no keyword"],
    ["name looks like a test or keyboard mash (vs not)", "choice", (x) => names.has(x.c.mint) && sym(x) !== undefined, (x) => looksSpam(names.get(x.c.mint)!, sym(x)!)],
    ["name in Latin letters only, no emoji (vs other scripts, emoji)", "choice", (x) => names.has(x.c.mint), (x) => script(names.get(x.c.mint)!) === "Latin"],
    ["metadata: a description of any length (vs empty)", "choice", (x) => !!meta(x), (x) => (meta(x)!.descLen ?? 0) > 0],
    ["metadata: links a tweet (x.com/…/status/…; vs a profile or nothing)", "choice", (x) => !!meta(x), (x) => /\/status\//.test(meta(x)!.twitter ?? "")],
    ["deployer wallet with ≥ 1,000 earlier transactions (vs fewer)", "condition", (x) => x.wTxs !== undefined, (x) => x.wTxs! >= 1000],
    // 2026-12-05: the 1,000–2,999 bucket drew buying on only 54.5% (22), so the split that matters is the count's cap (3,000: "at least 3,000").
    // Cut chosen after seeing the data: the slices below say whether it holds; each wallet's first coin is checked in FINDINGS.
    ["deployer wallet at the history count's cap, ≥ 3,000 earlier transactions (vs fewer; cut chosen after seeing the data)", "condition", (x) => x.wTxs !== undefined, (x) => x.wTxs! >= 3000],
    // The same among one-off launchers (one spec coin in our data), the group a launch of ours resembles (2026-12-05: no gap there).
    ["… among one-off launchers only (like ours)", "condition", (x) => x.wTxs !== undefined && nPer.get(x.deployer) === 1, (x) => x.wTxs! >= 3000],
    ["deployer's first coin in our data, like ours (vs later coins)", "condition", () => true, (x) => x.prior === 0],
  ];
  const rate = (g: Row[]) => (g.length ? g.filter((x) => x.reach).length / g.length : NaN);
  const Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const pTwo = (k1: number, n1: number, k2: number, n2: number) => { const p = (k1 + k2) / (n1 + n2), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
    return se > 0 ? 2 * (1 - Phi(Math.abs(k1 / n1 - k2 / n2) / se)) : 1; };
  // Printed twice (2026-12-05): on every coin, then on each wallet's first spec coin only, the launch ours would be and its weak point (risk 90.1%).
  const register = (r: Row[], title: string, intro: string[]) => {
  const sorted2 = [...r].sort((u, v) => u.t0 - v.t0), mid2 = sorted2.length ? sorted2[Math.floor(sorted2.length / 2)].t0 : 0;
  // "without the latest day" (2026-12-05): a single bad day (5 Dec) made launch hour look like a factor; a factor must hold without it too.
  const lastDay = r.length ? istDay(Math.max(...r.map((x) => x.t0))) : "";
  const slices: [string, (x: Row) => boolean][] = [["earlier half", (x) => x.t0 < mid2], ["later half", (x) => x.t0 >= mid2], ["forward test", (x) => x.t0 >= SPEC_FIXED],
    ["without the latest day", (x) => istDay(x.t0) !== lastDay]];
  const d = (g: Row[], A: (x: Row) => boolean) => { const a1 = g.filter(A), b1 = g.filter((x) => !A(x)); return { a1, b1, v: rate(a1) - rate(b1) }; };
  const pts = (v: number, na: number, nb: number) => (Number.isFinite(v) && na >= 5 && nb >= 5 ? `${v >= 0 ? "+" : "−"}${Math.abs(100 * v).toFixed(1)} (${na}/${nb})` : `– (${na}/${nb})`);
  log(); log(title); for (const t of intro) log(t);
  log("Status: **holds** = same sign in the earlier half, the later half, the forward test and without the latest day, and chance < 0.05 on all coins and without the latest day; **lean** = same sign in both halves,");
  log("chance < 0.2; **flips** = the halves disagree (no stable effect); otherwise no clear difference. Chance = two-sided, two-proportion test (launches");
  log("of one wallet aren't independent, so it is optimistic). Correlations, not causes. The full list with costs and timing: `docs/win-factors.md`.");
  log(); log(`| factor | kind | ${slices.map(([n]) => `Δ ${n}`).join(" | ")} | all: A vs rest | chance | status |`); log(`|---|---|${slices.map(() => "---|").join("")}---|---|---|`);
  for (const [name, kind, known, A] of F) {
    const g = r.filter(known);
    if (g.length && g.every((x) => A(x) === A(g[0]))) continue; // one-sided here (e.g. "first coin" among first coins)
    const all1 = d(g, A), parts = slices.map(([, s]) => d(g.filter(s), A));
    const ka = all1.a1.filter((x) => x.reach).length, kb = all1.b1.filter((x) => x.reach).length, na = all1.a1.length, nb = all1.b1.length;
    const p = na && nb ? pTwo(ka, na, kb, nb) : NaN, sgn = (v: number) => (Number.isFinite(v) ? Math.sign(v) : 0);
    const [e, l, f, w] = parts.map((q) => (q.a1.length >= 5 && q.b1.length >= 5 ? sgn(q.v) : 0));
    const pw = (() => { const q = parts[3], k1 = q.a1.filter((x) => x.reach).length, k2 = q.b1.filter((x) => x.reach).length; return q.a1.length && q.b1.length ? pTwo(k1, q.a1.length, k2, q.b1.length) : NaN; })();
    const status = na < 20 || nb < 20 ? "too few" : e && l && e !== l ? "flips" : e && e === l && e === f && e === w && p < 0.05 && pw < 0.05 ? `**holds** (${e > 0 ? "A helps" : "A hurts"})`
      : e && e === l && p < 0.2 ? `lean (${e > 0 ? "A helps" : "A hurts"})` : "no clear difference";
    log(`| ${name} | ${kind} | ${parts.map((q) => pts(q.v, q.a1.length, q.b1.length)).join(" | ")} | ${na ? `${(100 * ka / na).toFixed(1)}%` : "–"} vs ${nb ? `${(100 * kb / nb).toFixed(1)}%` : "–"} | ${Number.isFinite(p) ? p.toFixed(3) : "–"} | ${status} |`);
  }
  };
  register(r, `## Factor register: what known before the launch moves "the buying comes" (${r.length} coins without a linked buyer)`,
    ["Facts about other deployers' coins, each factor a split: A (named) vs the rest. Δ = A's rate − the rest's, in points (coins A/rest)."]);
  const firsts = r.filter((x) => !rows.some((z) => z.deployer === x.deployer && z.t0 < x.t0));
  register(firsts, `### The same on each wallet's first spec coin only (${firsts.length} coins): the launch ours would be, and its weak point`,
    ["A fresh wallet launches only first coins, so what moves the buying there is what matters for our launch. Halves and slices are",
     "re-cut on these coins; the rest as above. Factors that are one-sided here are left out."]);
  log(); log(`Ticker known for ${r.filter((x) => sym(x) !== undefined).length} coins (run files and shadow sessions); market heat for ${hk.length} (a run recorded the 10 minutes before; shadow-only coins lack it).`); }

// One wallet, many launches (2026-12-04): does the buying fade for a wallet that keeps launching and selling fast (do the buyers learn), and does a
// wallet's previous coin tell how its next one goes? Each wallet's spec coins in create order; scored on coins without a linked buyer. Facts.
{ const byW = new Map<string, Row[]>(); for (const x of [...rows].sort((u, v) => u.t0 - v.t0)) byW.set(x.deployer, [...(byW.get(x.deployer) ?? []), x]);
  const nth = new Map<Row, number>(), prev = new Map<Row, Row>();
  for (const g of byW.values()) g.forEach((x, i) => { nth.set(x, i + 1); if (i) prev.set(x, g[i - 1]); });
  const r = rows.filter((x) => x.noLinked), rp = r.filter((x) => prev.has(x)), P = (x: Row) => prev.get(x)!;
  const fastSell = (x: Row) => x.sellSlot - x.c.createSlot <= 5; // the dev's first sell within ~2 s of the create
  const bl = (name: string, g: Row[]) => log(`| ${name} | ${pc(g.filter((x) => x.reach).length, g.length)} |`);
  log(); log(`## One wallet, many launches: does the buying fade? (${r.length} coins without a linked buyer, ${byW.size} deployer wallets)`);
  log("Facts: each wallet's spec coins in create order. Do the buyers learn to avoid a wallet that keeps dumping on them, and does its previous coin tell");
  log("how the next goes? (A wallet's later launches are survivors: wallets whose coins drew nothing may have stopped launching.)");
  log(); log("| the coin is the wallet's … | the buying comes |"); log("|---|---|");
  bl("1st spec coin in our data (like ours)", r.filter((x) => nth.get(x) === 1)); bl("2nd", r.filter((x) => nth.get(x) === 2));
  bl("3rd–5th", r.filter((x) => nth.get(x)! >= 3 && nth.get(x)! <= 5)); bl("6th or later", r.filter((x) => nth.get(x)! >= 6));
  bl("previous coin: the buying came", rp.filter((x) => P(x).reach)); bl("previous coin: it didn't", rp.filter((x) => !P(x).reach));
  bl("previous coin: its dev sold within ~2 s (5 slots)", rp.filter((x) => fastSell(P(x)))); bl("previous coin: its dev sold later, or not in the window", rp.filter((x) => !fastSell(P(x))));
  bl("previous launch < 10 min before", rp.filter((x) => x.t0 - P(x).t0 < 600)); bl("previous launch ≥ 1 h before", rp.filter((x) => x.t0 - P(x).t0 >= 3600)); }

// Which trigger? Every (pts, sec) cell scored on the same coins: chosen on the earlier half (by create time), scored on the later half.
const gridMid = [...all].sort((x, y) => x.t0 - y.t0)[Math.floor(all.length / 2)]?.t0 ?? 0;
const cell = (g: Row[], pts: number, sec: number) => { const c = g.filter((x) => x.cov >= sec);
  const r = c.filter((x) => x.noLinked), f = c.filter((x) => followedBy(x, pts / 100, sec));
  const pr = r.length ? r.filter((x) => reachBy(x, pts / 100, sec)).length / r.length : NaN, pw = f.length ? f.filter((x) => x.win).length / f.length : NaN;
  return { est: pr * pw, nr: r.length, nf: f.length }; };
const early1 = all.filter((x) => x.t0 < gridMid), later1 = all.filter((x) => x.t0 >= gridMid);
log(); log(`## Which trigger: chosen on the earlier half, scored on the later half (${early1.length} / ${later1.length} coins of the spec)`);
log("Each cell: estimate (the buying comes × devs who did it won) on the earlier half → on the later half. Cells with < 20 devs who did it on the earlier half");
log("can't be picked (shown in brackets). Facts in both factors; the product is an estimate.");
log(); log(`| pts \\ within | ${GRID_SEC.map((s) => `${s} s`).join(" | ")} |`); log(`|---|${GRID_SEC.map(() => "---").join("|")}|`);
const fmt = (v: number) => (Number.isFinite(v) ? `${(100 * v).toFixed(1)}%` : "–");
// the best cell on a set of coins (≥ 20 devs who did it), first in grid order on ties
const pick = (g: Row[]) => { let b: { pts: number; sec: number; est: number } | undefined;
  for (const p of GRID_PTS) for (const sec of GRID_SEC) { const e = cell(g, p, sec); if (e.nf >= 20 && Number.isFinite(e.est) && (!b || e.est > b.est + 1e-12)) b = { pts: p, sec, est: e.est }; }
  return b; };
const best = pick(early1);
for (const p of GRID_PTS) {
  const cells = GRID_SEC.map((sec) => { const e = cell(early1, p, sec), l = cell(later1, p, sec);
    const txt = `${fmt(e.est)} → ${fmt(l.est)}`; return e.nf >= 20 ? txt : `(${txt})`; });
  log(`| +${p} | ${cells.join(" | ")} |`);
}
log();
if (best) {
  const l = cell(later1, best.pts, best.sec), d = cell(later1, PTS * 100, SEC);
  log(`Earlier-half pick: **+${best.pts} pts within ${best.sec} s**, ${fmt(best.est)} on the earlier half → **${fmt(l.est)} on the later half** (selection bias ${Number.isFinite(l.est) ? `${(100 * (best.est - l.est)).toFixed(1)} pts` : "–"}).`);
  log(`The spec's trigger (+${a.pts} pts within ${SEC} s) on the later half: ${fmt(d.est)}. A pick that doesn't beat the spec on the later half is no reason to change it.`);
} else log("No cell has ≥ 20 devs who did it on the earlier half: too few coins to choose.");

// Leave one IST day out (2026-12-03): one time split is one draw; here every day is held out once, the trigger is picked on the other days and
// scored on the held-out one, next to the spec's fixed trigger. A day the spec does badly on is drift; a pick that keeps losing to the spec is overfit.
const days = [...new Set(all.map((x) => istDay(x.t0)))].sort();
if (days.length >= 3) {
  log(); log(`## Which trigger, leave one day out (${days.length} IST days)`);
  log("Each row: the trigger picked on the other days (≥ 20 devs who did it), and both it and the spec scored on the held-out day (estimate from facts).");
  log(); log(`| held-out day | coins | pick on the other days | pick on the held-out day | spec (+${a.pts} pts within ${SEC} s) on the held-out day |`); log("|---|---|---|---|---|");
  let wins = 0, losses = 0;
  for (const d of days) {
    const test = all.filter((x) => istDay(x.t0) === d), b = pick(all.filter((x) => istDay(x.t0) !== d)), s0 = cell(test, PTS * 100, SEC);
    const t = b ? cell(test, b.pts, b.sec) : undefined, small = s0.nr < 20 ? " (under 20 coins: noise)" : "";
    if (t && Number.isFinite(t.est) && Number.isFinite(s0.est) && Math.abs(t.est - s0.est) > 1e-12) t.est > s0.est ? wins++ : losses++;
    log(`| ${d}${small} | ${test.length} | ${b ? `+${b.pts} pts within ${b.sec} s (${fmt(b.est)})` : "–"} | ${t ? fmt(t.est) : "–"} | ${fmt(s0.est)} |`);
  }
  log(); log(`The pick beat the spec on ${wins} held-out day(s) and lost on ${losses} (ties not counted).`);
}

// The loss case: the buying doesn't reach the trigger in time. Does it come later, and what did those real devs get?
const miss = rows.filter((x) => x.noLinked && !x.reach);
log(); log(`## When the trigger doesn't come (+${a.pts} pts within ${SEC} s; ${miss.length} coins of ${rows.filter((x) => x.noLinked).length} without a linked buyer)`);
for (const s2 of [10, 15].filter((v) => v > SEC)) { const g = miss.filter((x) => x.cov >= s2); log(`- reaches +${a.pts} pts within ${s2} s after all: ${pc(g.filter((x) => reachBy(x, PTS, s2)).length, g.length)}`); }
const mc = miss.filter((x) => x.eligible);
log(`- the real devs of these coins (closed, one buy, no co-buyers): won ${pc(mc.filter((x) => x.win).length, mc.length)}, mean result ${mc.length ? `${((100 * mc.reduce((s2, x) => s2 + x.result, 0)) / mc.length).toFixed(1)}%` : "–"} per SOL (facts; they chose their own sells)`);
if (miss.length < 20) log(`- under 20 coins: noise, shown for the record.`);

// Reaction time (2026-12-02): after the trigger fires, how long does the buying stay? Our sell lands some time after we see it (websocket, signing,
// the next slot); the others' net buying at that later moment is what we sell into. Facts (others' trades; one-second block times).
const netAt = (x: Row, T: number) => netAtPath(x.path, T);
const fired = rows.filter((x) => x.noLinked && x.reach).map((x) => ({ x, t: x.path.find(([t, n]) => t <= SEC && n >= PTS)![0] }));
log(); log(`## Reaction time: the others' net buying 0–10 s after the trigger (+${a.pts} pts within ${SEC} s; ${fired.length} coins where it fired)`);
log("What a sell landing that late would sell into. Facts: the other (unlinked) wallets' net buying in curve points, block times in whole seconds.");
log("Devs who sold into ≥ 2 pts won ~97–99% (above); below ~0.5 pts the fees and costs aren't covered.");
log(); log("| sell lands after the trigger | coins covered | still ≥ +2 pts | ≥ +1 pt | below +0.5 pts | median net (pts) |"); log("|---|---|---|---|---|---|");
for (const d of [0, 1, 2, 3, 5, 10]) {
  const g = fired.filter(({ x, t }) => x.cov >= t + d), v = g.map(({ x, t }) => 100 * netAt(x, t + d)).sort((p, q) => p - q);
  log(`| ${d} s | ${g.length} | ${pc(v.filter((n) => n >= 2).length, g.length)} | ${pc(v.filter((n) => n >= 1).length, g.length)} | ${pc(v.filter((n) => n < 0.5).length, g.length)} | ${g.length ? v[Math.floor(v.length / 2)].toFixed(1) : "–"} |`);
}

// Reaction in slots (2026-12-03): block times are whole seconds, which blurs the first second; every trade also has its slot (~0.4 s).
// The trigger slot = the slot of the unlinked trade that crossed --pts within --sec s. Facts.
const firedS = fired.map(({ x }) => { const i = x.path.findIndex(([t, n]) => t <= SEC && n >= PTS); return { x, s: x.slots[i][0], t: x.path[i][0] }; });
log(); log(`## Reaction in slots: the others' net buying 0–25 slots after the trigger slot (${firedS.length} coins where it fired)`);
log("The same as above, by slot (~0.4 s each): what a sell landing that many slots after the trigger's slot would sell into. Facts. A sell sent after seeing the");
log("trigger lands in a later slot, so after those buys; a sell landing in the trigger's own slot may land before them (see the devs' table below).");
log(); log("| sell lands after the trigger slot | coins covered | still ≥ +2 pts | below +0.5 pts | median net (pts) |"); log("|---|---|---|---|---|");
for (const k of [1, 2, 3, 5, 8, 13, 25]) {
  const g = firedS.filter(({ x, t }) => x.cov >= t + Math.ceil(k * 0.5)), v = g.map(({ x, s: s0 }) => 100 * netAtPath(x.slots, s0 + k)).sort((p, q) => p - q);
  log(`| ${k} (~${(k * 0.4).toFixed(1)} s) | ${g.length} | ${pc(v.filter((n) => n >= 2).length, g.length)} | ${pc(v.filter((n) => n < 0.5).length, g.length)} | ${g.length ? v[Math.floor(v.length / 2)].toFixed(1) : "–"} |`);
}
// The same by IST day (2026-12-05): does the buying fade faster on a weak day? Then reacting fast matters more there. Facts.
{
  const ks = [1, 3, 5, 8, 13], days = [...new Set(firedS.map(({ x }) => istDay(x.t0)))].sort();
  log(); log("By IST day: share of coins still ≥ +2 pts that many slots after the trigger slot. A weak day (less buying) whose buying also fades sooner would need a faster sell.");
  log(); log(`| day | ${ks.map((k) => `${k} (~${(k * 0.4).toFixed(1)} s)`).join(" | ")} |`); log(`|---|${ks.map(() => "---").join("|")}|`);
  for (const d of days) {
    const cells = ks.map((k) => {
      const g = firedS.filter(({ x, t }) => istDay(x.t0) === d && x.cov >= t + Math.ceil(k * 0.5));
      const n = g.filter(({ x, s: s0 }) => 100 * netAtPath(x.slots, s0 + k) >= 2).length;
      return g.length ? `${(100 * n / g.length).toFixed(1)}% (${n} of ${g.length})` : "–";
    });
    log(`| ${d} | ${cells.join(" | ")} |`);
  }
}
// How fast real devs' sells landed after the trigger, and what they got: what others already achieve live, send-to-land included. Facts.
const B: [string, number, number][] = [["0–3 slots (≤ ~1.2 s)", 0, 3], ["4–7 (~1.6–2.8 s)", 4, 7], ["8–12 (~3.2–4.8 s)", 8, 12], ["13–25 (~5–10 s)", 13, 25], ["26+ (> 10 s)", 26, Infinity]];
const devS = firedS.filter(({ x, s: s0 }) => x.eligible && Number.isFinite(x.sellSlot) && x.sellSlot >= s0);
log(); log(`## Real devs' first sell, in slots after the trigger slot (${devS.length} closed launches, one buy, no co-buyers, no linked buyer)`);
log("How soon after the buying crossed the trigger the real devs' sells landed, and how they did. Facts; they chose their own timing (later sellers may have");
log("watched the buying grow, so the later rows are not a safe plan for everyone). \"Before the buying\": the sell landed earlier in the trade order than");
log("the trades that took the others' net to the trigger (same slot), i.e. it sold into less.");
log(); log("| first sell landed | devs (after the buying) | won | median result per SOL | worst | before the buying: devs, won |"); log("|---|---|---|---|---|---|");
const med = (v: number[]) => { const q = [...v].sort((p, q2) => p - q2); return q.length ? q[Math.floor(q.length / 2)] : NaN; };
for (const [name, lo, hi] of B) {
  const g = devS.filter(({ x, s: s0 }) => x.sellSlot - s0 >= lo && x.sellSlot - s0 <= hi), ok = g.filter(({ x }) => x.atSell >= PTS), early = g.filter(({ x }) => x.atSell < PTS);
  log(`| ${name} | ${ok.length} | ${pc(ok.filter(({ x }) => x.win).length, ok.length)} | ${ok.length ? `${(100 * med(ok.map(({ x }) => x.result))).toFixed(1)}%` : "–"} | ${ok.length ? `${(100 * Math.min(...ok.map(({ x }) => x.result))).toFixed(1)}%` : "–"} | ${early.length}, ${early.filter(({ x }) => x.win).length} |`);
}
const within = (k: number) => devS.filter(({ x, s: s0 }) => x.sellSlot - s0 <= k).length;
log(); log(`Share of these devs whose sell landed within 3 slots of the trigger: ${pc(within(3), devS.length)}; within 5: ${pc(within(5), devS.length)}.`);

// Risk (2026-12-03): what a launch of ours makes or loses, replayed on the facts (`risk.ts`); the replay checked against real devs' own exits;
// execution facts around real devs' sells; a bankroll over many launches. An estimate built from facts.
{
  const STAKE = Number(a.stake), sol = (v: bigint | number) => Number(v) / 1e9;
  const curves = new Map<string, Curve>(); const curveOf = (m: string) => { const p = params.get(m); if (p && !curves.has(m)) curves.set(m, new Curve(p)); return curves.get(m); };
  const fireSlotOf = (x: Row) => { if (!x.reach) return undefined; const i = x.path.findIndex(([t, n]) => t <= SEC && n >= PTS); return x.slots[i][0]; };
  // Launch overhead: what the real spec devs paid beyond their Pump trades (create rent, tx and priority fees, tips, the launch tool's fee, rent back),
  // clean closed launches with one buy. It scales with the SOL traded (≈ 1.2% of buy + sells, ~0 fixed: a platform fee, not rent; 2026-12-03), so it is
  // charged as a rate on each replayed launch's own volume (cost + proceeds).
  const ohl = rows.filter((x) => x.l && closed(x.l) && x.l.mixedTxs === 0 && x.l.buys === 1 && x.l.solIn + x.l.solOut > 0).map((x) => x.l!);
  const ohs = ohl.map((l) => -overhead(l)).sort((p, q) => p - q), rates = ohl.map((l) => -overhead(l) / (l.solIn + l.solOut)).sort((p, q) => p - q);
  const qv = (v: number[], p: number) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const RATE = rates.length ? qv(rates, 0.5) : 0, RATE90 = rates.length ? qv(rates, 0.9) : 0;
  const base = rows.filter((x) => x.noLinked && curveOf(x.c.mint));
  type R = { x: Row; r: NonNullable<ReturnType<typeof replay>>; res: number; perSol: number };
  const replayAll = (k: number, g = base, rate = RATE): R[] => g.flatMap((x) => { const r = replay(x.c, curveOf(x.c.mint)!, x.linked, fireSlotOf(x), k, SEC);
    if (!r) return []; const res = sol(r.trade) - rate * sol(r.cost + r.proceeds); return [{ x, r, res, perSol: res / sol(r.cost) }]; });
  const pct = (v: number) => `${(100 * v).toFixed(1)}%`, pct2 = (v: number) => `${(100 * v).toFixed(3)}%`;
  const statRow = (name: string, g: R[]) => {
    if (!g.length) return `| ${name} | 0 | – | – | – | – | – | – | – |`;
    const v = g.map((y) => y.perSol).sort((p, q) => p - q), lose = v.filter((y) => y <= 0), five = g.filter((y) => Math.round(y.x.dev) === 5).map((y) => y.res);
    return `| ${name} | ${g.length} | ${pc(v.length - lose.length, v.length)} | ${pct(v.reduce((s2, y) => s2 + y, 0) / v.length)} | ${pct(qv(v, 0.5))} | ${pct(qv(v, 0.05))} | ${pct(v[0])} | ${lose.length ? pct(lose.reduce((s2, y) => s2 + y, 0) / lose.length) : "–"} | ${five.length ? `${(five.reduce((s2, y) => s2 + y, 0) / five.length).toFixed(3)} (${five.length})` : "–"} |`;
  };
  const K = 3, at3 = replayAll(K);
  log(); log(`## Risk: what a launch of ours makes or loses, replayed on the facts (${base.length} coins of the spec without a linked buyer)`);
  log("**Estimate built from facts.** Each coin's real trades replayed with our dev in its dev's place: we buy what it bought in the create tx (same tokens, same");
  log("cost), every other wallet's trades stay as they were (up to our sell they are the trades they really made after the same create and dev buy), and we");
  log(`sell everything k slots after the trigger's slot, or at ${SEC} s (+ k slots) if it didn't fire, at the worse of landing first or last in that slot.`);
  log("Exact curve math (`curve.ts`) on each run's parameters. Win = result > 0 after the launch overhead. Creator fees (ours to claim) are not counted.");
  const noPar = rows.filter((x) => x.noLinked).length - base.length, clamped = at3.filter((y) => y.r.negClamped).length;
  log(); log(`- Launch overhead (the real spec devs' measured cost beyond their Pump trades: create rent, tx and priority fees, tips, the launch tool's fee, rent back;`
    + ` ${ohl.length} clean closed launches): median ${ohs.length ? sol(qv(ohs, 0.5)).toFixed(4) : "–"} SOL per launch; it scales with the SOL traded: median ${pct(RATE)} of buy + sells`
    + ` (10th–90th pct ${rates.length ? `${pct(qv(rates, 0.1))}–${pct(RATE90)}` : "–"}). Charged at the median rate on each replayed launch's buy + sell (stressed: the 90th pct).`);
  if (at3.length) log(`- Creator fees we could claim (our own buy and sell + the others' trades before our sell; not in the results): mean ${(at3.reduce((s2, y) => s2 + sol(y.r.creatorFees), 0) / at3.length).toFixed(4)} SOL per launch (k = ${K}).`);
  log(`- Left out: ${noPar} without run parameters; at k = ${K}, ${base.length - at3.length} whose dev buy is missing from the facts or whose early window doesn't cover the sell.`
    + (clamped ? ` Others' net below 0 at the sell (tokens that reached them another way, not possible in ours) counted as 0: ${clamped}.` : ""));

  // The replay checked against reality: real devs (closed, one buy, no co-buyers, no linked buyer) who sold the whole bag in one sell inside the window.
  const chkCoins = rows.filter((x) => curveOf(x.c.mint)).map((x) => replaySells(x.c, curveOf(x.c.mint)!)).filter((v) => v.length);
  const chk = chkCoins.flat().map((d) => Number(d.predicted - d.actual) / Number(d.cost));
  log(); log(`**The replay checked against real sells** (${chk.length} dev sells in ${chkCoins.length} coins' windows, each priced from the curve state rebuilt from all earlier trades`);
  if (chk.length) { const ab = chk.map(Math.abs).sort((p, q) => p - q);
    log(`vs what it really returned): error per SOL bought median ${pct2(qv(ab, 0.5))}, 90th pct ${pct2(qv(ab, 0.9))}, largest ${pct2(ab[ab.length - 1])}; mean signed ${pct2(chk.reduce((s2, y) => s2 + y, 0) / chk.length)} (positive = the replay is optimistic).`); }
  else log("vs what it really returned): none in these facts.");

  log(); log(`| sell lands after the trigger slot | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per ${STAKE.toFixed(2)} SOL launch (n) |`);
  log("|---|---|---|---|---|---|---|---|---|");
  for (const k of [1, 3, 5, 8]) log(statRow(`${k} slot${k > 1 ? "s" : ""} (~${(k * SLOT_SEC).toFixed(1)} s)`, k === K ? at3 : replayAll(k)));
  // Creator fees (2026-12-04): ours to claim (the vault of the coin's creator, i.e. us): the creator fee on our own buy and sell and on the others' trades
  // before our sell. Claiming costs one transaction; counted here as a second row, since the money arrives only when claimed.
  log(statRow(`${K} slots, creator fees claimed (ours, counted)`, at3.map((y) => { const res = y.res + sol(y.r.creatorFees); return { ...y, res, perSol: res / sol(y.r.cost) }; })));

  // Where the overhead is paid (2026-12-04): per transaction of the same launches. The sells mostly go through routers that charge their own fee; a sell
  // sent straight to Pump pays only Pump's fees, the tx fee and a tip. Scenario (estimate): the create tx's measured overhead rate on our buy, our sell
  // straight to Pump with a tip of --tip SOL (an assumption: the real devs' tips seen in sample sells were ~0.002–0.025 SOL).
  const txo = ohl.length ? rows.filter((x) => x.l && ohl.includes(x.l) && x.lc).flatMap((x) => txOverhead(x.lc!)) : [];
  const rateOf = (kind: string) => { const v = txo.filter((t) => t.kind === kind && t.vol > 0).map((t) => -t.extra / t.vol).sort((p, q) => p - q); return { n: v.length, med: v.length ? qv(v, 0.5) : NaN }; };
  const cr = rateOf("create"), sr = rateOf("sell"), direct = txo.filter((t) => t.kind === "sell" && t.programs.every((p) => p === "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P"));
  if (cr.n && sr.n) {
    const TIP = Number(a.tip);
    const dir = at3.map((y) => { const res = sol(y.r.trade) - cr.med * sol(y.r.cost) - TIP; return { ...y, res, perSol: res / sol(y.r.cost) }; });
    log(); log(`Where the overhead is paid (facts, the same ${ohl.length} launches' transactions): the create + buy tx ${pct(cr.med)} of its SOL (median, ${cr.n} txs; create rent included),`
      + ` each sell ${pct(sr.med)} of its SOL (${sr.n} txs; ${direct.length} sent straight to Pump, the rest through routers that take their own fee, plus tips).`);
    log(`A sell sent straight to Pump skips the router's fee (scenario, estimate: the create tx's rate on our buy, a ${TIP} SOL tip on the sell, assumed):`);
    log(); log(statRow(`${K} slots, sell straight to Pump (${TIP} SOL tip)`, dir));
    // 2026-12-05: both levers are ours (we are the creator; we send our own sell), so the launch as we'd run it combines them. The misses alone
    // (the trigger didn't fire, sold at --sec) show what a miss costs then.
    const both = dir.map((y) => { const res = y.res + sol(y.r.creatorFees); return { ...y, res, perSol: res / sol(y.r.cost) }; });
    log(statRow(`${K} slots, straight to Pump + creator fees claimed (the launch as we'd run it)`, both));
    log(statRow(`… where the trigger didn't fire (a miss, sold at ${SEC} s)`, both.filter((y) => !y.r.fired)));
    const firstRule = (y: R) => symbol.has(y.x.c.mint) && [...symbol.get(y.x.c.mint)!].length <= 8 && !rows.some((z) => z.deployer === y.x.deployer && z.t0 < y.x.t0);
    log(statRow("… following every rule, the wallet's first spec coin (our launch)", both.filter(firstRule)));
    log(statRow("… the same, forward test (created after the spec was fixed)", both.filter((y) => firstRule(y) && y.x.t0 >= SPEC_FIXED)));

    // Dynamic exit (2026-12-06, optimal stopping on slots): after the trigger, hold while the others' net buying keeps rising; decide to sell at the
    // first slot where it is d points below its peak so far, or at C slots after the trigger; the sell lands L = K slots after the decision (the
    // fixed rule is C = 0). Costs as we'd run it. (d, C) chosen on the earlier half (most wins, then the highest mean), scored on the later half
    // and the forward test, all on the same coins (those whose early window covers the longest hold). Estimate built from facts.
    const asRun = (g: Row[], decide: (x: Row) => number | undefined): R[] => g.flatMap((x) => {
      const r = replay(x.c, curveOf(x.c.mint)!, x.linked, decide(x), K, SEC); if (!r) return [];
      const res = sol(r.trade) - cr.med * sol(r.cost) - TIP + sol(r.creatorFees); return [{ x, r, res, perSol: res / sol(r.cost) }]; });
    const dyn = (d: number, C: number) => (x: Row) => { const F = fireSlotOf(x); if (F === undefined) return undefined;
      let peak = -Infinity; for (let s0 = F; s0 < F + C; s0++) { const n = 100 * netAtPath(x.slots, s0); peak = Math.max(peak, n); if (peak - n >= d) return s0; } return F + C; };
    const DS = [0.5, 1, 2, 3, 5, Infinity], CS = [0, 2, 5, 8, 13, 20], CMAX = Math.max(...CS);
    const cover = new Set(asRun(base, (x) => { const F = fireSlotOf(x); return F === undefined ? undefined : F + CMAX; }).map((y) => y.x));
    const pool = base.filter((x) => cover.has(x)), sortedP = [...pool].sort((p, q) => p.t0 - q.t0), midP = sortedP.length ? sortedP[Math.floor(sortedP.length / 2)].t0 : 0;
    const score = (g: R[]) => ({ w: g.filter((y) => y.perSol > 0).length / (g.length || 1), m: g.reduce((s0, y) => s0 + y.perSol, 0) / (g.length || 1) });
    const grid = DS.flatMap((d) => CS.filter((C) => C > 0 || d === Infinity).map((C) => ({ d, C, e: score(asRun(pool.filter((x) => x.t0 < midP), dyn(d, C))) })))
      .sort((p, q) => q.e.w - p.e.w || q.e.m - p.e.m);
    const name = (d: number, C: number) => (C === 0 ? `fixed: sell at the trigger (lands ${K} slots later)` : d === Infinity ? `hold ${C} slots after the trigger, then sell` : `sell when ${d} pts below the peak, at most ${C} slots after the trigger`);
    log(); log(`**Dynamic exit** (optimal stopping on slots, estimate, as we'd run it): hold while the others' net buying rises, sell when it falls d pts below its`);
    log(`peak or C slots after the trigger; the sell lands ${K} slots after the decision. ${pool.length} coins whose early window covers ${CMAX} slots after the trigger;`);
    log(`(d, C) chosen on the earlier half (most wins, then the highest mean). Earlier half, top 5 of ${grid.length}: ${grid.slice(0, 5).map((g) => `${g.C === 0 ? "fixed" : `${g.d === Infinity ? "–" : g.d} pts / ${g.C} slots`} ${(100 * g.e.w).toFixed(1)}% ${(100 * g.e.m).toFixed(1)}%`).join("; ")}.`);
    const pick = grid[0], later = pool.filter((x) => x.t0 >= midP), fwd = pool.filter((x) => x.t0 >= SPEC_FIXED);
    const best = [...grid].sort((p, q) => q.e.m - p.e.m)[0];
    if (best) log(`Highest mean on the earlier half instead: ${name(best.d, best.C)}: ${(100 * best.e.w).toFixed(1)}% wins, mean ${(100 * best.e.m).toFixed(1)}% (what chasing the upside costs in wins).`);
    log(); log(`| exit rule | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per ${STAKE.toFixed(2)} SOL launch (n) |`); log("|---|---|---|---|---|---|---|---|---|");
    for (const [lab, g] of [["later half", later], ["forward test", fwd]] as [string, Row[]][]) {
      log(statRow(`${lab}: ${name(Infinity, 0)}`, asRun(g, dyn(Infinity, 0))));
      if (pick && pick.C > 0) log(statRow(`${lab}: ${name(pick.d, pick.C)} (chosen)`, asRun(g, dyn(pick.d, pick.C))));
      if (best && best !== pick) log(statRow(`${lab}: ${name(best.d, best.C)} (highest mean, earlier half)`, asRun(g, dyn(best.d, best.C))));
    }
    // The market gate in money (2026-12-06): when the hour's earlier spec launches mostly drew no buying (the gate closed: < 80% of ≥ 3), does a
    // launch still pay on average? A miss costs little, so the gate matters for the win rate more than for the mean.
    { const byT2 = [...rows.filter((x) => x.noLinked)].sort((p, q) => p.t0 - q.t0);
      const rec = (x: Row) => byT2.filter((z) => z.t0 < x.t0 - SEC && z.t0 >= x.t0 - 3600);
      const closedGate = (y: R) => { const g = rec(y.x); return g.length >= 3 && g.filter((z) => z.reach).length / g.length < 0.8; };
      const openGate = (y: R) => { const g = rec(y.x); return g.length >= 3 && g.filter((z) => z.reach).length / g.length >= 0.8; };
      log(statRow("market gate open (≥ 80% of the hour's ≥ 3 earlier spec launches drew the buying)", both.filter(openGate)));
      log(statRow("market gate closed (below 80%): launching anyway", both.filter(closedGate))); }
    // The frontier (win rate vs mean) by hold length, earlier and later half: the owner's goal ranks wins first, but the mean is what a bankroll earns.
    log(); log("Hold length after the trigger, wins and mean result per SOL (earlier half → later half):"); log();
    log("| hold | earlier half | later half | forward test |"); log("|---|---|---|---|");
    for (const C of CS) { const f = (g: Row[]) => { const e = score(asRun(g, dyn(Infinity, C))); return `${(100 * e.w).toFixed(1)}% / ${e.m >= 0 ? "+" : ""}${(100 * e.m).toFixed(1)}%`; };
      log(`| ${C ? `${C} slots (~${(C * SLOT_SEC).toFixed(1)} s)` : "none (sell at the trigger)"} | ${f(pool.filter((x) => x.t0 < midP))} | ${f(later)} | ${f(fwd)} |`); }
    log();
    // The replay keeps the others' real trades up to our sell; where the real dev sold before it, those trades reacted to a dump our holding launch
    // wouldn't make. Both rules again on the coins where the real dev's first sell came after the longer hold's sell (faithful for both).
    if (best && best.C > 0) {
      const devSell = (x: Row) => { const W = new Set(x.c.wallets); const sl = x.c.trades.filter((t) => W.has(t.user) && !t.buy).map((t) => t.slot); return sl.length ? Math.min(...sl) : Infinity; };
      const faithful = pool.filter((x) => { const D = dyn(best.d, best.C)(x); const sellAt = (D ?? x.c.createSlot + Math.round(SEC / SLOT_SEC)) + K; return devSell(x) > sellAt; });
      log(statRow(`real dev still holding at the longer sell (${faithful.length} coins): ${name(Infinity, 0)}`, asRun(faithful, dyn(Infinity, 0))));
      log(statRow(`… same coins: ${name(best.d, best.C)}`, asRun(faithful, dyn(best.d, best.C))));
    } }
  const sorted3 = [...at3].sort((p, q) => p.x.t0 - q.x.t0), mid3 = sorted3.length ? sorted3[Math.floor(sorted3.length / 2)].x.t0 : 0;
  const nPer3 = new Map<string, number>(); for (const x of rows) nPer3.set(x.deployer, (nPer3.get(x.deployer) ?? 0) + 1);
  log(); log(`By group, landing ${K} slots after the trigger slot (~${(K * SLOT_SEC).toFixed(1)} s):`);
  log(); log(`| group | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per ${STAKE.toFixed(2)} SOL launch (n) |`); log("|---|---|---|---|---|---|---|---|---|");
  const slot0 = (y: R) => fireSlotOf(y.x) === y.x.c.createSlot; // fired on buys in the create's own slot (snipers; some flip within 1–3 slots)
  for (const [name, g] of [["the trigger fired", at3.filter((y) => y.r.fired)], ["… on buys in the create's own slot", at3.filter((y) => y.r.fired && slot0(y))],
    ["… in a later slot", at3.filter((y) => y.r.fired && !slot0(y))], [`it didn't (sold at ${SEC} s)`, at3.filter((y) => !y.r.fired)],
    ["earlier half (by create time)", at3.filter((y) => y.x.t0 < mid3)], ["later half", at3.filter((y) => y.x.t0 >= mid3)],
    ["later half, wallets not seen in the earlier half", at3.filter((y) => y.x.t0 >= mid3 && !at3.some((z) => z.x.t0 < mid3 && z.x.deployer === y.x.deployer))],
    [FIXED_LABEL, at3.filter((y) => y.x.t0 >= SPEC_FIXED)],
    ["… and the wallet's first spec coin in our data", at3.filter((y) => y.x.t0 >= SPEC_FIXED && !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    ["wallet with one launch of the spec here (one-off)", at3.filter((y) => nPer3.get(y.x.deployer) === 1)],
    ["the wallet's first spec coin in our data", at3.filter((y) => !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    ["deployer wallet funded < 1 h before the create", at3.filter((y) => y.x.c.deployerFunding && fundedSoon(y.x))],
    ["… and its first spec coin in our data", at3.filter((y) => y.x.c.deployerFunding && fundedSoon(y.x) && !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    ["deployer wallet: SOL came in among its last 3 txs before the create", at3.filter((y) => y.x.c.deployerFunding && fundedLast(y.x))],
    ["… and its first spec coin in our data", at3.filter((y) => y.x.c.deployerFunding && fundedLast(y.x) && !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    ["… and created after the spec was fixed (forward test), first coin", at3.filter((y) => y.x.t0 >= SPEC_FIXED && y.x.c.deployerFunding && fundedLast(y.x) && !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    ["deployer wallet: no SOL in among its last 3 txs, first coin", at3.filter((y) => y.x.c.deployerFunding && !fundedLast(y.x) && !at3.some((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0))],
    // A series from one wallet (2026-12-04): the next coin after the wallet's previous spec coin won / lost in this replay (retire a wallet after a loss?).
    ...(() => { const prevOf = (y: R) => at3.filter((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0).sort((p, q) => q.x.t0 - p.x.t0)[0];
      const w = at3.filter((y) => prevOf(y)); return [["the wallet's previous spec coin won here", w.filter((y) => prevOf(y)!.res > 0)],
        ["the wallet's previous spec coin lost here", w.filter((y) => prevOf(y)!.res <= 0)],
        ["the wallet's 2nd spec coin, its 1st won here (a series of ours)", w.filter((y) => !prevOf(prevOf(y)!) && prevOf(y)!.res > 0)],
        ["the wallet's 3rd–5th, all earlier ones won here", w.filter((y) => { let n = 0, z: R | undefined = prevOf(y); for (; z; z = prevOf(z)) { if (z.res <= 0) return false; n++; } return n >= 2 && n <= 4; })],
        ["forward test: the wallet's previous spec coin won here", w.filter((y) => y.x.t0 >= SPEC_FIXED && prevOf(y)!.res > 0)]] as [string, R[]][]; })(),
    // Following every rule (2026-12-05): ticker ≤ 8, and the wallet's first spec coin or all its earlier ones drew the buying (the series rule).
    ...(() => { const short = (y: R) => symbol.has(y.x.c.mint) && [...symbol.get(y.x.c.mint)!].length <= 8;
      const earlier = (y: R) => rows.filter((z) => z.deployer === y.x.deployer && z.t0 < y.x.t0);
      const R0 = at3.filter((y) => short(y) && earlier(y).every((z) => z.reach));
      return [["following every rule (ticker ≤ 8; first coin, or all earlier ones drew the buying)", R0],
        ["… the wallet's first spec coin (a launch of ours)", R0.filter((y) => earlier(y).length === 0)],
        ["… a later coin of the series", R0.filter((y) => earlier(y).length > 0)],
        ["… forward test (created after the spec was fixed)", R0.filter((y) => y.x.t0 >= SPEC_FIXED)],
        ["… forward test, the wallet's first spec coin", R0.filter((y) => y.x.t0 >= SPEC_FIXED && earlier(y).length === 0)]] as [string, R[]][]; })(),
    // Per IST day (2026-12-03 22:00 IST): the drift check of the estimate itself, not only of "the buying comes".
    ...[...new Set(at3.map((y) => istDay(y.x.t0)))].sort().map((d) => [`${d} (IST)`, at3.filter((y) => istDay(y.x.t0) === d)] as [string, R[]]),
    ...hourGroups(at3, (y) => y.x.t0),
    ...[3, 4, 5].map((v) => [`dev buy ${v}.00 SOL`, at3.filter((y) => Math.round(y.x.dev) === v)] as [string, R[]])] as [string, R[]][]) log(statRow(name, g));

  // Execution facts around real devs' sells (closed, one buy, no co-buyers, no linked buyer).
  const el = rows.filter((x) => x.eligible), race = el.flatMap((x) => { const r = sellRace(x.c); return r ? [{ x, r, fs: fireSlotOf(x) }] : []; });
  const fast = race.filter((y) => y.fs !== undefined && y.x.sellSlot >= y.fs && y.x.sellSlot - y.fs <= 5);
  const fails = el.flatMap((x) => { const f = x.lc ? failedBeforeSell(x.lc) : undefined; return f ? [f] : []; }), fl = fails.filter((f) => f.failed > 0);
  const ff = fl.map((f) => f.firstFailedToSell!).sort((p, q) => p - q);
  log(); log("**Execution (facts, real devs: closed, one buy, no co-buyers, no linked buyer):**");
  log(`- Another wallet's sell earlier in the same slot as the dev's first sell (it sold ahead): ${pc(race.filter((y) => y.r.ahead > 0).length, race.length)};`
    + ` for sells landing ≤ 5 slots after the trigger slot: ${pc(fast.filter((y) => y.r.ahead > 0).length, fast.length)}.`);
  log(`- Sandwiched (one wallet sold just before the dev's first sell and bought after it, same slot): ${pc(race.filter((y) => y.r.sandwich).length, race.length)}.`);
  log(`- A failed transaction paid by a dev wallet before its first sell landed (most likely a sell that didn't land): ${pc(fl.length, fails.length)}`
    + (ff.length ? `; the sell landed a median ${qv(ff, 0.5)} s after the first failure (90th pct ${qv(ff, 0.9)} s).` : ".")
    + ` Coins whose failed txs were too many to fetch (bots probing): ${el.filter((x) => (x.lc?.failedSkipped ?? 0) > 0).length}.`);

  // Bankroll: many launches in a row (results per SOL resampled, each launch independent: a bad day hits several in a row, see the per-day rows).
  const oneOff = rows.filter((x) => x.noLinked && nPer3.get(x.deployer) === 1), pLow = oneOff.length ? wilson(oneOff.filter((x) => x.reach).length, oneOff.length)[0] : NaN;
  const at5 = replayAll(5, base, RATE90), f5 = at5.filter((y) => y.r.fired).map((y) => y.perSol), n5 = at5.filter((y) => !y.r.fired).map((y) => y.perSol), v3 = at3.map((y) => y.perSol);
  log(); log(`**Bankroll over many launches of ${STAKE.toFixed(2)} SOL each** (estimate; results per SOL resampled, launches independent, 4,000 draws, seeded).`);
  log(`"Stressed": the buying comes only at the lower 90% bound for one-off wallets (${Number.isFinite(pLow) ? pct(pLow) : "–"} of ${oneOff.length}), every sell lands 5 slots late, overhead at its 90th pct rate.`);
  // Series (2026-12-04): each wallet launches up to 10 times and is retired at its first loss (then a fresh wallet): a fresh wallet's launch is drawn from
  // the wallets' first spec coins, a later one from coins whose wallet's previous spec coin won (both replayed at k = 3).
  const prevAt3 = (y: R) => at3.filter((z) => z.x.deployer === y.x.deployer && z.x.t0 < y.x.t0).sort((p, q) => q.x.t0 - p.x.t0)[0];
  const firstV = at3.filter((y) => !prevAt3(y)).map((y) => y.perSol), nextV = at3.filter((y) => prevAt3(y) && prevAt3(y)!.res > 0).map((y) => y.perSol);
  const seriesDraw = (n: number) => { let calls = 0, inWallet = 0; // the state resets every n calls: bankroll() draws n launches per repetition
    return (rnd: () => number) => { if (calls++ % n === 0) inWallet = 0; const pool = inWallet === 0 ? firstV : nextV, v = pool[Math.floor(rnd() * pool.length)];
      inWallet = v <= 0 || inWallet + 1 >= 10 ? 0 : inWallet + 1; return v; }; };
  log(`"Series": up to 10 launches per wallet, a fresh wallet after a loss (first launches drawn from wallets' first spec coins, ${firstV.length}; later ones from coins after the wallet's previous one won, ${nextV.length}).`);
  log(); log("| launches | scenario | ending below the start | median total (SOL) | 5th pct total (SOL) | 95th pct worst drawdown (SOL) |"); log("|---|---|---|---|---|---|");
  for (const n of [10, 20, 50]) {
    const rowsB: [string, ((rnd: () => number) => number) | undefined][] = [
      ["series (k = 3)", firstV.length && nextV.length ? seriesDraw(n) : undefined],
      [`as the facts (k = ${K})`, v3.length ? (rnd) => v3[Math.floor(rnd() * v3.length)] : undefined],
      ["stressed", f5.length && n5.length && Number.isFinite(pLow) ? (rnd) => (rnd() < pLow ? f5[Math.floor(rnd() * f5.length)] : n5[Math.floor(rnd() * n5.length)]) : undefined]];
    for (const [name, d] of rowsB) {
      if (!d) { log(`| ${n} | ${name} | – | – | – | – |`); continue; }
      const b = bankroll(d, n, STAKE);
      log(`| ${n} | ${name} | ${pct(b.pLoss)} | ${b.median.toFixed(2)} | ${b.p5.toFixed(2)} | ${b.dd95.toFixed(2)} |`);
    }
  }
  const nf = at3.filter((y) => !y.r.fired).map((y) => y.perSol);
  if (nf.length) { const m = nf.reduce((s2, y) => s2 + y, 0) / nf.length;
    log(); log(`If the buying stopped coming altogether (the edge gone: bots or the tool's traders change), every launch is a no-buyer launch: ${pct(m)} each`
      + ` (the "didn't" row), so 10 / 20 / 50 launches of ${STAKE.toFixed(2)} SOL lose ${[10, 20, 50].map((n) => (-n * STAKE * m).toFixed(2)).join(" / ")} SOL. The per-day rows and shadow sessions watch for it.`); }
  if (base.length < 20) log(`\nUnder 20 coins: noise, shown for the record.`);
}

if (!a["no-report"]) {
  console.error(`→ ${writeReport("plan", out)}`);
}
