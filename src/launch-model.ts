// `npm run launch-model`: P(win | launch choices) for a launch like ours, learned from real devs' closed outcomes (on-chain facts), checked out of sample.
//   npm run launch-model -- [ledger files/dirs] [--runs data] [--train 0.7] [--l2 1] [--no-report]
// Population as launch-rules.ts: closed plain SOL launches without co-buyers in the create tx. Features: only choices made before launching (dev buy
// band, round amount, deployer's / ticker's coins in the previous 60 min, hour block, name features). Model: logistic regression with an L2 penalty,
// fitted on the earlier `--train` share of launches (by create time) and scored on the rest: log-loss and Brier against the base rate, AUC, a
// calibration table, and against the one rule that held (round dev buy > 2 SOL). Then the model's P(win) for candidate launch plans.
// Facts in, an estimate out: every P(win) here is a model estimate from other people's launches (their own selling), labelled so. Writes
// reports/launch-model-<IST ts>.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { closed, type FullLaunch, loadLaunches } from "./launches";
import { istStamp, istTime } from "./time";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  runs: { type: "string", multiple: true, default: ["data"] }, train: { type: "string", default: "0.7" }, l2: { type: "string", default: "1" },
  "no-report": { type: "boolean", default: false },
} });
const TRAIN = Number(a.train), L2 = Number(a.l2);
const { ledgerFiles, records, launches } = loadLaunches(positionals.length ? positionals : ["data/ledgers"], a.runs!);
type L = FullLaunch;
const devSol = (l: L) => records.get(l.mint)!.devSol0;
const isRound = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
const P = launches.filter((l) => closed(l) && l.type === "plain SOL" && records.has(l.mint) && l.f && l.createTxOtherBuyers === 0);
if (P.length < 20) { console.error(`only ${P.length} closed plain SOL launches: nothing to model`); process.exit(1); }

// ---------- features (one-hot; the first level of each is the baseline, left out) ----------
const BANDS: [string, number, number][] = [["< 0.5", 0, 0.5], ["0.5–1", 0.5, 1], ["1–2", 1, 2], ["2–2.5", 2, 2.5], ["2.5–3", 2.5, 3], ["3–3.5", 3, 3.5], ["3.5–4", 3.5, 4], ["4–5", 4, 5], ["> 5", 5, Infinity]];
const band = (x: number) => BANDS.find(([, lo, hi]) => x > lo && x <= hi)?.[0] ?? "< 0.5";
type Rec = Record<string, string>;
const choices = (l: L, dev = devSol(l)): Rec => ({
  // Round only helps above ~2 SOL (1.00 SOL round launches win 18%, 3.00 SOL 88%): one level per side of 2 SOL.
  "dev buy": band(dev), "round amount": !isRound(dev) ? "no" : dev > 2 ? "yes, > 2 SOL" : "yes, ≤ 2 SOL",
  "deployer's coins in the previous 60 min": l.f!.deployerBefore, "ticker's coins in the previous 60 min": l.f!.tickerBefore,
  "hour (IST)": l.f!.hourIst, "ticker from the name": l.f!.tickerMatch ? "yes" : "no", "spam/test name": l.f!.spam ? "yes" : "no",
  "metadata URI": l.f!.hasUri, "launch tool": l.f!.tool,
});
const dims = Object.keys(choices(P[0]));
const levels = new Map(dims.map((d) => [d, [...new Set(P.map((l) => choices(l)[d]))].sort()]));
const cols: [string, string][] = dims.flatMap((d) => levels.get(d)!.slice(1).map((v): [string, string] => [d, v]));
const vec = (r: Rec) => [1, ...cols.map(([d, v]) => (r[d] === v ? 1 : 0))];

