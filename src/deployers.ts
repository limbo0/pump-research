// `npm run deployers`: what real devs won and lost, from the on-chain ledger (offline, deterministic).
//   npm run deployers -- [ledger files/dirs] [--runs data] [--min-launches 3] [--no-report]
// Default input: data/ledgers (fetch: `npm run fetch-data`; extend: `npm run ledger`). Run files (--runs, file or dir, repeatable) add
// each coin's type, name and launch features. Writes reports/deployers-<UTC ts>.md and data/deployers.json, both rebuilt from the facts every time.
// Facts only: outcomes come from ledger-core.ts `summarize` (balances and Pump event logs); nothing is estimated or simulated here.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { type Features, computeFeatures } from "./features";
import { FAILED_FETCH_MAX, type Launch, type LedgerFile, PUMP_PROGRAM, summarize, tradeNet } from "./ledger-core";
import { readJson } from "./runs";
import type { CoinRecord, RunFile } from "./types";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  runs: { type: "string", multiple: true, default: ["data"] }, "min-launches": { type: "string", default: "3" },
  "no-report": { type: "boolean", default: false },
} });
const MIN_L = Number(a["min-launches"]);
const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];

// Ledgers: one entry per mint (overlapping runs, or a local and a fetched copy): the most recently checked one.
const ledgerFiles = (positionals.length ? positionals : ["data/ledgers"]).flatMap(walk).sort();
const coins = new Map<string, LedgerFile["coins"][number]>();
for (const f of ledgerFiles) {
  const lf = readJson<LedgerFile>(f);
  if (lf.version !== 1 || !Array.isArray(lf.coins)) continue;
  for (const c of lf.coins) { const o = coins.get(c.mint); if (!o || c.checkedAt > o.checkedAt) coins.set(c.mint, c); }
}
if (!coins.size) { console.error("no ledger coins (run `npm run ledger`, or `npm run fetch-data` for the shared ledgers)"); process.exit(1); }

// Run records: coin type, name, completion, features (computed over every recorded coin, like the backtest).
const records = new Map<string, CoinRecord>();
for (const f of a.runs!.flatMap((p) => statSync(p, { throwIfNoEntry: false })?.isDirectory() ? readdirSync(p).filter((x) => /\.json(\.gz)?$/.test(x)).map((x) => join(p, x)) : [p]).sort()) {
  let rf: RunFile; try { rf = readJson<RunFile>(f); } catch { continue; }
  if (rf.version !== 1 || !Array.isArray(rf.coins) || !rf.run) continue;
  for (const c of rf.coins) if (!records.has(c.mint) || (c.samples.length > records.get(c.mint)!.samples.length))
    records.set(c.mint, { ...c, r0: c.r0 ?? Number(rf.params.initialRealTokenReserves) });
}
const features = computeFeatures([...records.values()]);
const SOL_QUOTES = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
const coinType = (c?: CoinRecord) => !c ? "unknown" : c.mayhem ? "mayhem" : c.quoteMint && !SOL_QUOTES.has(c.quoteMint) ? "other quote"
  : c.holderReward ? "holder reward" : "plain SOL";

const launches: (Launch & { type: string; f?: Features; completed: boolean | null })[] = [...coins.values()]
  .map((c) => { const r = records.get(c.mint); return { ...summarize(c), type: coinType(r), f: features.get(c.mint), completed: r ? r.completeAt !== null : null }; })
  .sort((x, y) => x.t0 - y.t0 || (x.mint < y.mint ? -1 : 1));

// ---------- report ----------
const out: string[] = [];
const log = (s = "") => { console.log(s); out.push(s); };
const pc = (x: number, d = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(d)}%` : "–");
const sol = (lamports: number, d = 3) => (Number.isFinite(lamports) ? (lamports / 1e9).toFixed(d) : "–");
const n0 = (x: number | null) => (x !== null && Number.isFinite(x) ? String(x) : "–");
const q = (xs: number[], f: number) => { if (!xs.length) return NaN; const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
const med = (xs: number[]) => q(xs, 0.5);
const short = (addr: string) => `${addr.slice(0, 4)}…${addr.slice(-4)}`;
const closed = (l: Launch) => l.status === "win" || l.status === "loss";
const STATUSES = ["win", "loss", "open", "moved", "no trade", "unresolved", "skipped"] as const;
const iso = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 16) + "Z";

log(`# Real devs: wins and losses (on-chain facts) — ${new Date().toISOString().slice(0, 16)}Z`);
log();
log(`**${launches.length} launches** from ${ledgerFiles.length} ledger file(s); created ${iso(Math.min(...launches.map((l) => l.t0)))} – ${iso(Math.max(...launches.map((l) => l.t0)))};`
  + ` last checked ${iso(Math.min(...launches.map((l) => l.checkedAt)))} – ${iso(Math.max(...launches.map((l) => l.checkedAt)))}.`);
