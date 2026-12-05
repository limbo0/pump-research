// Backtest every registered strategy on recorded coins. Offline: reads data files only.
//   npm run backtest -- [files or dirs...] [--dev-buy 1|real] [--min-dev-sol 0] [--max-dev-sol X] [--max-lag 30] [--top 25] [--fill-delay 0] [--amount any|round|other] [--no-report]
// --amount round|other: only coins whose real dev buy was a round amount (x.00 SOL, ≥ 1) / any other amount (launch-rules.ts: round held out of sample).
// --fill-delay N: every sell is filled at the price of the poll N later (execution time; default 0 = at the poll that decided it).
// --dev-buy real: "like for like": our dev buys exactly what each coin's real dev bought in the create tx (same tokens, same SOL + fees), so the replaced
// bag equals the real one and other traders' recorded trading stays consistent with the bag they saw. Results are per 1 SOL spent. Coins without a dev buy are skipped.
// Default input: ./data (fetch with `npm run fetch-data`). Writes reports/backtest/<IST timestamp>.md.
import { parseArgs } from "node:util";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { Curve } from "./curve";
import { creatorFeeLowerBound, pollTicks, replay } from "./engine";
import { allStrategies, FAMILIES } from "./strategies";
import type { CoinRecord, RunFile, Sample } from "./types";
import { type Features, computeFeatures, toolOf } from "./features";
import { istDay, istTime } from "./time";
import { writeReport } from "./reports";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  "dev-buy": { type: "string", default: "1" }, "min-dev-sol": { type: "string", default: "0" }, "max-dev-sol": { type: "string" }, "max-lag": { type: "string", default: "30" },
  top: { type: "string", default: "25" }, "tick-until": { type: "string", default: "1800" }, "launch-cost": { type: "string", default: "0" }, tool: { type: "string" }, "fill-delay": { type: "string", default: "0" }, amount: { type: "string", default: "any" }, "no-report": { type: "boolean", default: false }, seed: { type: "string", default: "1" },
} });
const REAL = a["dev-buy"] === "real", DEV_BUY = REAL ? 1 : Number(a["dev-buy"]), MIN_DEV = Number(a["min-dev-sol"]), MAX_DEV = a["max-dev-sol"] ? Number(a["max-dev-sol"]) : Infinity, MAX_LAG = Number(a["max-lag"]), TOP = Number(a.top), FILL_DELAY = Number(a["fill-delay"]), AMOUNT = a.amount!;
const LAUNCH_COST = Number(a["launch-cost"]); // SOL per launch outside the Pump trades (create rent, tx fees, priority fees, tips): real devs 2–5 SOL median 0.02, p75 0.08
const TICK_UNTIL = Number(a["tick-until"]); // poll ticks (fast-lane runs) inserted up to this many seconds after create
if (!["any", "round", "other"].includes(AMOUNT)) { console.error("--amount must be any, round or other"); process.exit(1); }

function walk(p: string): string[] {
  if (!existsSync(p)) return [];
  if (statSync(p).isDirectory()) return readdirSync(p).flatMap((f) => walk(join(p, f)));
  return /\.json(\.gz)?$/.test(p) ? [p] : [];
}
const files = (positionals.length ? positionals : ["data"]).flatMap(walk).sort();
if (!files.length) { console.error("no data files (run `npm run fetch-data`, or pass files)"); process.exit(1); }

interface Item { coin: CoinRecord; curve: Curve; bag0: number; run: string; cost: number; ticks: Sample[] } // cost: SOL our dev spends (fees incl.); ticks: the polls (engine `pollTicks`)
const items: Item[] = [];
// Coin type, with the collector's precedence. Files without type fields hold only plain coins.
const SOL_QUOTES = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
const coinType = (c: CoinRecord) => c.mayhem ? "mayhem" : c.quoteMint && !SOL_QUOTES.has(c.quoteMint) ? "other quote"
  : c.holderReward ? "holder reward" : "plain SOL";
