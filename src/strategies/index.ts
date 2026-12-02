// Strategy registry. To add a strategy: write a builder in basic.ts (or a new file), add a Family here with its param grid.
// Ids must be unique and stable so results can be compared across backtests (see FINDINGS.md).
import { deadline, holdToEnd, ladder, marketLadder, mcapLadder, multipleLadder, recoverCost, secDeadline, secSlices, sellAtOnce, stopLoss, timeSlices, trailing } from "./basic";
import { type Family, type Strategy, allOf, pct } from "./types";

const range = (start: number, step: number, n: number) => Array.from({ length: n }, (_, i) => +(start + i * step).toFixed(3));
const ladders = (starts: number[], steps: number[], ns: number[]) =>
  starts.flatMap((a) => steps.flatMap((st) => ns.map((n) => range(a, st, n)))).filter((L) => L[L.length - 1] <= 0.95);

export const FAMILIES: Family[] = [
  { name: "baseline", description: "Reference points: sell on the first tick, or hold to the end of the window.",
    grid: () => [sellAtOnce(), holdToEnd()] },
  { name: "single-target", description: "Sell the whole bag the first time curve progress reaches p.",
    grid: () => [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95].map((p) => ladder([p], undefined, "single-target")) },
  { name: "ladder", description: "Sell equal parts as progress reaches each level (start, step, n parts).",
    grid: () => ladders([0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6], [0.05, 0.1, 0.2], [2, 3, 4, 5]).map((L) => ladder(L)) },
  { name: "ladder-weighted", description: "Ladders with front-loaded (sell more early) or back-loaded weights.",
    grid: () => ladders([0.1, 0.2, 0.3], [0.1, 0.2], [3, 4]).flatMap((L) => [
      ladder(L, L.map((_, i) => L.length - i), "ladder-weighted"), ladder(L, L.map((_, i) => i + 1), "ladder-weighted")]) },
  { name: "trailing", description: "Hold until market progress reaches `arm`, then sell all on a drop of d points from the peak.",
    grid: () => [0.05, 0.1, 0.2, 0.3, 0.5].flatMap((a) => [0.02, 0.05, 0.1, 0.2].map((d) => trailing(a, d))) },
  { name: "ladder+trailing", description: "A ladder, with a trailing stop that sells the rest early if the market turns.",
    grid: () => ladders([0.2, 0.3, 0.5], [0.1, 0.2], [3, 4]).flatMap((L) => [0.1, 0.2].flatMap((a) => [0.05, 0.1].map((d) => {
      const l = ladder(L), t = trailing(a, d); return allOf(`${l.id} + ${t.id}`, "ladder+trailing", l, t); }))) },
  { name: "time", description: "Sell 1/n of the bag every m minutes regardless of price.",
    grid: () => [2, 4, 6].flatMap((n) => [1, 2, 5, 10].map((m) => timeSlices(n, m))) },
  { name: "ladder+deadline", description: "A ladder, but anything left is sold at a fixed time after launch.",
    grid: () => ladders([0.2, 0.3, 0.5], [0.1, 0.2], [3, 4]).flatMap((L) => [5, 15, 30, 60].map((m) => {
      const l = ladder(L), d = deadline(m); return allOf(`${l.id} + ${d.id}`, "ladder+deadline", l, d); })) },
  { name: "deadline", description: "Sell everything at a fixed time after launch.",
    grid: () => [1, 2, 5, 10, 20, 30, 60].map((m) => deadline(m)) },
  { name: "free-ride", description: "Recover the dev buy at level p, then ride the rest with a trailing stop or a ladder.",
    grid: () => [0.15, 0.2, 0.3, 0.4].flatMap((p): Strategy[] => {
      const r = recoverCost(p);
      return [
        ...[0.05, 0.1].map((d) => { const t = trailing(p, d); return allOf(`${r.id} + ${t.id}`, "free-ride", r, t); }),
        ...[[0.5, 0.7, 0.9], [0.6, 0.8, 0.95]].filter((L) => L[0] > p).map((L) => { const l = ladder(L); return allOf(`${r.id} + ${l.id}`, "free-ride", r, l); }),
      ];
    }) },
  { name: "mcap-ladder", description: "Ladders on market cap (SOL) instead of progress. Mainnet start ≈ 28 SOL, completion ≈ 411 SOL.",
    grid: () => [[40, 60, 80, 100], [50, 100, 200], [60, 120, 240, 360], [100, 200, 300]].map((m) => mcapLadder(m)) },
  { name: "ladder+stop-loss", description: "A ladder, plus a stop-loss that exits if the remaining bag loses too much value.",
    grid: () => ladders([0.2, 0.3, 0.5], [0.1, 0.2], [3, 4]).flatMap((L) => [0.5, 0.8].map((r) => {
      const l = ladder(L), sl = stopLoss(r); return allOf(`${l.id} + ${sl.id}`, "ladder+stop-loss", l, sl); })) },
  { name: "mkt-single", description: "Bag-relative: sell the whole bag the first time others' net buying reaches +x curve points (independent of our bag size).",
    grid: () => [0.02, 0.03, 0.05, 0.1, 0.15, 0.2, 0.3].map((x) => marketLadder([x])) },
  { name: "mkt-ladder", description: "Bag-relative ladder: sell equal parts as others' net buying reaches each level in curve points (start, step, n parts).",
    grid: () => ladders([0.02, 0.05, 0.1], [0.02, 0.05, 0.1], [2, 3, 4]).map((L) => marketLadder(L)) },
  { name: "value-ladder", description: "Bag-relative ladder on value: sell equal parts when the whole bag would sell for each multiple of the dev buy cost.",
    grid: () => [[1.1], [1.2], [1.3], [1.5], [2], [1.1, 1.2, 1.3], [1.1, 1.25, 1.5], [1.2, 1.5, 2], [1.1, 1.3, 1.6, 2], [1.25, 1.5, 2, 3]].map((m) => multipleLadder(m)) },
  { name: "seconds", description: "Into the bot wave: sell equal parts at fixed seconds after the create, or a bag-relative plan with a deadline in seconds (bots sell a median ~12 s after the create). Meaningful on fast-lane runs (1–2 s samples).",
    grid: () => [
      ...[[3], [5], [10], [20], [2, 5], [3, 8], [3, 10], [3, 6, 10], [2, 5, 10, 15], [5, 10, 20], [3, 10, 30]].map((t) => secSlices(t)),
      ...[0.02, 0.04].flatMap((x) => [10, 20, 30].map((sec) => { const m = marketLadder([x]), d = secDeadline(sec); return allOf(`${m.id} or ${d.id}`, "seconds", m, d); })),
      ...[15, 30].map((sec) => { const m = marketLadder([0.02, 0.04, 0.06]), d = secDeadline(sec); return allOf(`${m.id} or ${d.id}`, "seconds", m, d); }),
    ] },
];

export function allStrategies(): Strategy[] {
  const out = FAMILIES.flatMap((f) => f.grid());
  const seen = new Set<string>();
  for (const s of out) { if (seen.has(s.id)) throw new Error(`duplicate strategy id: ${s.id}`); seen.add(s.id); }
  return out;
}
export { pct };
