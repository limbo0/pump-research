// `npm run plan -- [early files/dirs] [--ledgers data/ledgers] [--runs data] [--tool "Axiom (j7m.io)"] [--pts 3] [--sec 5] [--no-report]`
// The current launch spec, scored on on-chain facts (2026-12-02): launch tool, round 2–5 SOL dev buy, no bundle; sell everything once other
// (unlinked) wallets' net buying reaches --pts curve points within --sec seconds. Two halves, both facts:
//   1. does the buying come? (every coin of the spec with early data covering --sec s: unlinked net buying reaching --pts in time)
//   2. what did real devs get who did it? (closed launches, one buy, no co-buyers, no linked early buyer, first sell within --sec s after ≥ --pts)
// plus the combined estimate (labelled), a time split (earlier / later half by create time), and each IST day (the drift check).
// Writes reports/plan-<IST ts>.md.
import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "./runs";
import { closed, wilson } from "./launches";
import { type LedgerFile, summarize } from "./ledger-core";
import { type EarlyCoin, type EarlyFile, LINKED, labelBuyers, operatorWallets } from "./early-core";
import { toolOf } from "./features";
import type { RunFile } from "./types";
import { istDay, istStamp, istTime } from "./time";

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
for (const f of walk(a.runs!).filter((p) => !p.includes("/ledgers/") && !p.includes("/early/") && !p.includes("/meta/") && !p.includes("/bots/") && !p.includes("/usage/")).sort()) {
  let rf: RunFile; try { rf = readJson<RunFile>(f); } catch { continue; }
  if (rf?.version !== 1 || !Array.isArray(rf.coins)) continue;
  for (const c of rf.coins) { if (c.uri !== undefined && !uri.has(c.mint)) uri.set(c.mint, c.uri); const d = c.deployer ?? c.creator; depTimes.set(d, [...(depTimes.get(d) ?? []), c.t0]); }
}

const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (k: number, n: number) => (n ? `${((100 * k) / n).toFixed(1)}% (${k} of ${n}; 90% CI ${wilson(k, n).map((v) => (100 * v).toFixed(0)).join("–")}%)` : "–");
const round = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;

const ops = operatorWallets([...early.values()]);
interface Row { t0: number; dev: number; prior: number; reach: boolean; noLinked: boolean; followed: boolean; win: boolean; result: number }
const rows: Row[] = [];
for (const c of early.values()) {
  if (!(c.devSol0 > 2 && c.devSol0 <= 5 && round(c.devSol0)) || toolOf(uri.get(c.mint)) !== TOOL || c.coveredSec < SEC) continue;
  const labels = labelBuyers(c, ops), W = new Set(c.wallets);
  const linked = new Set([...labels].filter(([, l]) => LINKED.has(l)).map(([w]) => w));
  let net = 0, reach = false;
  for (const t of c.trades) { if (t.t > SEC) break; if (W.has(t.user) || linked.has(t.user)) continue; net += t.buy ? t.tok : -t.tok; if (net / c.r0 >= PTS) { reach = true; break; } }
  const lc = ledger.get(c.mint), l = lc ? summarize(lc) : undefined;
  const k = c.trades.findIndex((t) => W.has(t.user) && !t.buy);
  const atSell = k < 0 ? 0 : c.trades.slice(0, k).filter((t) => !W.has(t.user)).reduce((s, t) => s + (t.buy ? t.tok : -t.tok), 0) / c.r0;
  const eligible = !!l && closed(l) && l.createTxOtherBuyers === 0 && l.buys === 1 && linked.size === 0;
  rows.push({ t0: c.t0, dev: c.devSol0, prior: new Set((depTimes.get(c.deployer) ?? []).filter((t) => t < c.t0)).size, reach, noLinked: linked.size === 0, followed: eligible && k >= 0 && c.trades[k].t <= SEC && atSell >= PTS,
    win: l?.status === "win", result: l && l.devBuySol ? l.result / l.devBuySol : 0 });
}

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
for (const d of [...new Set(rows.map((x) => istDay(x.t0)))].sort()) line(`${d} (IST)`, rows.filter((x) => istDay(x.t0) === d));
for (const v of [...new Set(rows.map((x) => Math.round(x.dev)))].sort()) line(`dev buy ${v}.00 SOL`, rows.filter((x) => Math.round(x.dev) === v));
line("deployer's first coin in our data (like ours)", rows.filter((x) => x.prior === 0)); line("deployer with earlier coins", rows.filter((x) => x.prior > 0));
log(); log("Losses of the plan come from launches where the buying never reaches the trigger (the dev sells into nothing: fees and costs, a few %),");
log("and from bots or the tool's traders changing their habits: watch the later-half and per-day rows.");

if (!a["no-report"]) {
  const ts = istStamp();
  mkdirSync("reports", { recursive: true }); writeFileSync(`reports/plan-${ts}.md`, out.join("\n") + "\n"); console.error(`→ reports/plan-${ts}.md`);
}
