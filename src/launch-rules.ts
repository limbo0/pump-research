// `npm run launch-rules`: which launch choices did real devs win with? Rules over choices a launcher makes before launching, scored on
// the real devs' closed outcomes (on-chain facts), chosen on the earlier half of launches and scored on the later half (out of sample).
//   npm run launch-rules -- [ledger files/dirs] [--runs data] [--min-n 40] [--top 20] [--within round-2-5] [--no-report]
// --within round-2-5: search only among launches with a round dev buy (x.00) of 2–5 SOL (the rule that held), for a second condition.
// Facts only: outcomes come from the ledger (ledger-core.ts `summarize`). The rule search itself is a selection, so its in-sample (earlier half)
// rates are optimistic by construction; the later half is the honest number. Writes reports/launch-rules-<UTC ts>.md.
//
// A rule is one or two conditions on what is known and chosen at launch: dev buy size (contiguous bands), a round amount, other wallets buying
// inside the create tx (a bundle), the deployer's / ticker's coins in the previous 60 min, hour, name features. Never anything seen after the
// create (first-poll buying, copycats, completion). Population: closed (win/loss) plain SOL launches **without other wallets buying inside the
// create tx**: in a bundle those co-buyers sign the create, so they are the operator's own wallets, and the dev wallet's result leaves out theirs
// (a dev-wallet "win" can be an operator loss). Bundles are shown apart until the early-buyers data gives the co-buyers' own results.
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { closed, type FullLaunch, loadLaunches, wilson } from "./launches";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  runs: { type: "string", multiple: true, default: ["data"] }, "min-n": { type: "string", default: "40" }, top: { type: "string", default: "20" },
  "no-report": { type: "boolean", default: false }, within: { type: "string" },
} });
if (a.within && a.within !== "round-2-5") { console.error("--within must be round-2-5"); process.exit(1); }
const MIN_N = Number(a["min-n"]), TOP = Number(a.top);
const { ledgerFiles, records, launches } = loadLaunches(positionals.length ? positionals : ["data/ledgers"], a.runs!);

type L = FullLaunch;
const devSol = (l: L) => records.get(l.mint)!.devSol0;
const ALL = launches.filter((l) => closed(l) && l.type === "plain SOL" && records.has(l.mint) && l.f);
const isRound = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
const within = (l: L) => a.within !== "round-2-5" || (devSol(l) > 2 && devSol(l) <= 5 && isRound(devSol(l)));
const P = ALL.filter((l) => l.createTxOtherBuyers === 0 && within(l)), BUNDLES = ALL.filter((l) => l.createTxOtherBuyers > 0);
if (P.length < 4) { console.error(`only ${P.length} closed plain SOL launches with run records: nothing to score`); process.exit(1); }

// ---------- conditions (each: a dimension, a label, a test) ----------
interface Cond { dim: string; label: string; test: (l: L) => boolean }
const conds: Cond[] = [];
const BANDS: [number, number][] = [[0, 0.5], [0.5, 1], [1, 1.5], [1.5, 2], [2, 2.5], [2.5, 3], [3, 3.5], [3.5, 4], [4, 5], [5, Infinity]];
const fmt = (x: number) => (x === Infinity ? "∞" : String(x));
for (let i = 0; i < BANDS.length; i++) for (let j = i; j < BANDS.length; j++) {
  const lo = BANDS[i][0], hi = BANDS[j][1];
  if (lo === 0 && hi === Infinity) continue;
  conds.push({ dim: "dev buy", label: hi === Infinity ? `dev buy > ${lo} SOL` : `dev buy ${fmt(lo)}–${fmt(hi)} SOL`, test: (l) => devSol(l) > lo && devSol(l) <= hi });
}
const round = (l: L) => Math.abs(devSol(l) - Math.round(devSol(l))) < 0.005 && devSol(l) >= 0.995;
conds.push({ dim: "round", label: "round dev buy (x.00 SOL)", test: round }, { dim: "round", label: "dev buy not a round amount", test: (l) => !round(l) });
const UNKNOWN = new Set(["history unknown", "not recorded"]);
const featDims: [string, (l: L) => string][] = [
  ["deployer's coins in the previous 60 min", (l) => l.f!.deployerBefore], ["ticker's coins in the previous 60 min", (l) => l.f!.tickerBefore],
  ["hour (UTC)", (l) => l.f!.hourUtc], ["theme", (l) => l.f!.theme], ["script", (l) => l.f!.script], ["spam/test name", (l) => (l.f!.spam ? "yes" : "no")],
  ["ticker from the name", (l) => (l.f!.tickerMatch ? "yes" : "no")], ["known memecoin ticker", (l) => (l.f!.knownTicker ? "yes" : "no")],
  ["metadata URI", (l) => l.f!.hasUri]];
