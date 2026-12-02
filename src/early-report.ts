// `npm run early-report`: who the early buyers are, and what that means for the real devs' wins (on-chain facts, offline, deterministic).
//   npm run early-report -- [early files/dirs] [--ledgers data/ledgers]… [--no-report]
// Default input: data/early (from `npm run early-buyers`, or the data branch via `npm run fetch-data`). Ledgers add each coin's real outcome.
// Writes reports/early-<IST ts>.md. Labels come from early-core.ts `labelBuyers`; nothing is estimated or simulated here.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { type EarlyCoin, type EarlyFile, LABELS, LINKED, type Label, labelBuyers, othersBuying, operatorWallets } from "./early-core";
import { type Launch, type LedgerFile, summarize } from "./ledger-core";
import { readJson } from "./runs";
import { istStamp, istTime } from "./time";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  ledgers: { type: "string", multiple: true, default: ["data/ledgers"] }, "no-report": { type: "boolean", default: false },
} });
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];

const coins = new Map<string, EarlyCoin>(); let windowSec = 0;
const files = (positionals.length ? positionals : ["data/early"]).flatMap(walk).sort();
for (const f of files) {
  const ef = readJson<EarlyFile>(f); if (ef.version !== 1 || !Array.isArray(ef.coins)) continue;
  windowSec = Math.max(windowSec, ef.windowSec);
  for (const c of ef.coins) { const o = coins.get(c.mint); if (!o || c.checkedAt > o.checkedAt) coins.set(c.mint, c); }
}
if (!coins.size) { console.error("no early-buyer data (run `npm run early-buyers`, or `npm run fetch-data`)"); process.exit(1); }
const ledger = new Map<string, LedgerFile["coins"][number]>();
for (const f of a.ledgers!.flatMap(walk).sort()) for (const c of readJson<LedgerFile>(f).coins) { const o = ledger.get(c.mint); if (!o || c.checkedAt > o.checkedAt) ledger.set(c.mint, c); }