log();
log("Facts only: each launch is the dev wallets' (creator, deployer, the wallet that bought) own transactions for that coin, from finalized transactions");
log("(balances before/after and the Pump program's event logs; signatures in the ledger files). **Result** = the dev wallets' SOL change across them:");
log("create cost, buys, sells, tx fees, tips and token-account rent. Excluded: creator fees (paid into the creator's vault, claimed separately: not yet recorded),");
log("and SOL that a tx sent elsewhere counts as spent. A tx that also moved other coins for the dev (*mixed*) counts only its Pump-logged amounts for this coin.");
log("- **win / loss:** the dev wallets hold none of the coin any more, result > 0 / ≤ 0.");
log("- **open:** the dev still holds some (not valued: no price is assumed). **moved:** tokens left or reached the dev wallets by transfer (outcome unknown without following them).");
log("- **no trade:** the dev wallets never held the coin. **unresolved:** the facts are incomplete (truncated log, non-Pump trade in a mixed tx). **skipped:** quoted in another token.");

log(); log("## Outcomes by coin type"); log();
const types = [...new Set(launches.map((l) => l.type))].sort();
log(`| coin type | launches | ${STATUSES.join(" | ")} | win rate (of win+loss) |`); log(`|---|---|${STATUSES.map(() => "---|").join("")}---|`);
for (const t of [...types, "all"]) {
  const ls = launches.filter((l) => t === "all" || l.type === t), w = ls.filter((l) => l.status === "win").length, c = ls.filter(closed).length;
  log(`| ${t} | ${ls.length} | ${STATUSES.map((s) => ls.filter((l) => l.status === s).length).join(" | ")} | ${pc(w / c)} (${w}/${c}) |`);
}

const C = launches.filter(closed), wins = C.filter((l) => l.status === "win"), losses = C.filter((l) => l.status === "loss");
log(); log("## Closed launches (win + loss): result per launch, SOL"); log();
log("| group | launches | median | mean | 10th pct | 90th pct | total |"); log("|---|---|---|---|---|---|---|");
for (const [name, ls] of [["all closed", C], ["wins", wins], ["losses", losses]] as const) {
  const r = ls.map((l) => l.result);
  log(`| ${name} | ${ls.length} | ${sol(med(r))} | ${sol(r.reduce((s, x) => s + x, 0) / Math.max(1, r.length))} | ${sol(q(r, 0.1))} | ${sol(q(r, 0.9))} | ${sol(r.reduce((s, x) => s + x, 0), 2)} |`);
}

log(); log("## How winners and losers traded (closed launches)"); log();
log("| | wins | losses |"); log("|---|---|---|");
const row = (label: string, fn: (ls: typeof C) => string) => log(`| ${label} | ${fn(wins)} | ${fn(losses)} |`);
row("launches", (ls) => String(ls.length));
row("median dev buy in the create tx (SOL, fees incl.)", (ls) => sol(med(ls.map((l) => l.devBuySol))));
row("bought more after the create tx", (ls) => pc(ls.filter((l) => l.buys > 1 || (l.buys === 1 && l.devBuySol === 0)).length / ls.length));
row("median SOL into Pump buys / out of Pump sells", (ls) => `${sol(med(ls.map((l) => l.solIn)))} / ${sol(med(ls.map((l) => l.solOut)))}`);
row("median first sell (s after create)", (ls) => n0(med(ls.filter((l) => l.firstSellAt !== null).map((l) => l.firstSellAt!))));
row("median time to hold nothing (s after create)", (ls) => n0(med(ls.filter((l) => l.flatAt !== null).map((l) => l.flatAt!))));
row("sold everything in one sell", (ls) => pc(ls.filter((l) => l.sells === 1).length / ls.length));
row("median number of sells", (ls) => n0(med(ls.map((l) => l.sells))));
row("other wallets bought inside the create tx", (ls) => pc(ls.filter((l) => l.createTxOtherBuyers > 0).length / ls.length));
row("sold through a non-Pump program (e.g. AMM)", (ls) => pc(ls.filter((l) => l.otherSwaps > 0).length / ls.length));
row("coin completed on the curve (from the run file)", (ls) => pc(ls.filter((l) => l.completed).length / ls.filter((l) => l.completed !== null).length));
row("median creator fees from the dev's own trades (SOL, not in result)", (ls) => sol(med(ls.map((l) => l.devCreatorFees)), 4));