for (const [dim, fn] of featDims)
  for (const v of [...new Set(P.map(fn))].filter((v) => !UNKNOWN.has(v)).sort()) conds.push({ dim, label: `${dim}: ${v}`, test: (l) => fn(l) === v });

// ---------- rules: every condition, and every pair from different dimensions ----------
interface Rule { label: string; test: (l: L) => boolean }
const tried: Rule[] = conds.map((c) => ({ label: c.label, test: c.test }));
for (let i = 0; i < conds.length; i++) for (let j = i + 1; j < conds.length; j++) if (conds[i].dim !== conds[j].dim)
  tried.push({ label: `${conds[i].label} + ${conds[j].label}`, test: (l) => conds[i].test(l) && conds[j].test(l) });
// Rules that allow exactly the same launches are one rule: keep the first (singles come before pairs, narrower dev-buy bands first).
const seen = new Set<string>(), rules = tried.filter((r) => { const k = P.map((l) => (r.test(l) ? 1 : 0)).join(""); if (seen.has(k)) return false; seen.add(k); return true; });

// ---------- split by create time: choose on the earlier half, score on the later half ----------
const cut = P[Math.floor(P.length / 2)].t0;
const train = P.filter((l) => l.t0 < cut), test = P.filter((l) => l.t0 >= cut);
// Deployers that launched in the earlier half: their later launches may carry the same operator (and its followers) across the split.
const earlyDeps = new Set(train.map((l) => l.deployer)), fresh = (l: L) => !earlyDeps.has(l.deployer);
const wins = (ls: L[]) => ls.filter((l) => l.status === "win").length;
// Return per SOL spent over a group: total result / total SOL into the devs' buys (a few tiny buys can't dominate it).
const perSol = (ls: L[]) => { const k = ls.filter((l) => l.solIn > 0); const in_ = k.reduce((s, l) => s + l.solIn, 0); return in_ ? k.reduce((s, l) => s + l.result, 0) / in_ : NaN; };
const med = (xs: number[]) => { if (!xs.length) return NaN; const s = [...xs].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const scored = rules.map((r) => { const tr = train.filter(r.test), w = wins(tr); return { r, tr, w, lb: wilson(w, tr.length)[0] }; })
  .filter((x) => x.tr.length >= MIN_N).sort((x, y) => y.lb - x.lb || y.tr.length - x.tr.length || (x.r.label < y.r.label ? -1 : 1));

// ---------- report ----------
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "–");
const ci = (k: number, n: number) => { if (!n) return "–"; const [lo, hi] = wilson(k, n); return `${pc(lo, 0)}–${pc(hi, 0)}`; };
const iso = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 16) + "Z";
const sx = (x: number) => (Number.isFinite(x) ? (x >= 0 ? "+" : "") + x.toFixed(3) : "–");

log(`# Launch rules scored on real devs (on-chain facts) — ${new Date().toISOString().slice(0, 16)}Z`);
log();
if (a.within) log(`Search **within round (x.00) dev buys of 2–5 SOL** only.`);
log(`**${P.length} closed plain SOL launches without co-buyers in the create tx** (win or loss, from ${ledgerFiles.length} ledger file(s)), all wins: ${pc(wins(P) / P.length)}.`);
log(`Earlier half (choose): ${train.length} launches created before ${iso(cut)}, win rate ${pc(wins(train) / Math.max(1, train.length))}.`
  + ` Later half (score): ${test.length}, win rate ${pc(wins(test) / Math.max(1, test.length))}.`);
log();
log("A rule = one or two choices a launcher makes **before** launching (dev buy size, a round amount, launching again within");
log("an hour, a ticker other coins used in the last hour, hour, name). Each launch's outcome is what its real dev got, with that dev's own selling: a rule says");
log("\"devs who launched like this won this often\", not what our sell plan would do. Correlations from other people's coins, not causes.");
log("Bundles (other wallets buying inside the create tx) are left out: those wallets signed the create, so they are the operator's, and the dev wallet's");
log("result leaves out theirs. Rules that allow exactly the same launches are counted once.");
log("\"New deployers only\" keeps the later-half launches whose deployer launched nothing in the earlier half (no operator, or its followers, on both sides).");
log(`${rules.length} distinct rules tried (${tried.length} before merging); ranked by the lower end of the 90% Wilson interval of the win rate on the earlier half (≥ ${MIN_N} launches there).`);
log("Picking the best of many rules on one half makes its earlier-half rate optimistic by construction: **the later half is the honest number**,");
log("and even it is one draw (a rule that holds on several later batches counts more).");

