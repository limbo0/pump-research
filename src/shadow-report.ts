// `npm run shadow-report -- [shadow files/dirs] [--early data/early] [--no-report]` → reports/shadow/<IST ts>.md
// What shadow mode saw (facts about our own view of the chain: when each update arrived here) and, joined with the early-buyers facts for the same
// coins, whether the live trigger agreed with the fact-based one and what a sell landing a little after it would have sold into.
// The send-to-land times (0.4 / 1 / 2 s) are assumptions: this repo never sends a transaction.
import { parseArgs } from "node:util";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "./runs";
import { wilson } from "./launches";
import { type EarlyCoin, type EarlyFile, operatorWallets } from "./early-core";
import { netAt, unlinkedPath } from "./spec";
import { istTime } from "./time";
import { writeReport } from "./reports";
import type { ShadowFile } from "./shadow";

const { values: a, positionals } = parseArgs({ allowPositionals: true, options: {
  early: { type: "string", default: "data/early" }, "no-report": { type: "boolean", default: false } } });
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];

// A pushed and fetched session exists as .json (local) and .json.gz (from the data branch): one per start time, the finished copy first.
const files = [...new Map((positionals.length ? positionals : ["data/shadow"]).flatMap(walk).sort().map((f) => ({ f, s: readJson<ShadowFile>(f) }))
  .filter(({ s }) => s?.kind === "shadow").sort((x, y) => Number(!!x.s.endedAt) - Number(!!y.s.endedAt)).map((x) => [x.s.startedAt, x] as const)).values()]
  .sort((x, y) => x.s.startedAt - y.s.startedAt);
const early = new Map<string, EarlyCoin>();
for (const f of walk(a.early!).sort()) for (const c of readJson<EarlyFile>(f).coins) if (!c.skip && (!early.has(c.mint) || c.checkedAt > early.get(c.mint)!.checkedAt)) early.set(c.mint, c);
const ops = operatorWallets([...early.values()]);

const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}% (${k} of ${n}; 90% CI ${wilson(k, n).map((v) => (100 * v).toFixed(0)).join("–")}%)` : "–");
const q = (v: number[], p: number) => { if (!v.length) return NaN; const s = [...v].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const ms = (v: number[]) => (v.length ? `${q(v, 0.5).toFixed(0)} / ${q(v, 0.9).toFixed(0)} / ${Math.max(...v).toFixed(0)} ms (${v.length})` : "–");

log(`# Shadow mode: our trigger on live launches — ${istTime()}`);
log();
log("What we saw live, read-only (no transaction sent): when each update of a spec launch arrived here, and when our trigger would have fired.");
log("Facts about our own view of the chain. Lags are measured from when this machine first saw the slot (the RPC node's view), so the true lag behind");
log("the block producer is a little larger. The sell's own send-to-land time is not measured here (assumed values are labelled).");
log();
log("| session (IST start) | minutes | commitment | rpc hosts | creates | spec | bundles skipped | watched | ws gaps / reconnects |");
log("|---|---|---|---|---|---|---|---|---|");
for (const { s } of files)
  log(`| ${istTime(s.startedAt)} | ${s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60) : "running"} | ${s.commitment} | ${s.rpcHost} | ${s.counts.creates} | ${s.counts.spec} | ${s.counts.bundles} | ${s.counts.watched} | ${s.wsGaps.length} / ${s.wsReconnects} |`);

type C = ShadowFile["coins"][number] & { session: ShadowFile };
const coins: C[] = files.flatMap(({ s }) => s.coins.filter((c) => !c.bundle).map((c) => ({ ...c, session: s })));
const lagOf = (c: C, slot: number, at: number) => (c.slotMs[slot] !== undefined ? at - c.slotMs[slot] : undefined);
const tAfter = (c: C, slot: number) => (c.slotMs[slot] !== undefined && c.slotMs[c.createSlot] !== undefined ? (c.slotMs[slot] - c.slotMs[c.createSlot]) / 1000 : (slot - c.createSlot) * 0.4);
const def = (v: (number | undefined)[]) => v.filter((x): x is number => x !== undefined);