log(); log("## Win rate by launch feature (closed launches; features from src/features.ts)"); log();
log("Correlations from other people's coins, not causes. Groups under 20 closed launches are noise.");
log("Features marked *hindsight* count coins created after the launch (e.g. copycats of a coin that pumped): a launch rule can't use them.");
const dims: [string, (f: Features) => string][] = [["dev buy", (f) => f.devBuy],
  ["ticker in the previous 60 min (known at launch)", (f) => f.tickerBefore], ["deployer's coins in the previous 60 min (known at launch)", (f) => f.deployerBefore],
  ["ticker reuse ±60 min (*hindsight*)", (f) => f.tickerReuse], ["trend role (*hindsight*)", (f) => f.trendRole],
  ["ticker from the name", (f) => (f.tickerMatch ? "yes" : "no")], ["spam/test name", (f) => (f.spam ? "yes" : "no")], ["deployer's coins in the data (*hindsight*)", (f) => f.deployerCoins],
  ["hour (UTC)", (f) => f.hourUtc], ["theme", (f) => f.theme]];
log(); log("| feature | value | closed | wins | win rate | median result (SOL) |"); log("|---|---|---|---|---|---|");
for (const [dim, fn] of dims) {
  const groups = new Map<string, typeof C>();
  for (const l of C) if (l.f) { const k = fn(l.f); groups.set(k, [...(groups.get(k) ?? []), l]); }
  for (const [k, ls] of [...groups].sort((x, y) => y[1].length - x[1].length || (x[0] < y[0] ? -1 : 1))) {
    const w = ls.filter((l) => l.status === "win").length;
    log(`| ${dim} | ${k} | ${ls.length} | ${w} | ${pc(w / ls.length)} | ${sol(med(ls.map((l) => l.result)))} |`);
  }
}