log(); log(`## Top ${TOP} rules by the earlier half, scored on the later half`); log();
log("| # | rule | earlier: n | win rate | later: n | win rate (90% CI) | later, new deployers only: n | win rate | later: result per SOL spent | later: median first sell (s) |");
log("|---|---|---|---|---|---|---|---|---|---|");
scored.slice(0, TOP).forEach((x, i) => {
  const te = test.filter(x.r.test), w = wins(te), fs = te.filter((l) => l.firstSellAt !== null).map((l) => l.firstSellAt!);
  const nd = te.filter(fresh);
  log(`| ${i + 1} | ${x.r.label} | ${x.tr.length} | ${pc(x.w / x.tr.length)} | ${te.length} | ${te.length ? `${pc(w / te.length)} (${ci(w, te.length)})` : "–"} | ${nd.length} | ${pc(wins(nd) / nd.length)} | ${sx(perSol(te))} | ${Number.isFinite(med(fs)) ? med(fs) : "–"} |`);
});

// How much the choice step loses: the later-half rate of the top-k chosen rules vs their earlier-half rate.
log(); log("## How much the earlier-half pick overstates (selection bias)"); log();
log("| rules taken | mean earlier-half win rate | mean later-half win rate | later half beats all launches (later) |"); log("|---|---|---|---|");
const base = wins(test) / Math.max(1, test.length);
for (const k of [1, 5, 10, 20, 50]) {
  const top = scored.slice(0, k).map((x) => { const te = test.filter(x.r.test); return { tr: x.w / x.tr.length, te: te.length ? wins(te) / te.length : NaN }; }).filter((x) => Number.isFinite(x.te));
  if (top.length < Math.min(k, scored.length)) continue;
  log(`| top ${k} | ${pc(top.reduce((s, x) => s + x.tr, 0) / top.length)} | ${pc(top.reduce((s, x) => s + x.te, 0) / top.length)} | ${top.filter((x) => x.te > base).length} of ${top.length} |`);
}

// Single choices across the whole data: the building blocks, for reading the rules above.
log(); log("## Single choices, all closed plain SOL launches (both halves)"); log();
log("| choice | launches | win rate (90% CI) | earlier half | later half | result per SOL spent |"); log("|---|---|---|---|---|---|");
// Dev buy: the base bands and the 2–5 band only (every span is in the search, not here).
const BASE = new Set([...BANDS.map(([lo, hi]) => (hi === Infinity ? `dev buy > ${lo} SOL` : `dev buy ${fmt(lo)}–${fmt(hi)} SOL`)), "dev buy 2–5 SOL"]);
for (const c of conds) {
  if (c.dim === "dev buy" && !BASE.has(c.label)) continue;
  const g = P.filter(c.test); if (g.length < MIN_N) continue;
  const tr = train.filter(c.test), te = test.filter(c.test);
  log(`| ${c.label} | ${g.length} | ${pc(wins(g) / g.length)} (${ci(wins(g), g.length)}) | ${pc(wins(tr) / Math.max(1, tr.length))} (${tr.length}) | ${pc(wins(te) / Math.max(1, te.length))} (${te.length}) | ${sx(perSol(g))} |`);
}

log(); log("## Bundles, left out above (dev wallet only)"); log();
log(`${BUNDLES.length} closed plain SOL launches had other wallets buying inside the create tx; the dev wallet won ${pc(wins(BUNDLES) / Math.max(1, BUNDLES.length))}`
  + ` (${ci(wins(BUNDLES), BUNDLES.length)}), result per SOL spent ${sx(perSol(BUNDLES))}. Not comparable: the co-buyers' own results (the operator's other wallets) are`
  + " not in it. The early-buyers report (\"bundles' whole result\") adds them where fetched.");

if (!a["no-report"]) {
  const ts = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
  mkdirSync("reports", { recursive: true });
  writeFileSync(`reports/launch-rules-${ts}.md`, out.join("\n") + "\n");
  console.error(`→ reports/launch-rules-${ts}.md`);
}