// ---------- report helpers ----------
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "–");
const SOL = (lamports: number, d = 2) => (lamports / 1e9).toFixed(d);
const q = (xs: number[], f: number) => { if (!xs.length) return NaN; const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
const med = (xs: number[]) => q(xs, 0.5);
const short = (x: string) => `${x.slice(0, 4)}…${x.slice(-4)}`;
const wilson = (k: number, n: number, z = 1.645) => { if (!n) return "–"; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d;
  const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return `${pc(c - h, 0)}–${pc(c + h, 0)}`; };

// ---------- per coin ----------
interface Row { c: EarlyCoin; labels: Map<string, Label>; buy: Map<string, { sol: number; tok: number; first: { slot: number } }>; launch?: Launch;
  bundled: boolean; unlinkedPts: number; linkedSol: number }
const all = [...coins.values()].sort((x, y) => (x.mint < y.mint ? -1 : 1));
const ok = all.filter((c) => !c.skip);
const operators = operatorWallets(ok);
const rows: Row[] = ok.map((c) => {
  const labels = labelBuyers(c, operators), buy = othersBuying(c);
  let unlinkedTok = 0, linkedSol = 0;
  for (const [w, v] of buy) { const l = labels.get(w); if (l && LINKED.has(l)) linkedSol += v.sol; else unlinkedTok += v.tok; }
  const lc = ledger.get(c.mint);
  return { c, labels, buy, launch: lc ? summarize(lc) : undefined, bundled: [...labels.values()].some((l) => LINKED.has(l)), unlinkedPts: unlinkedTok / c.r0, linkedSol };
});
const closed = (r: Row) => r.launch && (r.launch.status === "win" || r.launch.status === "loss");

log(`# Early buyers (on-chain facts) — ${istTime()}`);
log();
log(`**${all.length} coins** from ${files.length} file(s), window: the first ${windowSec} s after the create tx. Every Pump trade of each coin in that window comes from`);
log("the bonding curve's own transactions; for the largest other buyers, who last sent them SOL before their buy (one hop, the newest few transactions).");
log("Labels (early-core.ts): **linked** = bought in the create tx, or a dev wallet signed/paid their tx, or a dev wallet funded them, or the deployer's own funder did.");
log("**Operator pattern** (also linked): a wallet that bought early in ≥ 5 coins, ≥ 80% of them with one exact non-round dev buy, and in ≥ 30% of all coins with it");
log("(one operator's series of launches from fresh deployer wallets, funded further back than one hop). A cross-coin pattern, not a per-coin fact.");
log("*Shares a funder with another early buyer* is not counted as linked (an exchange funds many wallets). **No link found is not proof of independence**:");
log("a bundle funded through a second hop, or longer before the buy, looks the same.");

log(); log("## Coverage"); log();
const skips = new Map<string, number>(); for (const c of all) if (c.skip) skips.set(c.skip.replace(/\d[\d,]*/g, "N"), (skips.get(c.skip.replace(/\d[\d,]*/g, "N")) ?? 0) + 1);
log(`Fetched ${ok.length}${skips.size ? `; skipped ${all.length - ok.length} (${[...skips].map(([k, v]) => `${k}: ${v}`).join("; ")})` : ""}.`
  + ` RPC requests: median ${med(ok.map((c) => c.calls))} per coin, ${ok.reduce((s, c) => s + c.calls, 0)} in all.`);
const partial = ok.filter((c) => c.coveredSec < windowSec);
log(`Window covered in full for ${ok.length - partial.length} coins` + (partial.length ? `; ${partial.length} had more transactions than were fetched`
  + ` (bots' txs that succeed without trading), covered for a median ${med(partial.map((c) => c.coveredSec))} s.` : "."));
const miss = ok.filter((c) => c.missingTxs);
if (miss.length) log(`The RPC couldn't return ${miss.reduce((s, c) => s + c.missingTxs!, 0)} window transactions in ${miss.length} coins (any trades in them are missing).`);
let checkedSol = 0, allSol = 0;
for (const r of rows) for (const [w, v] of r.buy) { allSol += v.sol; if (r.labels.get(w) !== "not checked") checkedSol += v.sol; }
log(`Other wallets' buys in the covered window: ${SOL(allSol, 1)} SOL; ${pc(checkedSol / Math.max(1, allSol))} of it by buyers whose links were checked.`);
log(`Ledger outcome known for ${rows.filter((r) => r.launch).length} coins (${rows.filter(closed).length} closed: win or loss).`);

// ---------- who bought ----------
log(); log("## Who bought in the window (other wallets' SOL into buys)"); log();
const bands: [string, number, number][] = [["0.5–2 SOL", 0.5, 2], ["2–3 SOL", 2, 3], ["3–4 SOL", 3, 4], ["4–5 SOL", 4, 5], ["other", -Infinity, Infinity]];
log(`| real dev buy | coins | others' SOL | ${LABELS.join(" | ")} |`); log(`|---|---|---|${LABELS.map(() => "---|").join("")}`);
const used = new Set<Row>();
for (const [lab, lo, hi] of [...bands, ["all", -Infinity, Infinity] as [string, number, number]]) {
  const g = lab === "all" ? rows : lab === "other" ? rows.filter((r) => !used.has(r)) : rows.filter((r) => r.c.devSol0 > lo && r.c.devSol0 <= hi);
  if (lab !== "all" && lab !== "other") g.forEach((r) => used.add(r));
  if (!g.length) continue;
  const by = new Map<Label, number>(); let tot = 0;
  for (const r of g) for (const [w, v] of r.buy) { const l = r.labels.get(w); if (!l) continue; by.set(l, (by.get(l) ?? 0) + v.sol); tot += v.sol; }
  log(`| ${lab} | ${g.length} | ${SOL(tot, 1)} | ${LABELS.map((l) => pc((by.get(l) ?? 0) / Math.max(1, tot))).join(" | ")} |`);
}
log(); log("By slot after the create (all coins): the create's own slot can only be reached by a bundle or by a bot that saw the create first.");
log(); log("| slots after create | buyers | others' SOL | linked share | no link found share |"); log("|---|---|---|---|---|");
for (const [lab, lo, hi] of [["0 (create slot)", 0, 0], ["1–2", 1, 2], ["3–10", 3, 10], ["> 10", 11, Infinity]] as const) {
  let n = 0, sol = 0, lk = 0, nl = 0;
  for (const r of rows) for (const [w, v] of r.buy) {
    const d = v.first.slot - r.c.createSlot, l = r.labels.get(w);
    if (!l || d < lo || d > hi) continue;
    n++; sol += v.sol; if (LINKED.has(l)) lk += v.sol; if (l === "no link found") nl += v.sol;
  }
  log(`| ${lab} | ${n} | ${SOL(sol, 1)} | ${pc(lk / Math.max(1, sol))} | ${pc(nl / Math.max(1, sol))} |`);
}

// ---------- outcomes ----------
log(); log("## Real devs' outcomes by what the early buyers were (closed launches, from the ledger)"); log();
log("**Bundled** = at least one linked early buyer. Unlinked buying = net curve points bought in the window by other wallets not linked (incl. not checked).");
log("Result per SOL spent = the dev wallets' result / SOL into their buys (median).");
log(); log("| group | closed | win rate (90% CI) | median result per SOL spent |"); log("|---|---|---|---|");
const grp = (lab: string, g: Row[]) => {
  const c = g.filter(closed), w = c.filter((r) => r.launch!.status === "win").length;
  const per = c.filter((r) => r.launch!.solIn > 0).map((r) => r.launch!.result / r.launch!.solIn);
  log(`| ${lab} | ${c.length} | ${c.length ? pc(w / c.length) : "–"} (${wilson(w, c.length)}) | ${per.length ? med(per).toFixed(3) : "–"} |`);
};
grp("all", rows); grp("bundled (≥ 1 linked early buyer)", rows.filter((r) => r.bundled)); const free = rows.filter((r) => !r.bundled);
grp("no linked early buyer found", free);
grp("… and unlinked buying < 10 pts", free.filter((r) => r.unlinkedPts < 0.1));
grp("… and unlinked buying 10–30 pts", free.filter((r) => r.unlinkedPts >= 0.1 && r.unlinkedPts < 0.3));
grp("… and unlinked buying ≥ 30 pts", free.filter((r) => r.unlinkedPts >= 0.3));
for (const [lab, lo, hi] of bands.slice(0, 4)) { const g = free.filter((r) => r.c.devSol0 > lo && r.c.devSol0 <= hi); if (g.some(closed)) grp(`no linked early buyer found, dev buy ${lab}`, g); }
// Round amounts (x.00 SOL): in the ledger, round 2–5 SOL launches won more and drew fast buying more often (launch-rules.ts).
const round = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005, in25 = (r: Row) => r.c.devSol0 > 2 && r.c.devSol0 <= 5;
for (const [lab, g] of [["round (x.00)", free.filter((r) => in25(r) && round(r.c.devSol0))], ["other amounts", free.filter((r) => in25(r) && !round(r.c.devSol0))]] as [string, Row[]][])
  if (g.some(closed)) { grp(`no linked early buyer found, 2–5 SOL ${lab}`, g); grp(`… ${lab}, unlinked buying ≥ 10 pts (${pc(g.filter((r) => r.unlinkedPts >= 0.1).length / g.length, 0)} of them)`, g.filter((r) => r.unlinkedPts >= 0.1)); }

// ---------- selling into buying (2026-12-02) ----------
// The simulation's best plan sells when other wallets' net buying reaches +2 curve points. Here the same quantity is measured for real devs at
// their own first sell: every other wallet's Pump trades before it, in chain order (facts). The dev chose when to sell while watching, so this is
// an association, but it is the condition a sell plan can actually use.
{
  const sold = rows.filter((r) => closed(r) && r.launch!.createTxOtherBuyers === 0 && r.launch!.buys === 1).flatMap((r) => {
    const W = new Set(r.c.wallets), k = r.c.trades.findIndex((t) => W.has(t.user) && !t.buy);
    if (k < 0) return [];
    const net = r.c.trades.slice(0, k).filter((t) => !W.has(t.user)).reduce((s, t) => s + (t.buy ? t.tok : -t.tok), 0) / r.c.r0;
    return [{ r, net, t: r.c.trades[k].t, one: r.launch!.sells === 1 }];
  });
  if (sold.length) {
    log(); log("## Selling into buying: others' net buying before the dev's first sell (closed, one buy, no co-buyers in the create tx)"); log();
    log(`Launches whose dev first sold inside the window: ${sold.length}. Net buying = every other wallet's Pump buys minus sells before that sell, in curve points.`);
    log("The simulation's best plan (`mkt-all-at +2pt`) sells at +2 pts; this is the same quantity for real devs (facts; the dev chose when to sell).");
    log(); log("| others' net buying before the first sell | launches | win rate (90% CI) | one sell: win rate | 2+ sells: win rate | median result per SOL spent |"); log("|---|---|---|---|---|---|");
    const wr = (g: typeof sold) => g.length ? `${pc(g.filter((x) => x.r.launch!.status === "win").length / g.length)} (${g.length})` : "–";
    for (const [lab, lo, hi] of [["< 0.5 pt", -9, 0.005], ["0.5–2 pt", 0.005, 0.02], ["2–5 pt", 0.02, 0.05], ["5–10 pt", 0.05, 0.1], ["≥ 10 pt", 0.1, 9]] as [string, number, number][]) {
      const g = sold.filter((x) => x.net >= lo && x.net < hi), w = g.filter((x) => x.r.launch!.status === "win").length;
      const per = g.filter((x) => x.r.launch!.solIn > 0).map((x) => x.r.launch!.result / x.r.launch!.solIn);
      log(`| ${lab} | ${g.length} | ${g.length ? pc(w / g.length) : "–"} (${wilson(w, g.length)}) | ${wr(g.filter((x) => x.one))} | ${wr(g.filter((x) => !x.one))} | ${per.length ? med(per).toFixed(3) : "–"} |`);
    }
    const fast = sold.filter((x) => x.net >= 0.02 && x.t <= 5);
    log(); log(`≥ 2 pts and the first sell within 5 s: ${wr(fast)}; of them sold everything in one sell: ${wr(fast.filter((x) => x.one))}.`);
  }
  // Does the buying come? Unlinked wallets' net buying (linked buyers and the dev wallets left out: a launch without a bundle has none) reaching
  // +2 / +3 pts within 10 s, by dev buy: the plan's trigger fires only then; otherwise the dev sells into nothing (the loss case).
  const cov = rows.filter((r) => r.c.coveredSec >= 10);
  if (cov.length) {
    const reach = (r: Row, pts: number) => { const skip = new Set([...r.c.wallets, ...[...r.labels].filter(([, l]) => LINKED.has(l)).map(([w]) => w)]); let net = 0;
      for (const t of r.c.trades) { if (t.t > 10) break; if (skip.has(t.user)) continue; net += t.buy ? t.tok : -t.tok; if (net / r.c.r0 >= pts) return true; } return false; };
    log(); log("### Does the buying come? Unlinked wallets' net buying reaching the trigger within 10 s (coins covered ≥ 10 s)"); log();
    log("| dev buy | coins | reaches +2 pts (90% CI) | reaches +3 pts |"); log("|---|---|---|---|");
    const rr = (lab: string, g: Row[]) => { if (!g.length) return; const k2 = g.filter((r) => reach(r, 0.02)).length, k3 = g.filter((r) => reach(r, 0.03)).length;
      log(`| ${lab} | ${g.length} | ${pc(k2 / g.length)} (${wilson(k2, g.length)}) | ${pc(k3 / g.length)} |`); };
    rr("0.5–2 SOL", cov.filter((r) => r.c.devSol0 > 0.5 && r.c.devSol0 <= 2)); rr("2–5 SOL round (x.00)", cov.filter((r) => in25(r) && round(r.c.devSol0)));
    rr("2–5 SOL other amounts", cov.filter((r) => in25(r) && !round(r.c.devSol0)));
    for (const v of [3, 4, 5]) rr(`exactly ${v}.00 SOL`, cov.filter((r) => Math.abs(r.c.devSol0 - v) < 0.005));
    rr("2.90–2.99 SOL", cov.filter((r) => r.c.devSol0 >= 2.9 && r.c.devSol0 < 2.995));
  }
}

// ---------- operators' series ----------
{
  const series = new Map<string, Set<string>>(); for (const k of operators) { const [w, amt] = k.split(" "); series.set(amt, (series.get(amt) ?? new Set()).add(w)); }
  if (series.size) {
    log(); log("## Operator series (one exact dev buy, the same early wallets)"); log();
    log("| dev buy (SOL) | coins at that amount | operator wallets | coins they bought in | deployers | real dev win rate, those coins (closed) |"); log("|---|---|---|---|---|---|");
    for (const [amt, ws] of [...series].sort((x, y) => y[1].size - x[1].size || (x[0] < y[0] ? -1 : 1))) {
      const at = rows.filter((r) => r.c.devSol0.toFixed(2) === amt), hit = at.filter((r) => [...ws].some((w) => r.buy.has(w)));
      const c = hit.filter(closed), w = c.filter((r) => r.launch!.status === "win").length;
      log(`| ${amt} | ${at.length} | ${ws.size} | ${hit.length} | ${new Set(hit.map((r) => r.c.deployer)).size} | ${c.length ? `${pc(w / c.length)} (${c.length})` : "–"} |`);
    }
  }
}

// ---------- bundles' true result ----------
log(); log("## Bundles: the dev wallets' result vs the whole bundle's"); log();
log("A bundle's linked wallets are the deployer's money too. Their result here is their Pump-logged net for this coin (tx fees, tips and rent not");
log("included, so the bundle's true result is slightly worse). Counted only where every linked wallet's trades are complete and it holds nothing.");
const B = rows.filter((r) => r.bundled && closed(r));
const settled = B.filter((r) => r.c.buyers.every((b) => !LINKED.has(r.labels.get(b.wallet)!) || (b.outcome && b.outcome.complete && b.outcome.holds === 0 && !b.outcome.moved))
  && [...r.labels].every(([w, l]) => !LINKED.has(l) || r.c.buyers.some((b) => b.wallet === w)));
const whole = (r: Row) => r.launch!.result + r.c.buyers.filter((b) => LINKED.has(r.labels.get(b.wallet)!)).reduce((s, b) => s + (b.outcome?.net ?? 0), 0);
log(`Bundled closed launches: ${B.length}; with every linked wallet settled: ${settled.length}.`);
if (settled.length) {
  log(); log("| | win rate | median result (SOL) | total (SOL) |"); log("|---|---|---|---|");
  const dev = settled.map((r) => r.launch!.result), wh = settled.map(whole);
  log(`| dev wallets only | ${pc(dev.filter((x) => x > 0).length / settled.length)} | ${SOL(med(dev), 3)} | ${SOL(dev.reduce((s, x) => s + x, 0))} |`);
  log(`| dev wallets + linked wallets | ${pc(wh.filter((x) => x > 0).length / settled.length)} | ${SOL(med(wh), 3)} | ${SOL(wh.reduce((s, x) => s + x, 0))} |`);
}

// ---------- the unlinked buyers ----------
log(); log("## The unlinked early buyers"); log();
const seen = new Map<string, { coins: number; deployers: Set<string>; sol: number; slots: number[]; prior?: number }>();
let unlinkedSol = 0;
for (const r of rows) for (const [w, v] of r.buy) {
  const l = r.labels.get(w); if (!l || LINKED.has(l) || v.sol <= 0) continue;
  unlinkedSol += v.sol;
  const s = seen.get(w) ?? { coins: 0, deployers: new Set<string>(), sol: 0, slots: [] };
  s.coins++; s.deployers.add(r.c.deployer); s.sol += v.sol; s.slots.push(v.first.slot - r.c.createSlot);
  const p = r.c.buyers.find((b) => b.wallet === w)?.funding?.prior; if (p !== undefined) s.prior = Math.max(s.prior ?? 0, p);
  seen.set(w, s);
}
const repeat = [...seen].filter(([, s]) => s.coins >= 3 && s.deployers.size >= 3).sort((x, y) => y[1].sol - x[1].sol || (x[0] < y[0] ? -1 : 1));
log(`Wallets that bought early in ≥ 3 coins of ≥ 3 different deployers: **${repeat.length}**, with ${pc(repeat.reduce((s, [, x]) => s + x.sol, 0) / Math.max(1, unlinkedSol))}`
  + ` of the unlinked early SOL. They buy across unrelated deployers' coins, so they would likely buy ours too (evidence, not proof).`);
if (repeat.length) {
  log(); log("| wallet | coins | deployers | SOL bought | median slots after create | prior txs (capped at 20) |"); log("|---|---|---|---|---|---|");
  for (const [w, s] of repeat.slice(0, 10)) log(`| ${short(w)} | ${s.coins} | ${s.deployers.size} | ${SOL(s.sol)} | ${med(s.slots)} | ${s.prior ?? "–"} |`);
}
const checked = rows.flatMap((r) => r.c.buyers.filter((b) => b.funding && !LINKED.has(r.labels.get(b.wallet)!)).map((b) => ({ b, sol: r.buy.get(b.wallet)?.sol ?? 0 })));
const fresh = checked.filter((x) => x.b.funding!.prior < 5);
log(); log(`Checked unlinked buyers: ${checked.length}; **fresh wallets** (< 5 transactions before their buy): ${fresh.length},`
  + ` ${pc(fresh.reduce((s, x) => s + x.sol, 0) / Math.max(1, checked.reduce((s, x) => s + x.sol, 0)))} of their SOL. A fresh wallet buying in the first seconds is typical of a bundle wallet.`);

if (!a["no-report"]) {
  const ts = istStamp();
  mkdirSync("reports", { recursive: true });
  writeFileSync(`reports/early-${ts}.md`, out.join("\n") + "\n");
  console.error(`→ reports/early-${ts}.md`);
}