// ---------- plain SOL: dev buy size and bundles ----------
// Other wallets that bought inside the create tx signed it together with the deployer: a bundle by definition (a fact). A launch without
// them may still be bundled in separate txs (needs the early-buyers data). Others' net buying at the first poll (~11 s) comes from the run
// samples: seen only after launch, it describes what happened and can't choose launches.
{
  const wilson = (k: number, n: number, z = 1.645) => { if (!n) return "–"; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d;
    const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return `${pc(c - h, 0)}–${pc(c + h, 0)}`; };
  const P = C.filter((l) => l.type === "plain SOL" && records.has(l.mint)), solo = (l: Launch) => l.createTxOtherBuyers === 0;
  const devSol = (l: Launch) => records.get(l.mint)!.devSol0;
  const early = (l: Launch) => { const r = records.get(l.mint)!, x = r.samples.find((s) => s[0] > 0); return x ? Math.max(0, x[1] - x[2] / r.r0!) : NaN; };
  const rate = (ls: Launch[]) => { const w = ls.filter((l) => l.status === "win").length; return `${ls.length} | ${ls.length ? pc(w / ls.length) : "–"} (${wilson(w, ls.length)})`; };
  const perSol = (ls: Launch[]) => sol(1e9 * med(ls.filter((l) => l.solIn > 0).map((l) => l.result / l.solIn)), 3);
  log(); log("## Plain SOL: dev buy size and bundles (closed launches)"); log();
  log("Other wallets that bought **inside the create tx** signed it with the deployer: a bundle (fact). \"No co-buyers\" launches may still be bundled in separate txs.");
  log("Win rate with its 90% Wilson interval. Result per SOL spent = result / SOL into the dev's buys (fees incl.), median.");
  log(); log("| real dev buy (SOL) | closed | win rate | with co-buyers in the create tx | no co-buyers: closed | win rate | median result per SOL spent |");
  log("|---|---|---|---|---|---|---|");
  const bands: [string, number, number][] = [["< 0.5", 0, 0.5], ["0.5–2", 0.5, 2], ["2–2.5", 2, 2.5], ["2.5–3", 2.5, 3], ["3–3.5", 3, 3.5], ["3.5–4", 3.5, 4], ["4–5", 4, 5], ["> 5", 5, Infinity], ["2–5 (all)", 2, 5]];
  for (const [lab, lo, hi] of bands) {
    const g = P.filter((l) => devSol(l) > lo && devSol(l) <= hi), n = g.filter(solo);
    log(`| ${lab} | ${rate(g)} | ${pc((g.length - n.length) / Math.max(1, g.length))} | ${rate(n)} | ${perSol(n)} |`);
  }
  const B = P.filter((l) => devSol(l) > 2 && devSol(l) <= 5 && solo(l));
  log(); log("2–5 SOL, no co-buyers in the create tx:"); log();
  log("| group | closed | win rate | median result per SOL spent |"); log("|---|---|---|---|");
  type L = (typeof launches)[number];
  for (const [lab, f] of [["deployer: none in the previous 60 min (known at launch)", (l: L) => l.f?.deployerBefore === "none before"],
    ["deployer: 1+ in the previous 60 min (known at launch)", (l: L) => !!l.f && l.f.deployerBefore !== "none before" && l.f.deployerBefore !== "history unknown"],
    ["others' buying at the first poll < 10 pts (after launch)", (l: L) => early(l) < 0.1],
    ["others' buying at the first poll 10–30 pts (after launch)", (l: L) => early(l) >= 0.1 && early(l) < 0.3],
    ["others' buying at the first poll ≥ 30 pts (after launch)", (l: L) => early(l) >= 0.3]] as const) {
    const g = B.filter(f); log(`| ${lab} | ${rate(g)} | ${perSol(g)} |`);
  }
  // The closest thing to a newcomer: each deployer's first coin in our data, so no repeat operator (and no copy-traders following one) weighs in.
  const firstOf = new Map<string, L>();
  for (const l of launches) if (!firstOf.has(l.deployer)) firstOf.set(l.deployer, l); // launches are sorted by create time
  const firsts = [...firstOf.values()].filter((l) => l.type === "plain SOL" && records.has(l.mint) && l.createTxOtherBuyers === 0);
  log(); log("Each deployer's **first coin in our data**, plain SOL, no co-buyers in the create tx (closest to a newcomer: no operator or its followers weigh in).");
  log("Fast buying = other wallets bought ≥ 10 pts of the curve by the first recorded change (~11 s; after launch, so it can't choose launches).");
  log(); log("| real dev buy (SOL) | first coins | fast buying | closed | win rate | median result per SOL spent |"); log("|---|---|---|---|---|---|");
  const fb = (ls: L[]) => { const k = ls.filter((l) => Number.isFinite(early(l))); return k.length ? pc(k.filter((l) => early(l) >= 0.1).length / k.length, 0) : "–"; };
  for (const [lab, lo, hi] of [["0.5–2", 0.5, 2], ["2–2.5", 2, 2.5], ["2.5–3", 2.5, 3], ["3–3.5", 3, 3.5], ["3.5–4", 3.5, 4], ["4–4.5", 4, 4.5], ["4.5–5", 4.5, 5], ["> 5", 5, Infinity]] as [string, number, number][]) {
    const g = firsts.filter((l) => devSol(l) > lo && devSol(l) <= hi), c = g.filter(closed);
    if (g.length) log(`| ${lab} | ${g.length} | ${fb(g)} | ${rate(c)} | ${perSol(c)} |`);
  }
  const f25 = firsts.filter((l) => devSol(l) > 2 && devSol(l) <= 5), round = (l: L) => Math.abs(devSol(l) - Math.round(devSol(l))) < 0.005;
  for (const [lab, g] of [["2–5, round amount (x.00)", f25.filter(round)], ["2–5, not round", f25.filter((l) => !round(l))],
    ["2–5, fast buying", f25.filter((l) => early(l) >= 0.1)], ["2–5, no fast buying", f25.filter((l) => early(l) < 0.1)]] as [string, L[]][])
    log(`| ${lab} | ${g.length} | ${fb(g)} | ${rate(g.filter(closed))} | ${perSol(g.filter(closed))} |`);
}

