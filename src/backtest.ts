// Backtest every registered strategy on recorded coins. Offline: reads data files only.
//   npm run backtest -- [files or dirs...] [--dev-buy 1] [--min-dev-sol 0] [--max-lag 30] [--top 25] [--no-report]
// Default input: ./data (fetch with `npm run fetch-data`). Writes reports/<UTC timestamp>.md.
import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { Curve } from "./curve";
import { creatorFeeLowerBound, replay } from "./engine";
import { allStrategies, FAMILIES } from "./strategies";
import type { CoinRecord, RunFile } from "./types";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  "dev-buy": { type: "string", default: "1" }, "min-dev-sol": { type: "string", default: "0" }, "max-lag": { type: "string", default: "30" },
  top: { type: "string", default: "25" }, "no-report": { type: "boolean", default: false },
} });
const DEV_BUY = Number(a["dev-buy"]), MIN_DEV = Number(a["min-dev-sol"]), MAX_LAG = Number(a["max-lag"]), TOP = Number(a.top);

function walk(p: string): string[] {
  if (!existsSync(p)) return [];
  if (statSync(p).isDirectory()) return readdirSync(p).flatMap((f) => walk(join(p, f)));
  return /\.json(\.gz)?$/.test(p) ? [p] : [];
}
const files = (positionals.length ? positionals : ["data"]).flatMap(walk).sort();
if (!files.length) { console.error("no data files (run `npm run fetch-data`, or pass files)"); process.exit(1); }