// ---------- fit: L2-penalised logistic regression by Newton's method (small dense problem) ----------
const sig = (z: number) => 1 / (1 + Math.exp(-z));
function fit(X: number[][], y: number[]): number[] {
  const k = X[0].length; let w = new Array(k).fill(0);
  for (let it = 0; it < 50; it++) {
    const g = new Array(k).fill(0), H = Array.from({ length: k }, () => new Array(k).fill(0));
    for (let i = 0; i < X.length; i++) {
      const p = sig(X[i].reduce((s, x, j) => s + x * w[j], 0)), r = p * (1 - p);
      for (let j = 0; j < k; j++) { if (!X[i][j]) continue; g[j] += (p - y[i]) * X[i][j]; for (let m = 0; m < k; m++) if (X[i][m]) H[j][m] += r * X[i][j] * X[i][m]; }
    }
    for (let j = 1; j < k; j++) { g[j] += L2 * w[j]; H[j][j] += L2; } // intercept unpenalised
    H[0][0] += 1e-9;
    const step = solve(H, g); w = w.map((x, j) => x - step[j]);
    if (Math.max(...step.map(Math.abs)) < 1e-8) break;
  }
  return w;
}
function solve(A: number[][], b: number[]): number[] { // Gaussian elimination with partial pivoting
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / d; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / (r[i] || 1e-12));
}
const predict = (w: number[], r: Rec) => sig(vec(r).reduce((s, x, j) => s + x * w[j], 0));

// ---------- split by time, fit, score ----------
const cut = P[Math.floor(P.length * TRAIN)].t0;
const tr = P.filter((l) => l.t0 < cut), te = P.filter((l) => l.t0 >= cut);
const y = (l: L) => (l.status === "win" ? 1 : 0);
const w = fit(tr.map((l) => vec(choices(l))), tr.map(y));
const base = tr.reduce((s, l) => s + y(l), 0) / tr.length;
const ruleP = (() => { const g = tr.filter((l) => devSol(l) > 2 && isRound(devSol(l))), o = tr.filter((l) => !(devSol(l) > 2 && isRound(devSol(l))));
  const pg = g.reduce((s, l) => s + y(l), 0) / Math.max(1, g.length), po = o.reduce((s, l) => s + y(l), 0) / Math.max(1, o.length);
  return (l: L) => (devSol(l) > 2 && isRound(devSol(l)) ? pg : po); })();
const clip = (p: number) => Math.min(1 - 1e-6, Math.max(1e-6, p));
const logloss = (ps: number[], ys: number[]) => -ps.reduce((s, p, i) => s + (ys[i] ? Math.log(clip(p)) : Math.log(1 - clip(p))), 0) / ps.length;
const brier = (ps: number[], ys: number[]) => ps.reduce((s, p, i) => s + (p - ys[i]) ** 2, 0) / ps.length;
const auc = (ps: number[], ys: number[]) => { const pos = ps.filter((_, i) => ys[i]), neg = ps.filter((_, i) => !ys[i]); let c = 0;
  for (const p of pos) for (const n of neg) c += p > n ? 1 : p === n ? 0.5 : 0; return c / Math.max(1, pos.length * neg.length); };
const ys = te.map(y), pm = te.map((l) => predict(w, choices(l))), pb = te.map(() => base), pr = te.map(ruleP);

// ---------- report ----------
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "–");
const iso = (unix: number) => istTime(unix);
log(`# Launch model: P(win | launch choices) (estimate from on-chain facts) — ${istTime()}`);
log();
log(`**${P.length} closed plain SOL launches without co-buyers in the create tx** (${ledgerFiles.length} ledger files). Fitted on the earlier ${pc(TRAIN, 0)}`
  + ` (${tr.length}, before ${iso(cut)}), scored on the later ${te.length}. Logistic regression, L2 penalty ${L2}, ${cols.length} one-hot features of choices`);