log(); log(`## How late we see things (${coins.length} spec launches watched)`);
log(); log("| what | median / 90th pct / max, after its slot was first seen here |"); log("|---|---|");
log(`| the create | ${ms(def(coins.map((c) => lagOf(c, c.createSlot, c.createMs))))} |`);
log(`| each curve update | ${ms(def(coins.flatMap((c) => c.account.map(([at, slot]) => lagOf(c, slot, at)))))} |`);
log(`| each trade's logs | ${ms(def(coins.flatMap((c) => c.trades.map((t) => lagOf(c, t.slot, t.ms)))))} |`);
const fired = coins.filter((c) => c.fire);
log(`| the trigger's update | ${ms(def(fired.map((c) => lagOf(c, c.fire!.slot, c.fire!.ms))))} |`);
const firstUpd = def(coins.map((c) => (c.account.length ? c.account[0][1] - c.createSlot : undefined)));
log(); log(`- First curve update after the create: slot +${q(firstUpd, 0.5)} (median), so the buying often lands within a slot or two: a per-coin log subscription opened after`);
log("  seeing the create misses those trades; the trigger reads the curve account (all trades so far) instead.");
log(`- The live trigger (others' net buying ≥ +${files[0]?.s.pts ?? 3} pts within ${files[0]?.s.sec ?? 5} s, curve account; linked buyers can't be told apart live): fired on ${pc(fired.length, coins.length)}.`);
if (fired.length) log(`- When it fired: +${q(fired.map((c) => tAfter(c, c.fire!.slot)), 0.5).toFixed(1)} s after the create (median; slot +${q(fired.map((c) => c.fire!.slot - c.createSlot), 0.5)}), at +${q(fired.map((c) => c.fire!.pts), 0.5).toFixed(1)} pts.`);
const deps = new Map<string, number>(); for (const c of coins) deps.set(c.deployer, (deps.get(c.deployer) ?? 0) + 1);
const many = [...deps.values()].filter((n) => n >= 3);
log(`- ${deps.size} deployer wallets launched them; ${many.length} launched 3 or more (${many.reduce((x, y) => x + y, 0)} coins): repeat launchers, unlike a one-off launch of ours.`);
const noFire = coins.filter((c) => !c.fire), noFireDeps = new Map<string, number>(); for (const c of noFire) noFireDeps.set(c.deployer, (noFireDeps.get(c.deployer) ?? 0) + 1);
if (noFire.length) log(`- Didn't fire: ${noFire.length}, from ${noFireDeps.size} deployer wallet(s) (most from one: ${Math.max(...noFireDeps.values())}).`);

// The live curve itself after the trigger: others' net buying (tokens sold − the dev's buy + the real dev's own sells, which ours replaces), at the
// trigger's arrival + an assumed send-to-land time. Facts about the curve; linked buyers are included (the facts join below leaves them out).
const devSells = (c: C) => c.trades.filter((t) => c.wallets.includes(t.user) && !t.buy);
const curveAt = (c: C, at: number) => {
  let v: number | undefined;
  for (const [m, slot, sold] of c.account) { if (m > at) break; v = 100 * (sold - c.devTokens0 + devSells(c).filter((t) => t.slot <= slot).reduce((x, t) => x + t.tok, 0)) / c.r0; }
  return v;
};
if (fired.length) {
  log(); log("Others' net buying on the live curve after the trigger (the session's own curve updates; the real dev's sells added back, since ours replaces it;");
  log("linked buyers included). The send-to-land times are assumptions."); log();
  log("| assumed send-to-land | coins | still ≥ +2 pts | below +0.5 pts | median (pts) | lowest (pts) |"); log("|---|---|---|---|---|---|");
  for (const d of [0.4, 1, 2]) {
    const g = def(fired.map((c) => curveAt(c, c.fire!.ms + d * 1000)));
    log(`| ${d} s | ${g.length} | ${pc(g.filter((n) => n >= 2).length, g.length)} | ${pc(g.filter((n) => n < 0.5).length, g.length)} | ${g.length ? q(g, 0.5).toFixed(1) : "–"} | ${g.length ? Math.min(...g).toFixed(1) : "–"} |`);
  }
  const firstSell = def(coins.map((c) => { const s = devSells(c)[0]; return s ? (s.ms - c.createMs) / 1000 : undefined; }));
  if (firstSell.length) log(`\nThe real devs' first sell arrived here +${q(firstSell, 0.5).toFixed(1)} s after the create (median; 10th–90th pct ${q(firstSell, 0.1).toFixed(1)}–${q(firstSell, 0.9).toFixed(1)} s; ${firstSell.length} of ${coins.length} sold within the ${files[0]?.s.watchSec ?? 15} s watched; trade logs miss the first slot or two).`);
}