interface Item { coin: CoinRecord; curve: Curve; bag0: number; run: string }
const items: Item[] = [];
let skipped = { lag: 0, short: 0, devSol: 0 };
const runs: string[] = [];
for (const f of files) {
  const raw = readFileSync(f);
  const rf: RunFile = JSON.parse((f.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"));
  if (rf.version !== 1) { console.error(`skip ${f}: unknown version`); continue; }
  const curve = new Curve(rf.params);
  const bag0 = Number(curve.firstBuyTokens(BigInt(Math.round(DEV_BUY * 1e9))));
  const end = rf.run.endedAt ?? Math.max(...rf.coins.map((c) => c.t0 + (c.samples.at(-1)?.[0] ?? 0)));
  runs.push(`${f} (${new Date(rf.run.startedAt * 1000).toISOString().slice(0, 16)}Z, ${rf.run.counts.creates} creates, ${rf.run.counts.tracked} tracked, ${rf.run.wsReconnects} ws reconnects)`);
  for (const coin of rf.coins) {
    if (coin.seenAt - coin.t0 > MAX_LAG) { skipped.lag++; continue; }
    if (coin.completeAt === null && end - coin.t0 < rf.run.followMin * 60 * 0.9) { skipped.short++; continue; }
    if (coin.devSol0 < MIN_DEV) { skipped.devSol++; continue; }
    items.push({ coin, curve, bag0, run: f });
  }
}
items.sort((x, y) => x.coin.t0 - y.coin.t0);
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const f3 = (x: number) => x.toFixed(3);

log(`# Dev sell-strategy backtest — ${new Date().toISOString().slice(0, 16)}Z`);
log();
log(`Dev buy **${DEV_BUY} SOL** at launch. Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤${MAX_LAG}s after create, followed for the full window, creator's own buy ≥ ${MIN_DEV} SOL.`);
log(`**${items.length} coins** (skipped: ${skipped.lag} seen late, ${skipped.short} not followed long enough, ${skipped.devSol} below dev-buy filter).`);
log();
log("Runs:"); for (const r of runs) log(`- ${r}`);
if (!items.length) process.exit(0);
const ex = items[0];
log();
log(`Bag: ${(ex.bag0 / 1e6).toLocaleString()} tokens = ${pc(ex.bag0 / Number(ex.curve.supply), 2)} of supply = ${pc(ex.bag0 / ex.curve.r0, 2)} curve progress.`);
log("Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.");

// ---- population ----
log(); log("## How far coins get");
log("`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.");
log(); log("| progress ≥ | observed | market |"); log("|---|---|---|");
const peakMarket = (c: CoinRecord, R0: number) => Math.max(0, ...c.samples.filter((s) => s[1] < 1).map((s) => s[1] - s[2] / R0), c.completeAt !== null ? 1 : 0);
for (const p of [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1])
  log(`| ${pc(p, 0)} | ${pc(items.filter((i) => i.coin.peak >= p - 1e-9).length / items.length)} | ${pc(items.filter((i) => peakMarket(i.coin, i.curve.r0) >= p - 1e-9).length / items.length)} |`);
const comp = items.filter((i) => i.coin.completeAt !== null);
const q = (xs: number[], f: number) => { const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
log();
log(`Completed (migrated): **${comp.length} / ${items.length} = ${pc(comp.length / items.length)}**${comp.length ? `; minutes to complete: median ${q(comp.map((i) => i.coin.completeAt! / 60), 0.5).toFixed(1)}, range ${Math.min(...comp.map((i) => i.coin.completeAt! / 60)).toFixed(1)}–${Math.max(...comp.map((i) => i.coin.completeAt! / 60)).toFixed(1)}` : ""}.`);
log(`Time of peak (min): median ${q(items.map((i) => i.coin.peakAt / 60), 0.5).toFixed(1)}, 90th percentile ${q(items.map((i) => i.coin.peakAt / 60), 0.9).toFixed(1)}.`);

// ---- what real devs did ----
const withBuy = items.filter((i) => i.coin.devTokens0 > 0);
const firstSell = (c: CoinRecord) => c.samples.find((s) => s[2] < c.devTokens0 * 0.99);
const sold = withBuy.map((i) => ({ i, s: firstSell(i.coin) }));
log(); log("## What the real devs did");
log(`Of ${withBuy.length} creators who bought in the create tx: sold/moved within 30 s **${pc(sold.filter((x) => x.s && x.s[0] <= 30).length / withBuy.length)}**, within 5 min ${pc(sold.filter((x) => x.s && x.s[0] <= 300).length / withBuy.length)}, ever ${pc(sold.filter((x) => x.s).length / withBuy.length)}.`);
const later = sold.filter((x) => x.s && x.s[1] >= 0.1);
if (later.length) {
  const climbed = later.filter((x) => x.i.coin.samples.some((s) => s[0] > x.s![0] && s[1] >= x.s![1] + 0.1)).length;
  log(`Devs whose first sell came at ≥10% progress: ${later.length}; the curve climbed ≥10 more points afterwards in ${climbed} (${pc(climbed / later.length)}).`);
}
const held = sold.filter((x) => !x.s), heldComp = held.filter((x) => x.i.coin.completeAt !== null).length, soldComp = sold.filter((x) => x.s && x.i.coin.completeAt !== null).length;
log(`Completion rate when the dev never sold: ${pc(heldComp / Math.max(1, held.length))} (${heldComp}/${held.length}); when the dev sold: ${pc(soldComp / Math.max(1, sold.length - held.length))} (${soldComp}/${sold.length - held.length}). (Correlation, not cause: devs also sell because a coin is dying.)`);
log(`Creator fees from other traders' volume (lower bound, 30 bps): mean ${f3(items.reduce((s, i) => s + creatorFeeLowerBound(i.coin, i.curve), 0) / items.length)} SOL/coin.`);

// ---- strategies ----
const strats = allStrategies();
type Row = { id: string; family: string; vals: number[]; sells: number };
const evalOn = (subset: Item[]) => strats.map((st): Row => {
  let sells = 0;
  const vals = subset.map((it) => { const r = replay(it.coin, st, it.curve, it.bag0, DEV_BUY); sells += r.sells; return r.sol; });
  return { id: st.id, family: st.family, vals, sells: sells / Math.max(1, subset.length) };
});
const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
const boot = (v: number[], n = 2000) => { const m: number[] = []; for (let b = 0; b < n; b++) { let s = 0; for (let i = 0; i < v.length; i++) s += v[(Math.random() * v.length) | 0]; m.push(s / v.length); } m.sort((x, y) => x - y); return [m[Math.floor(n * 0.05)], m[Math.floor(n * 0.95)]]; };
const rowLine = (r: Row, ci = false) => {
  const [lo, hi] = ci ? boot(r.vals) : [NaN, NaN];
  return `| ${r.id} | ${f3(mean(r.vals))}${ci ? ` (${f3(lo)}–${f3(hi)})` : ""} | ${f3(q(r.vals, 0.5))} | ${pc(r.vals.filter((x) => x > DEV_BUY).length / r.vals.length, 0)} | ${f3(q(r.vals, 0.9))} | ${r.sells.toFixed(1)} |`;
};
const head = "| strategy | mean SOL back | median | P(profit) | 90th pct | sells |\n|---|---|---|---|---|---|";

const rows = evalOn(items).sort((x, y) => mean(y.vals) - mean(x.vals));
log(); log(`## All coins — top ${TOP} of ${strats.length} strategies by mean SOL back (per ${DEV_BUY} SOL)`);
log("Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > " + DEV_BUY + ".");
log(); log(head); rows.slice(0, TOP).forEach((r, i) => log(rowLine(r, i < 10)));
log(); log("### Best of each family"); log(); log(head);
for (const f of FAMILIES) { const r = rows.find((x) => x.family === f.name); if (r) log(rowLine(r)); }
log(); log("### Reference points"); log(); log(head);
for (const id of ["sell-immediately", "hold-to-end", "all-at 20%", "all-at 50%", "all-at 90%", "ladder 30%/50%/70%/90%"]) { const r = rows.find((x) => x.id === id); if (r) log(rowLine(r)); }

// ---- out-of-sample ----
if (items.length >= 40) {
  const half = Math.floor(items.length / 2), train = items.slice(0, half), test = items.slice(half);
  const tr = evalOn(train).sort((x, y) => mean(y.vals) - mean(x.vals)), te = new Map(evalOn(test).map((r) => [r.id, r]));
  log(); log(`## Out-of-sample check (rank on the first ${train.length} coins, score on the later ${test.length})`);
  log("With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.");
  log(); log("| strategy | train mean | test mean | test P(profit) | test rank |"); log("|---|---|---|---|---|");
  const testRank = [...te.values()].sort((x, y) => mean(y.vals) - mean(x.vals)).map((r) => r.id);
  for (const r of tr.slice(0, 15)) { const t = te.get(r.id)!; log(`| ${r.id} | ${f3(mean(r.vals))} | ${f3(mean(t.vals))} | ${pc(t.vals.filter((x) => x > DEV_BUY).length / t.vals.length, 0)} | ${testRank.indexOf(r.id) + 1} |`); }
} else { log(); log(`(Out-of-sample check needs ≥40 coins; have ${items.length}.)`); }

if (!a["no-report"]) {
  mkdirSync("reports", { recursive: true });
  const p = `reports/${new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.md`;
  writeFileSync(p, out.join("\n") + "\n");
  console.log(`\nreport → ${p}`);
}