log("made before launching. Outcomes are the real devs' own (their selling); a P(win) below is a **model estimate** for a launch like theirs, not a promise.");
log(); log("## Out of sample (later launches)"); log();
log("| predictor | log-loss (lower is better) | Brier | AUC |"); log("|---|---|---|---|");
log(`| base rate (${pc(base)}) | ${logloss(pb, ys).toFixed(4)} | ${brier(pb, ys).toFixed(4)} | 0.500 |`);
log(`| the rule: round dev buy > 2 SOL or not | ${logloss(pr, ys).toFixed(4)} | ${brier(pr, ys).toFixed(4)} | ${auc(pr, ys).toFixed(3)} |`);
log(`| the model | ${logloss(pm, ys).toFixed(4)} | ${brier(pm, ys).toFixed(4)} | ${auc(pm, ys).toFixed(3)} |`);
log(); log("Calibration (later launches, by the model's P(win)): does a predicted 80% win 80% of the time?"); log();
log("| predicted | launches | mean predicted | actual win rate |"); log("|---|---|---|---|");
for (const [lo, hi] of [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 0.9], [0.9, 1.01]]) {
  const ix = pm.map((p, i) => [p, i] as const).filter(([p]) => p >= lo && p < hi);
  if (ix.length) log(`| ${pc(lo, 0)}–${pc(Math.min(1, hi), 0)} | ${ix.length} | ${pc(ix.reduce((s, [p]) => s + p, 0) / ix.length)} | ${pc(ix.reduce((s, [, i]) => s + ys[i], 0) / ix.length)} |`);
}
log(); log("## Coefficients (log-odds against each feature's baseline level; fitted on the earlier launches)"); log();
log("| feature | level (baseline) | coefficient |"); log("|---|---|---|");
cols.map(([d, v], j) => ({ d, v, c: w[j + 1] })).sort((x, z) => Math.abs(z.c) - Math.abs(x.c)).slice(0, 20)
  .forEach(({ d, v, c }) => log(`| ${d} | ${v} (${levels.get(d)![0]}) | ${c >= 0 ? "+" : ""}${c.toFixed(2)} |`));

// Candidate launch plans: the model refitted on all launches, P(win) for each dev buy with the other choices at their most common level.
const wAll = fit(P.map((l) => vec(choices(l))), P.map(y));
const mode = (d: string) => { const m = new Map<string, number>(); for (const l of P) { const v = choices(l)[d]; m.set(v, (m.get(v) ?? 0) + 1); } return [...m].sort((x, z) => z[1] - x[1])[0][0]; };
const typical: Rec = Object.fromEntries(dims.map((d) => [d, mode(d)]));
log(); log("## Candidate launch plans (model refitted on all launches; other choices at their most common level)"); log();
log(`Other choices: ${dims.filter((d) => d !== "dev buy" && d !== "round amount").map((d) => `${d} = ${typical[d]}`).join("; ")}.`);
// By launch tool too (2026-12-02): the metadata host tells which tool launched the coin (Axiom, pump.fun's site, …), a launch-time choice.
const tools = ["Axiom (j7m.io)", "pump.fun site (ipfs.io)"].filter((t) => P.some((l) => choices(l)["launch tool"] === t));
log(); log(`| dev buy | P(win), model estimate (tool = ${typical["launch tool"]}) | ${tools.map((t) => `with ${t}`).join(" | ")} | similar real launches (closed) | their win rate |`);
log(`|---|---|${tools.map(() => "---|").join("")}---|---|`);
for (const x of [1, 2, 2.5, 2.96, 3, 3.2, 4, 4.5, 5]) {
  const plan = { ...typical, "dev buy": band(x), "round amount": !isRound(x) ? "no" : x > 2 ? "yes, > 2 SOL" : "yes, ≤ 2 SOL" };
  const p = predict(wAll, plan);
  const sim = P.filter((l) => band(devSol(l)) === band(x) && isRound(devSol(l)) === isRound(x));
  log(`| ${x.toFixed(2)} SOL | ${pc(p)} | ${tools.map((t) => pc(predict(wAll, { ...plan, "launch tool": t }))).join(" | ")} | ${sim.length} | ${sim.length ? pc(sim.filter((l) => y(l)).length / sim.length) : "–"} |`);
}

if (!a["no-report"]) {
  const ts = istStamp();
  mkdirSync("reports", { recursive: true }); writeFileSync(`reports/launch-model-${ts}.md`, out.join("\n") + "\n"); console.error(`→ reports/launch-model-${ts}.md`);
}