// Deployers: the wallet that signed the create.
interface Dep { deployer: string; launches: number; closed: number; wins: number; losses: number; open: number; moved: number; noTrade: number; net: number; median: number; medianBuy: number; medianFirstSell: number | null; coBuyers: number; ls: typeof launches }
const byDep = new Map<string, typeof launches>();
for (const l of launches) byDep.set(l.deployer, [...(byDep.get(l.deployer) ?? []), l]);
const deps: Dep[] = [...byDep].map(([deployer, ls]) => {
  const c = ls.filter(closed), fs = c.filter((l) => l.firstSellAt !== null).map((l) => l.firstSellAt!);
  return { deployer, launches: ls.length, closed: c.length, wins: c.filter((l) => l.status === "win").length, losses: c.filter((l) => l.status === "loss").length,
    open: ls.filter((l) => l.status === "open").length, moved: ls.filter((l) => l.status === "moved").length, noTrade: ls.filter((l) => l.status === "no trade").length,
    net: c.reduce((s, l) => s + l.result, 0), median: med(c.map((l) => l.result)), medianBuy: med(c.map((l) => l.devBuySol)), medianFirstSell: fs.length ? med(fs) : null,
    coBuyers: c.filter((l) => l.createTxOtherBuyers > 0).length / Math.max(1, c.length), ls };
}).sort((x, y) => y.net - x.net || (x.deployer < y.deployer ? -1 : 1));

log(); log(`## Deployers (the wallet that signed the create)`); log();
const repeat = deps.filter((d) => d.closed >= MIN_L);
log(`${deps.length} deployers; ${deps.filter((d) => d.launches > 1).length} launched more than one coin; ${repeat.length} have ≥ ${MIN_L} closed launches.`);
log(`A deployer counts as **successful** here if it is net positive over ≥ ${MIN_L} closed launches (one lucky coin doesn't count).`);
const succ = repeat.filter((d) => d.net > 0);
log(`Successful: **${succ.length} of ${repeat.length}** (${pc(succ.length / repeat.length)}).`);

// What the successful deployers do differently (facts; per launch, over their closed launches). Correlations, not causes: a deployer with
// bundles or a following can do things a new one can't.
{
  const groups: [string, Dep[]][] = [["successful (net > 0)", succ], ["not successful (net ≤ 0)", repeat.filter((d) => d.net <= 0)],
    ["top 10% by net SOL", repeat.slice(0, Math.max(1, Math.round(repeat.length / 10)))]];
  log(); log(`### What successful deployers do (closed launches of deployers with ≥ ${MIN_L} closed; facts, correlations not causes)`); log();
  log("| group | deployers | launches | win rate | median dev buy (SOL) | dev buy 2–5 SOL | median first sell (s) | sold all in one sell | co-buyers in create tx | plain SOL | median launches per deployer | median result per SOL spent |");
  log("|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const [lab, ds] of groups) {
    const L = ds.flatMap((d) => d.ls.filter(closed)), w = L.filter((l) => l.status === "win").length;
    const fsl = L.filter((l) => l.firstSellAt !== null).map((l) => l.firstSellAt!);
    log(`| ${lab} | ${ds.length} | ${L.length} | ${pc(w / Math.max(1, L.length))} | ${sol(med(L.map((l) => l.devBuySol)))} | ${pc(L.filter((l) => l.devBuySol > 2e9 && l.devBuySol <= 5.1e9).length / Math.max(1, L.length))}`
      + ` | ${n0(fsl.length ? med(fsl) : null)} | ${pc(L.filter((l) => l.sells === 1).length / Math.max(1, L.length))} | ${pc(L.filter((l) => l.createTxOtherBuyers > 0).length / Math.max(1, L.length))}`
      + ` | ${pc(L.filter((l) => l.type === "plain SOL").length / Math.max(1, L.length))} | ${med(ds.map((d) => d.launches))} | ${sol(1e9 * med(L.filter((l) => l.solIn > 0).map((l) => l.result / l.solIn)))} |`);
  }
}
const depRow = (d: Dep) => `| ${short(d.deployer)} | ${d.launches} | ${d.wins} / ${d.losses} | ${d.open} / ${d.moved} / ${d.noTrade} | ${pc(d.wins / Math.max(1, d.closed), 0)} | ${sol(d.net)} | ${sol(d.median)} | ${sol(d.medianBuy)} | ${n0(d.medianFirstSell)} | ${pc(d.coBuyers, 0)} |`;
const depHead = "| deployer | launches | wins / losses | open / moved / no trade | win rate | net SOL (closed) | median per launch | median dev buy | median first sell (s) | co-buyers in create tx |\n|---|---|---|---|---|---|---|---|---|---|";
log(); log(`### Most profitable deployers with ≥ ${MIN_L} closed launches`); log(); log(depHead); for (const d of repeat.slice(0, 15)) log(depRow(d));
const least = repeat.slice(15).slice(-10).reverse();
if (least.length) { log(); log(`### Least profitable deployers with ≥ ${MIN_L} closed launches`); log(); log(depHead); for (const d of least) log(depRow(d)); }