const allTypes: CoinRecord[] = []; // every type, after the dedupe and the seen-late and window filters
let bagFrac = 0.0431; // our bag as a share of curve progress (set from the run params)
let skipped = { dup: 0, lag: 0, short: 0, otherType: 0, devSol: 0 };
const runs: string[] = [];
let fastRuns = 0, lanes = ""; // runs with the fast lane (2 s polls for young coins, from 2026-12-02; 1 s + a 5 s plain SOL lane from that evening)
// Load every copy of every coin first: overlapping runs (local + GitHub Actions, or the same run as .json and .json.gz) record the same mint twice.
interface Copy extends Omit<Item, "cost" | "ticks"> { fullWindow: boolean; info: RunFile["run"] }
const copies = new Map<string, Copy[]>();
for (const f of files) {
  const raw = readFileSync(f);
  const rf: RunFile = JSON.parse((f.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"));
  if (rf.version !== 1 || !Array.isArray(rf.coins) || !rf.run) { console.error(`skip ${f}: not a v1 run file`); continue; }
  const curve = new Curve(rf.params);
  if (rf.run.fastSec) { fastRuns++; lanes = `~${rf.run.fastSec} s while a coin is < ${rf.run.fastMin} min old${rf.run.plainSec ? `, ~${rf.run.plainSec} s for plain SOL coins < ${rf.run.plainMin} min old` : ""}`; }
  const bag0 = Number(curve.firstBuyTokens(BigInt(Math.round(DEV_BUY * 1e9))));
  bagFrac = bag0 / Number(rf.params.initialRealTokenReserves);
  const end = rf.run.endedAt ?? Math.max(...rf.coins.map((c) => c.t0 + (c.samples.at(-1)?.[0] ?? 0)));
  runs.push(`${f} (${istTime(rf.run.startedAt)}, ${rf.run.counts.creates} creates, ${rf.run.counts.tracked} tracked, ${rf.run.wsReconnects} ws reconnects)`);
  for (const coin of rf.coins) {
    coin.r0 ??= Number(rf.params.initialRealTokenReserves); // older files: plain coins at Global reserves
    const fullWindow = coin.completeAt !== null || end - coin.t0 >= rf.run.followMin * 60 * 0.9;
    copies.set(coin.mint, [...(copies.get(coin.mint) ?? []), { coin, curve, bag0, run: f, fullWindow, info: rf.run }]);
  }
}
// Keep one copy per mint: followed for its full window first, then seen soonest after create, then the most samples.
for (const cs of copies.values()) {
  skipped.dup += cs.length - 1;
  const best = cs.reduce((a, b) => (+b.fullWindow - +a.fullWindow || a.coin.seenAt - b.coin.seenAt || b.coin.samples.length - a.coin.samples.length) > 0 ? b : a);
  const { coin, curve, bag0, run, fullWindow, info } = best;
  if (coin.seenAt - coin.t0 > MAX_LAG) { skipped.lag++; continue; }
  if (!fullWindow) { skipped.short++; continue; }
  allTypes.push(coin);
  if (coinType(coin) !== "plain SOL") { skipped.otherType++; continue; } // curve math + strategies: plain SOL coins only
  const round = Math.abs(coin.devSol0 - Math.round(coin.devSol0)) < 0.005 && coin.devSol0 >= 0.995;
  if ((AMOUNT === "round" && !round) || (AMOUNT === "other" && round)) { skipped.devSol++; continue; }
  if (a.tool && toolOf(coin.uri) !== a.tool) { skipped.devSol++; continue; } // --tool "Axiom (j7m.io)": only coins launched with that tool
  if (coin.devSol0 < MIN_DEV || coin.devSol0 > MAX_DEV || (REAL && !(coin.devSol0 > 0 && coin.devTokens0 > 0))) { skipped.devSol++; continue; }
  const ticks = pollTicks(coin, info, true, TICK_UNTIL);
  items.push(REAL ? { coin, curve, bag0: coin.devTokens0, run, cost: curve.firstBuyCost(coin.devSol0) + LAUNCH_COST, ticks } : { coin, curve, bag0, run, cost: DEV_BUY + LAUNCH_COST, ticks });
}
items.sort((x, y) => x.coin.t0 - y.coin.t0);
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const f3 = (x: number) => x.toFixed(3);
const q = (xs: number[], f: number) => { const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };

log(`# Dev sell-strategy backtest — ${istTime()}`);
log();
log("**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,");
log("prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually");
log("won and lost, from their own transactions: `npm run deployers` (on-chain facts).");
log();
log(REAL
  ? `Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤${MAX_LAG}s after create, followed for the full window, real dev buy ${MIN_DEV}–${MAX_DEV === Infinity ? "any" : MAX_DEV} SOL${AMOUNT === "round" ? ", round amounts only (x.00 SOL)" : AMOUNT === "other" ? ", round amounts (x.00 SOL) left out" : ""}.`
  : `Dev buy **${DEV_BUY} SOL** at launch. Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤${MAX_LAG}s after create, followed for the full window, creator's own buy ≥ ${MIN_DEV} SOL${MAX_DEV === Infinity ? "" : ` and ≤ ${MAX_DEV} SOL`}.`);
if (LAUNCH_COST) log(`**Launch cost ${LAUNCH_COST} SOL** per coin on top of the dev buy and Pump fees (create rent, tx and priority fees, tips; real 2–5 SOL devs: median 0.02, 75th pct 0.08): results are net of it.`);
if (FILL_DELAY) log(`**Fill delay ${FILL_DELAY} poll(s):** every sell is filled at the price ${FILL_DELAY} poll(s) after the poll that decided it (a poll is ~15 s; faster in the ${fastRuns} of ${runs.length} fast-lane run(s): ${lanes || "none"}).`);
log(`**${items.length} coins** (skipped: ${skipped.dup} duplicate copies, ${skipped.lag} seen late, ${skipped.short} not followed long enough, ${skipped.otherType} other coin types, ${skipped.devSol} below dev-buy filter).`);
log();
log("Runs:"); for (const r of runs) log(`- ${r}`);

// ---- every coin type (learning from all deployers; strategies below use plain SOL coins only) ----
{
  const med = (v: number[]) => { if (!v.length) return NaN; const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const byType = new Map<string, CoinRecord[]>();
  for (const c of allTypes) byType.set(coinType(c), [...(byType.get(coinType(c)) ?? []), c]);
  log(); log("## Every coin type");
  log("Peak = highest recorded curve progress (each coin's own starting reserves). Dev = the wallet that bought in the create tx (creator, or the deployer for holder-reward coins). Dev sold = its balance fell within 30 s.");
  log(); log("| type | coins | dev bought | peak ≥10% | peak ≥50% | completed | min to complete (median) | dev sold ≤30 s |"); log("|---|---|---|---|---|---|---|---|");
  for (const [type, cs] of [...byType].sort((a, b) => b[1].length - a[1].length)) {
    const bought = cs.filter((c) => c.devTokens0 > 0), comp = cs.filter((c) => c.completeAt !== null);
    const soldFast = bought.filter((c) => c.samples.some((s) => s[0] <= 30 && s[2] < c.devTokens0 * 0.99)).length;
    log(`| ${type} | ${cs.length} | ${pc(bought.length / cs.length)} | ${pc(cs.filter((c) => c.peak >= 0.1).length / cs.length)} | ${pc(cs.filter((c) => c.peak >= 0.5).length / cs.length)} | ${pc(comp.length / cs.length)} | ${comp.length ? (med(comp.map((c) => c.completeAt!)) / 60).toFixed(1) : "—"} | ${bought.length ? pc(soldFast / bought.length) : "—"} |`);
  }
}
// ---- by deployment feature (computed in code: src/features.ts; every coin type) ----
{
  const feats = computeFeatures(allTypes);
  // "Others bought ≥ our bag": other traders' net buying ever exceeded the curve share a DEV_BUY bag takes (≈4.3 pts for 1 SOL).
  // Below that, no sell plan can profit, so it's the share of launches where a win was possible at all.
  const bagOf = (c: CoinRecord) => REAL ? c.devTokens0 / c.r0! : bagFrac; // like for like: each coin's own dev bag
  const othersBeatBag = (c: CoinRecord) => c.completeAt !== null || c.samples.some((s) => s[1] < 1 && s[1] - s[2] / c.r0! > bagOf(c));
  log(); log("## By deployment feature (all coin types)");
  log(`What the deployer chose vs. what happened, from rules in \`src/features.ts\` (no API). "Others ≥ bag" = other traders' net buying ever exceeded ${REAL ? "the coin's own dev bag (without a dev buy: any net buying)" : `our ${DEV_BUY} SOL bag (${pc(bagFrac)} progress)`}: below that no sell plan can win. Rows under 20 coins are noise.`);
  const table = (title: string, key: (f: Features, c: CoinRecord) => string) => {
    const groups = new Map<string, CoinRecord[]>();
    for (const c of allTypes) { const k = key(feats.get(c.mint)!, c); groups.set(k, [...(groups.get(k) ?? []), c]); }
    log(); log(`| ${title} | coins | others ≥ bag | peak ≥50% | completed |`); log("|---|---|---|---|---|");
    for (const [k, cs] of [...groups].sort((p, q) => q[1].length - p[1].length))
      log(`| ${k} | ${cs.length} | ${pc(cs.filter(othersBeatBag).length / cs.length)} | ${pc(cs.filter((c) => c.peak >= 0.5).length / cs.length)} | ${pc(cs.filter((c) => c.completeAt !== null).length / cs.length)} |`);
  };
  table("coin type", (_, c) => coinType(c));
  table("dev buy", (f) => f.devBuy);
  table("ticker used in the previous 60 min (known at launch)", (f) => f.tickerBefore);
  table("deployer's coins in the previous 60 min (known at launch)", (f) => f.deployerBefore);
  table("ticker reuse ±60 min (hindsight: counts later copycats)", (f) => f.tickerReuse);
  table("trend role (hindsight: counts later copycats)", (f) => f.trendRole);
  table("known memecoin ticker", (f) => f.knownTicker ? "reuses a known ticker" : "other ticker");
  table("deployer's coins in data (hindsight: counts later coins)", (f) => f.deployerCoins);
  table("deployer rank (hindsight: counts later coins)", (f) => f.deployerRank);
  table("spam / test name", (f) => f.spam ? "looks spam/test" : "normal name");
  table("ticker from name", (f) => f.tickerMatch ? "ticker matches name" : "ticker unrelated");
  table("theme (keywords)", (f) => f.theme);
  table("script", (f) => f.script);
  table("hour (IST)", (f) => f.hourIst);
  table("metadata URI", (f) => f.hasUri);
  table("launch tool (metadata host)", (f) => f.tool);
}
if (!items.length) process.exit(0);
const ex = items[0];
log();
if (REAL) log(`Bag: each coin's real dev buy; median ${f3(q(items.map((i) => i.cost), 0.5))} SOL (fees incl.) = ${pc(q(items.map((i) => i.bag0 / i.curve.r0), 0.5), 2)} curve progress.`);
else log(`Bag: ${(ex.bag0 / 1e6).toLocaleString("en-US")} tokens = ${pc(ex.bag0 / Number(ex.curve.supply), 2)} of supply = ${pc(ex.bag0 / ex.curve.r0, 2)} curve progress.`);
log("Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.");

// ---- population ----
log(); log("## How far coins get");
log("`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.");
log(); log("| progress ≥ | observed | market |"); log("|---|---|---|");
const peakMarket = (c: CoinRecord, R0: number) => Math.max(0, ...c.samples.filter((s) => s[1] < 1).map((s) => s[1] - s[2] / R0), c.completeAt !== null ? 1 : 0);
for (const p of [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1])
  log(`| ${pc(p, 0)} | ${pc(items.filter((i) => i.coin.peak >= p - 1e-9).length / items.length)} | ${pc(items.filter((i) => peakMarket(i.coin, i.curve.r0) >= p - 1e-9).length / items.length)} |`);
const comp = items.filter((i) => i.coin.completeAt !== null);
log();
log(`Completed (migrated): **${comp.length} / ${items.length} = ${pc(comp.length / items.length)}**${comp.length ? `; minutes to complete: median ${q(comp.map((i) => i.coin.completeAt! / 60), 0.5).toFixed(1)}, range ${Math.min(...comp.map((i) => i.coin.completeAt! / 60)).toFixed(1)}–${Math.max(...comp.map((i) => i.coin.completeAt! / 60)).toFixed(1)}` : ""}.`);
log(`Time of peak (min): median ${q(items.map((i) => i.coin.peakAt / 60), 0.5).toFixed(1)}, 90th percentile ${q(items.map((i) => i.coin.peakAt / 60), 0.9).toFixed(1)}.`);

// ---- what real devs did ----
const withBuy = items.filter((i) => i.coin.devTokens0 > 0);
const firstSell = (c: CoinRecord) => c.samples.find((s) => s[2] < c.devTokens0 * 0.99);
const sold = withBuy.map((i) => ({ i, s: firstSell(i.coin) }));
log(); log("## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)");
log(`Of ${withBuy.length} creators who bought in the create tx: sold/moved within 30 s **${pc(sold.filter((x) => x.s && x.s[0] <= 30).length / withBuy.length)}**, within 5 min ${pc(sold.filter((x) => x.s && x.s[0] <= 300).length / withBuy.length)}, ever ${pc(sold.filter((x) => x.s).length / withBuy.length)}.`);
const later = sold.filter((x) => x.s && x.s[1] >= 0.1);
if (later.length) {
  const climbed = later.filter((x) => x.i.coin.samples.some((s) => s[0] > x.s![0] && s[1] >= x.s![1] + 0.1)).length;
  log(`Devs whose first sell came at ≥10% progress: ${later.length}; the curve climbed ≥10 more points afterwards in ${climbed} (${pc(climbed / later.length)}).`);
}
const held = sold.filter((x) => !x.s), heldComp = held.filter((x) => x.i.coin.completeAt !== null).length, soldComp = sold.filter((x) => x.s && x.i.coin.completeAt !== null).length;
log(`Completion rate when the dev never sold: ${pc(heldComp / Math.max(1, held.length))} (${heldComp}/${held.length}); when the dev sold: ${pc(soldComp / Math.max(1, sold.length - held.length))} (${soldComp}/${sold.length - held.length}). (Correlation, not cause: devs also sell because a coin is dying.)`);
log(`Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean ${f3(items.reduce((s, i) => s + creatorFeeLowerBound(i.coin, i.curve), 0) / items.length)} SOL/coin.`);
// How much other wallets bought before the first poll (~10–15 s). Very fast buying after a big dev buy can be the deployer's own extra wallets
// (a bundle) or bots reacting to the dev buy: these samples can't tell which (needs trade-level data). A sell plan only "wins" against them if they
// are independent buyers, so a group with heavy early buying is the least certain part of any simulated win rate.
{
  const firstMarket = (c: CoinRecord) => { const s = c.samples.find((x) => x[0] > 0); return s ? { t: s[0], m: Math.max(0, s[1] - s[2] / c.r0!) } : null; };
  log(); log("Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.");
  log(); log("| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |"); log("|---|---|---|---|---|---|");
  for (const [lab, lo, hi] of [["no dev buy", -1, 0], ["< 0.5 SOL", 0, 0.5], ["0.5–2 SOL", 0.5, 2], ["2–5 SOL", 2, 5], ["> 5 SOL", 5, Infinity]] as const) {
    const g = items.filter((i) => lo < 0 ? i.coin.devTokens0 <= 0 : i.coin.devTokens0 > 0 && i.coin.devSol0 > lo && i.coin.devSol0 <= hi).map((i) => firstMarket(i.coin)).filter((x) => x !== null);
    if (!g.length) continue;
    const ms = g.map((x) => x.m);
    log(`| ${lab} | ${g.length} | ${q(g.map((x) => x.t), 0.5)} | ${pc(q(ms, 0.5))} | ${pc(ms.filter((m) => m >= 0.1).length / g.length)} | ${pc(ms.filter((m) => m >= 0.3).length / g.length)} |`);
  }
}

// ---- strategies ----
const strats = allStrategies();
type Row = { id: string; family: string; vals: number[]; sells: number };
const evalOn = (subset: Item[]) => strats.map((st): Row => {
  let sells = 0;
  const vals = subset.map((it) => { const r = replay(it.coin, st, it.curve, it.bag0, it.cost, FILL_DELAY, it.ticks); sells += r.sells; return REAL ? r.sol / it.cost : r.sol - LAUNCH_COST; });
  return { id: st.id, family: st.family, vals, sells: sells / Math.max(1, subset.length) };
});
const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
// Seeded bootstrap: each strategy gets its own random stream from --seed + its id, so results repeat exactly (npm run check relies on it)
// and adding a strategy doesn't change the others' intervals.
const rngFor = (key: string) => {
  let h = 2166136261; for (const ch of `${a.seed}:${key}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); // FNV-1a
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
};
const boot = (v: number[], key: string, n = 2000) => { const rnd = rngFor(key), m: number[] = []; for (let b = 0; b < n; b++) { let s = 0; for (let i = 0; i < v.length; i++) s += v[(rnd() * v.length) | 0]; m.push(s / v.length); } m.sort((x, y) => x - y); return [m[Math.floor(n * 0.05)], m[Math.floor(n * 0.95)]]; };
const rowLine = (r: Row, ci = false) => {
  const [lo, hi] = ci ? boot(r.vals, r.id) : [NaN, NaN];
  return `| ${r.id} | ${f3(mean(r.vals))}${ci ? ` (${f3(lo)}–${f3(hi)})` : ""} | ${f3(q(r.vals, 0.5))} | ${pc(r.vals.filter((x) => x > DEV_BUY).length / r.vals.length, 0)} | ${f3(q(r.vals, 0.9))} | ${r.sells.toFixed(1)} |`;
};
const head = "| strategy | mean SOL back | median | P(profit) | 90th pct | sells |\n|---|---|---|---|---|---|";

const rows = evalOn(items).sort((x, y) => mean(y.vals) - mean(x.vals));
log(); log(`## All coins — top ${TOP} of ${strats.length} strategies by mean SOL back (per ${DEV_BUY} SOL)`);
log("Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > " + DEV_BUY + ".");
log(); log(head); rows.slice(0, TOP).forEach((r, i) => log(rowLine(r, i < 10)));
log(); log("### Best of each family"); log(); log(head);
for (const f of FAMILIES) { const r = rows.find((x) => x.family === f.name); if (r) log(rowLine(r)); }
// The owner's goal is the win rate, not the mean: rank by P(profit) too (ties: higher mean first). Wilson 90% interval: a share of n coins.
const pWin = (v: number[]) => v.filter((x) => x > DEV_BUY).length / Math.max(1, v.length);
const wilson = (p: number, n: number) => { const z = 1.645, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return `${pc(m - h, 0)}–${pc(m + h, 0)}`; };
const byWin = (rs: Row[]) => [...rs].sort((x, y) => pWin(y.vals) - pWin(x.vals) || mean(y.vals) - mean(x.vals));
log(); log("### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)"); log();
// Execution check: the same plans with every sell filled one poll (~15 s) later (pessimistic; a real sell takes ~1–2 s). The truth lies between the two.
const byId = new Map(strats.map((st) => [st.id, st]));
const pollGap = fastRuns === 0 ? "~15 s" : fastRuns === runs.length ? `${lanes}, ~15 s after that` : `in the ${fastRuns} fast-lane run(s) ${lanes}, ~15 s otherwise`;
const late = (id: string) => pWin(items.map((it) => { const r = replay(it.coin, byId.get(id)!, it.curve, it.bag0, it.cost, FILL_DELAY + 1, it.ticks); return REAL ? r.sol / it.cost : r.sol - LAUNCH_COST; }));
log(`"Filled 1 poll later": every sell filled at the next poll's price (a poll: ${pollGap}${FILL_DELAY ? `; on top of --fill-delay ${FILL_DELAY}` : ""}); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.`); log();
log("| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |"); log("|---|---|---|---|---|---|---|");
for (const r of byWin(rows).slice(0, 10)) log(`| ${r.id} | ${pc(pWin(r.vals))} (${wilson(pWin(r.vals), r.vals.length)}) | ${pc(late(r.id))} | ${f3(mean(r.vals))} | ${f3(q(r.vals, 0.5))} | ${f3(q(r.vals, 0.1))} | ${r.sells.toFixed(1)} |`);
log(); log("### Reference points"); log(); log(head);
for (const id of ["sell-immediately", "hold-to-end", "all-at 20%", "all-at 50%", "all-at 90%", "ladder 30%/50%/70%/90%"]) { const r = rows.find((x) => x.id === id); if (r) log(rowLine(r)); }

// ---- drift check by IST day (2026-12-05): the top plan by P(profit) and the spec's sell (+3 pts) per day of create, and per day split by whether the
// deploying wallet had an earlier coin in our data (any type, any run) or this is its first: a launch of ours is a wallet's first coin. The early-buyer
// facts (npm run plan) cover fewer coins; this covers every coin the collector followed.
{
  const top = byWin(rows)[0], spec = rows.find((r) => r.id === "mkt-all-at +3pt");
  const cols = [top, ...(spec && spec !== top ? [spec] : [])];
  const idx = new Map(items.map((it, i) => [it, i]));
  const firstAt = new Map<string, number>();
  // Every loaded copy, before the lag and window filters (2026-12-05 review: a filtered-out earlier coin made the wallet's next one look like its first).
  for (const cs of copies.values()) for (const { coin: c } of cs) { const w = c.deployer ?? c.creator; firstAt.set(w, Math.min(firstAt.get(w) ?? Infinity, c.t0)); }
  const isFirst = (it: Item) => (firstAt.get(it.coin.deployer ?? it.coin.creator) ?? it.coin.t0) >= it.coin.t0;
  const cell = (r: Row, g: Item[]) => { if (!g.length) return "–"; const v = g.map((it) => r.vals[idx.get(it)!]), p = pWin(v); return `${pc(p)} (${v.filter((x) => x > DEV_BUY).length} of ${v.length}; ${wilson(p, v.length)})`; };
  const days = [...new Set(items.map((it) => istDay(it.coin.t0)))].sort();
  log(); log("### By IST day of create (drift check, simulation)"); log();
  log(`P(profit) per day, for the top plan by P(profit) (${cols.map((r) => r.id).join(", and the spec's sell: ")}); then the top plan split by whether the deploying`);
  log("wallet had an earlier coin in our data (any type) or this is its first (as a launch of ours would be). Days cover only the hours collected. Groups under 20 are noise.");
  log(); log(`| IST day | coins | ${cols.map((r) => r.id).join(" | ")} | wallet's first coin | wallet with earlier coins |`);
  log(`|---|---|${cols.map(() => "---|").join("")}---|---|`);
  for (const d of days) {
    const g = items.filter((it) => istDay(it.coin.t0) === d);
    log(`| ${d} | ${g.length} | ${cols.map((r) => cell(r, g)).join(" | ")} | ${cell(top, g.filter(isFirst))} | ${cell(top, g.filter((it) => !isFirst(it)))} |`);
  }

  // ---- market gate (2026-12-05 22:30 IST): the facts' gate (npm run plan) rests on one dip day (5 Dec). Here the same idea on every coin the
  // collector followed: before a coin's create, look at the coins of this population created in the hour before (and old enough that their first
  // GATE_W s are over): on what share did others' net buying reach +3 pts within GATE_W s (observable live then)? Gate open = share ≥ the cut,
  // known = ≥ 3 such coins. Cut chosen on the earlier half of coins (by the top plan's P(profit) gap), scored on the later half and without the latest day.
  const GATE_W = 20, R = (it: Item) => it.curve.r0;
  const reach = new Map<Item, boolean>(items.map((it) => [it, it.ticks.some((s) => s[0] - it.coin.t0 <= GATE_W && s[1] < 1 && s[1] - s[2] / R(it) >= 0.03)]));
  const byT = [...items].sort((x, y) => x.coin.t0 - y.coin.t0);
  const share = new Map<Item, number>();
  for (const it of byT) {
    const g = byT.filter((z) => z !== it && z.coin.t0 >= it.coin.t0 - 3600 && z.coin.t0 <= it.coin.t0 - GATE_W);
    if (g.length >= 3) share.set(it, g.filter((z) => reach.get(z)).length / g.length);
  }
  const known = byT.filter((it) => share.has(it)), cuts = [0.5, 0.6, 0.7, 0.8, 0.9];
  const gcell = (g: Item[]) => g.length ? `${cell(top, g)}; reach ${pc(g.filter((it) => reach.get(it)).length / g.length)}` : "–";
  const gap = (g: Item[], c: number) => { const o = g.filter((it) => share.get(it)! >= c), cl = g.filter((it) => share.get(it)! < c); return o.length && cl.length ? pWin(o.map((it) => top.vals[idx.get(it)!])) - pWin(cl.map((it) => top.vals[idx.get(it)!])) : -Infinity; };
  const half = known.slice(0, Math.floor(known.length / 2)), later = known.slice(Math.floor(known.length / 2));
  const cut = [...cuts].sort((x, y) => gap(half, y) - gap(half, x))[0];
  const lastDay = days[days.length - 1];
  log(); log("### Market gate (simulation; the outcome is the top plan's P(profit))"); log();
  log(`Before each coin's create: of this population's coins created in the hour before (≥ 3, their first ${GATE_W} s over), the share where others' net`);
  log(`buying reached +3 pts within ${GATE_W} s (observable live then). Gate open = share ≥ the cut; the cut (of ${cuts.join(", ")}) is chosen on the earlier`);
  log(`half of the ${known.length} coins with a known gate (largest open − closed gap), then scored on the later half and without ${lastDay}. "reach" = the coin's own +3 pts within ${GATE_W} s.`);
  log(); log(`| slice (cut ${cut}) | gate open | gate closed |`); log("|---|---|---|");
  const slice = (name: string, g: Item[]) => log(`| ${name} | ${gcell(g.filter((it) => share.get(it)! >= cut))} | ${gcell(g.filter((it) => share.get(it)! < cut))} |`);
  slice("all coins with a known gate", known); slice("earlier half (cut chosen here)", half); slice("later half", later);
  slice(`without ${lastDay}`, known.filter((it) => istDay(it.coin.t0) !== lastDay)); slice("wallet's first coin", known.filter(isFirst));
  for (const d of days) slice(d, known.filter((it) => istDay(it.coin.t0) === d));
  log(); log("Every cut (all coins with a known gate): open vs closed."); log(); log("| cut | gate open | gate closed |"); log("|---|---|---|");
  for (const c of cuts) log(`| ${c} | ${gcell(known.filter((it) => share.get(it)! >= c))} | ${gcell(known.filter((it) => share.get(it)! < c))} |`);
}

// ---- out-of-sample ----
if (items.length >= 40) {
  const half = Math.floor(items.length / 2), train = items.slice(0, half), test = items.slice(half);
  const tr = evalOn(train).sort((x, y) => mean(y.vals) - mean(x.vals)), te = new Map(evalOn(test).map((r) => [r.id, r]));
  log(); log(`## Out-of-sample check (rank on the first ${train.length} coins, score on the later ${test.length})`);
  log("With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.");
  log(); log("| strategy | train mean | test mean | test P(profit) | test rank |"); log("|---|---|---|---|---|");
  const testRank = [...te.values()].sort((x, y) => mean(y.vals) - mean(x.vals)).map((r) => r.id);
  for (const r of tr.slice(0, 15)) { const t = te.get(r.id)!; log(`| ${r.id} | ${f3(mean(r.vals))} | ${f3(mean(t.vals))} | ${pc(t.vals.filter((x) => x > DEV_BUY).length / t.vals.length, 0)} | ${testRank.indexOf(r.id) + 1} |`); }
  // The same check for the goal metric: rank by P(profit) on the earlier coins, score on the later ones.
  const trW = byWin(tr), teW = byWin([...te.values()]).map((r) => r.id);
  log(); log("By P(profit) (the goal metric): rank on the earlier coins, score on the later ones."); log();
  log("| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |"); log("|---|---|---|---|---|");
  for (const r of trW.slice(0, 10)) { const t = te.get(r.id)!; log(`| ${r.id} | ${pc(pWin(r.vals))} | ${pc(pWin(t.vals))} (${wilson(pWin(t.vals), t.vals.length)}) | ${f3(mean(t.vals))} | ${teW.indexOf(r.id) + 1} |`); }
} else { log(); log(`(Out-of-sample check needs ≥40 coins; have ${items.length}.)`); }

if (!a["no-report"]) {
  // Like-for-like reports get a "-real" suffix; a second report in the same minute gets "-2", "-3", … instead of overwriting the first.
  console.log(`\nreport → ${writeReport("backtest", out, REAL ? "-real" : "")}`);
}