// Joined with the facts: the early-buyers trades of the same coins, with linked buyers labelled.
const joined = coins.map((c) => ({ c, e: early.get(c.mint) })).filter((x): x is { c: C; e: EarlyCoin } => !!x.e && x.e.coveredSec >= x.c.session.sec);
log(); log(`## Live trigger vs the facts (${joined.length} of ${coins.length} watched launches have early-buyers facts covering the window)`);
if (!joined.length) log("No facts yet: `npm run early-buyers -- <session file>` (or the `early-buyers` workflow with the session file as its argument) fetches them, then `npm run fetch-data`.");
else {
  const rows = joined.map(({ c, e }) => {
    const PTS = c.session.pts / 100, SEC = c.session.sec, { linked, path } = unlinkedPath(e, ops);
    return { c, linked: linked.size, path, factFire: path.find(([t, n]) => t <= SEC && n >= PTS)?.[0], live: c.fire ? tAfter(c, c.fire.slot) : undefined };
  });
  const both = rows.filter((r) => r.live !== undefined && r.factFire !== undefined), liveOnly = rows.filter((r) => r.live !== undefined && r.factFire === undefined);
  const factOnly = rows.filter((r) => r.live === undefined && r.factFire !== undefined), neither = rows.filter((r) => r.live === undefined && r.factFire === undefined);
  log(); log("| | facts: fired | facts: didn't |"); log("|---|---|---|");
  log(`| live: fired | ${both.length} | ${liveOnly.length} (linked buyers counted live: ${liveOnly.filter((r) => r.linked).length}) |`);
  log(`| live: didn't | ${factOnly.length} | ${neither.length} |`);
  log(); log("What a sell sent when the live trigger fired would sell into: the facts' unlinked net buying (block times, whole seconds) at the live trigger's time + an assumed send-to-land time.");
  log(); log("| assumed send-to-land | coins | still ≥ +2 pts | below +0.5 pts | median net (pts) |"); log("|---|---|---|---|---|");
  for (const d of [0.4, 1, 2]) {
    const g = rows.filter((r) => r.live !== undefined && joinedCovers(r, d)).map((r) => 100 * netAt(r.path, Math.floor(r.live! + d)));
    log(`| ${d} s | ${g.length} | ${pc(g.filter((n) => n >= 2).length, g.length)} | ${pc(g.filter((n) => n < 0.5).length, g.length)} | ${g.length ? q(g, 0.5).toFixed(1) : "–"} |`);
  }
  if (rows.length < 20) log(`\nUnder 20 coins: noise, shown for the record.`);
}
function joinedCovers(r: { c: C; live?: number }, d: number) { const e = early.get(r.c.mint)!; return e.coveredSec >= Math.floor(r.live! + d); }

if (!a["no-report"]) console.error(`→ ${writeReport("shadow", out)}`);