const mixed = launches.reduce((s, l) => s + l.mixedTxs, 0), txs = launches.reduce((s, l) => s + l.txs, 0);
log(); log("## Data quality"); log();
log(`${txs} transactions; ${mixed} mixed (only their Pump amounts counted for this coin). Unresolved launches: ${launches.filter((l) => l.status === "unresolved").length}.`);
const fs = launches.filter((l) => l.failedSkipped);
if (fs.length) log(`Failed transactions not fetched (more than ${FAILED_FETCH_MAX} at one check, nearly all other wallets' bots): ${fs.reduce((s, l) => s + l.failedSkipped, 0)}`
  + ` on ${fs.length} launches (${fs.filter((l) => l.status === "win").length} of them wins). A failed tx costs its payer only the fee: these launches' results leave out`
  + " the fees of any dev-paid ones among them.");
// Self-check of the one formula used for mixed txs (tradeNet): in clean txs with a single dev trade sent straight to Pump (no router or bot
// program at the top level), the exact wallet change can only be lower than tradeNet − tx fee (tips, rent), never higher, except for rent that
// closed accounts gave back (the dev's token account when it sold everything, Pump's volume accumulator, an empty wrapped-SOL account).
// `closed` (lamports of accounts the tx emptied) is recorded from 2026-12-01: there the gap minus it must be ≤ 0. Older txs lack it, so their
// positive gaps are shown with their largest size (one or two accounts' rent is ~0.0015–0.003 SOL). A larger gap would mean the formula
// misses something (e.g. cashback). Router txs are left out: a router can take its own fee or have a sponsor pay the tx fee.
const known: number[] = [], unknown: number[] = [];
for (const c of coins.values()) {
  const W = new Set(c.wallets);
  for (const t of c.txs) {
    const tr = t.ev.filter((e): e is Extract<typeof e, { e: "trade" }> => e.e === "trade" && W.has(e.user));
    if (t.err || t.otherMints || tr.length !== 1 || t.programs.some((p) => p !== PUMP_PROGRAM)) continue;
    const gap = Object.values(t.sol).reduce((s, x) => s + x, 0) + (W.has(t.payer) ? t.fee : 0) - tradeNet(tr[0]);
    if (t.closed === undefined) unknown.push(gap); else known.push(gap - t.closed);
  }
}
const gaps = [...known, ...unknown], above = (g: number[]) => g.filter((x) => x > 0);
log(`Formula check (clean txs with one dev trade, sent straight to Pump: exact wallet change + tx fee − Pump-logged net, minus rent of closed accounts): ${gaps.length} txs,`
  + ` ${gaps.filter((g) => g === 0).length} exactly 0, median ${sol(med(gaps), 6)} SOL (tips, account rent).`
  + ` Closes recorded: ${known.length} txs, ${above(known).length} above 0 (must be 0).`
  + (unknown.length ? ` Closes not recorded (fetched before 2026-12-01): ${unknown.length} txs, ${above(unknown).length} above 0,`
    + (above(unknown).length ? ` largest ${sol(Math.max(...unknown), 6)} SOL (must be no more than the rent of the few accounts a sell can close, ~0.003 SOL).` : "") : ""));
for (const l of launches.filter((x) => x.status === "unresolved").slice(0, 10)) log(`- ${short(l.mint)}: ${l.reason}`);

if (!a["no-report"]) {
  const ts = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
  mkdirSync("reports", { recursive: true });
  writeFileSync(`reports/deployers-${ts}.md`, out.join("\n") + "\n");
  mkdirSync("data", { recursive: true });
  writeFileSync("data/deployers.json", JSON.stringify({ builtAt: new Date().toISOString(), launches: launches.map(({ f, ...l }) => l), deployers: deps }, null, 1));
  console.error(`→ reports/deployers-${ts}.md, data/deployers.json`);
}
