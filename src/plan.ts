// `npm run plan -- [early files/dirs] [--ledgers data/ledgers] [--runs data] [--tool "Axiom (j7m.io)"] [--pts 3] [--sec 5] [--no-report]`
// The current launch spec, scored on on-chain facts (2026-12-02): launch tool, round 2–5 SOL dev buy, no bundle; sell everything once other
// (unlinked) wallets' net buying reaches --pts curve points within --sec seconds. Two halves, both facts:
//   1. does the buying come? (every coin of the spec with early data covering --sec s: unlinked net buying reaching --pts in time)
//   2. what did real devs get who did it? (closed launches, one buy, no co-buyers, no linked early buyer, first sell within --sec s after ≥ --pts)
// plus the combined estimate (labelled), a time split (earlier / later half by create time), and each IST day (the drift check).
// Writes reports/plan/<IST ts>.md.
import { parseArgs } from "node:util";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pickFullRuns, readJson } from "./runs";
import { closed, wilson } from "./launches";
import { type LedgerFile, summarize } from "./ledger-core";
import { type EarlyCoin, type EarlyFile, operatorWallets } from "./early-core";
import { isSpecLaunch, netAt as netAtPath, unlinkedPath } from "./spec";
import type { RunFile } from "./types";
import { istDay, istTime } from "./time";
import { writeReport } from "./reports";

const { values: a, positionals } = parseArgs({ allowPositionals: true, options: {
  ledgers: { type: "string", default: "data/ledgers" }, runs: { type: "string", default: "data" }, tool: { type: "string", default: "Axiom (j7m.io)" },
  pts: { type: "string", default: "3" }, sec: { type: "string", default: "5" }, "no-report": { type: "boolean", default: false } } });
const PTS = Number(a.pts) / 100, SEC = Number(a.sec), TOOL = a.tool!;
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];

const early = new Map<string, EarlyCoin>();
for (const f of (positionals.length ? positionals : ["data/early"]).flatMap(walk).sort())
  for (const c of readJson<EarlyFile>(f).coins) if (!c.skip && (!early.has(c.mint) || c.checkedAt > early.get(c.mint)!.checkedAt)) early.set(c.mint, c);
const ledger = new Map<string, LedgerFile["coins"][number]>();
for (const f of walk(a.ledgers!).sort()) for (const c of readJson<LedgerFile>(f).coins) { const o = ledger.get(c.mint); if (!o || c.checkedAt > o.checkedAt) ledger.set(c.mint, c); }
const uri = new Map<string, string>();
const depTimes = new Map<string, number[]>(); // every recorded coin's create time per deployer: "first coin in our data" vs repeat
// The full runs only (finished, ≥ 30 min of discovery; as `refresh`): the same set wherever the data branch is fetched, so a local test run doesn't
// change "earlier coins" (2026-12-02: two 10-minute local tests made 7 first coins look like repeats here but not in the cloud agent's copy).
for (const f of pickFullRuns(a.runs!).runs.map((r) => r.file)) {
  let rf: RunFile; try { rf = readJson<RunFile>(f); } catch { continue; }
  if (rf?.version !== 1 || !Array.isArray(rf.coins)) continue;
  for (const c of rf.coins) { if (c.uri !== undefined && !uri.has(c.mint)) uri.set(c.mint, c.uri); const d = c.deployer ?? c.creator; depTimes.set(d, [...(depTimes.get(d) ?? []), c.t0]); }
}

const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}% (${k} of ${n}; 90% CI ${wilson(k, n).map((v) => (100 * v).toFixed(0)).join("–")}%)` : "–");

const ops = operatorWallets([...early.values()]);
interface Row { t0: number; deployer: string; dev: number; prior: number; wTxs?: number; wMore?: boolean; wAgeDays?: number; cov: number; noLinked: boolean; eligible: boolean; path: [number, number][]; slots: [number, number][]; sellT: number; sellSlot: number; atSell: number;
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
  const x: Row = { t0: c.t0, deployer: c.deployer, dev: c.devSol0, prior: new Set((depTimes.get(c.deployer) ?? []).filter((t) => t < c.t0)).size,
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
  line("later half, wallets not seen in the earlier half", rows.filter((x) => x.t0 >= mid && !seen.has(x.deployer))); }
for (const d of [...new Set(rows.map((x) => istDay(x.t0)))].sort()) line(`${d} (IST)`, rows.filter((x) => istDay(x.t0) === d));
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
// One-off launchers (a single launch of the spec by this wallet in our data) vs wallets that repeat it: ours would be a one-off.
const nPer = new Map<string, number>(); for (const x of rows) nPer.set(x.deployer, (nPer.get(x.deployer) ?? 0) + 1);
line("wallet with one launch of the spec here (one-off)", rows.filter((x) => nPer.get(x.deployer) === 1)); line("wallet with 2+ launches of the spec", rows.filter((x) => nPer.get(x.deployer)! > 1));
const noHist = rows.length - hist.length;
log(); log(`Deployer wallet rows (facts): ${hist.length} coins with the deployer wallet's history fetched${noHist ? `, ${noHist} without (\`npm run early-buyers -- --deployer-history\`)` : ""}.`);
// Launches aren't independent: one wallet can launch the spec 20+ times. Each wallet counted once, and a 90% interval that resamples wallets.
{ const dep = new Map<string, Row[]>(); for (const x of rows) dep.set(x.deployer, [...(dep.get(x.deployer) ?? []), x]);
  const groups = [...dep.values()], mean = (v: number[]) => v.reduce((s, y) => s + y, 0) / v.length;
  const R = groups.filter((g) => g.some((x) => x.noLinked)).map((g) => mean(g.filter((x) => x.noLinked).map((x) => +x.reach)));
  const F = groups.filter((g) => g.some((x) => x.followed)).map((g) => mean(g.filter((x) => x.followed).map((x) => +x.win)));
  let seed = 1; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; const ests: number[] = [];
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

if (!a["no-report"]) {
  console.error(`→ ${writeReport("plan", out)}`);
}
