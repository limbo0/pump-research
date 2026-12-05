// Replays one recorded coin with one strategy.
//
// Counterfactual model: our dev replaces the coin's original dev.
//   market   = observed progress − original dev's balance ÷ 793.1M   (other traders' net position)
//   progress = market + our held ÷ 793.1M                             (the curve as it would be with our bag)
// Other traders are assumed to trade exactly as recorded. They don't react to our sells, which is OPTIMISTIC: real
// buyers see dev sells. Strategies must finish before migration: anything still held is sold at the last sample
// before completion, or at the end of the recorded window.
// SOL counted = sell proceeds + the creator fee on our own sells (it goes to our own creator vault).
import type { Curve } from "./curve";
import type { Strategy, TickState } from "./strategies/types";
import type { CoinRecord, RunFile, Sample } from "./types";

export interface RunResult { sol: number; sells: number; exit: "strategy" | "end-of-window" | "pre-completion"; lastProgress: number }

/**
 * `fillDelay` (polls, default 0): a sell decided at a poll is filled at the price of the poll `fillDelay` later (the last pre-completion sample at most),
 * a pessimistic stand-in for execution time (~15 s per poll). While an order is pending the strategy sees only the tokens not yet ordered.
 */
export function replay(coin: CoinRecord, strat: Strategy, curve: Curve, bag0: number, entrySol: number, fillDelay = 0, ticks: Sample[] = coin.samples): RunResult {
  const R0 = curve.r0;
  const pre = ticks.filter((x) => x[1] < 1);
  let held = bag0, sol = 0, sells = 0, peak = 0, peakMarket = 0, progress = 0;
  const pending: { due: number; tokens: number }[] = []; // ordered, not yet filled (fillDelay > 0 only)
  let ordered = 0;
  for (let k = 0; k < pre.length; k++) {
    const [t, p, devBal] = pre[k];
    const market = Math.max(0, p - devBal / R0);
    progress = Math.min(0.999, market + held / R0);
    while (pending.length && pending[0].due <= k) { // fills at this poll's price
      const o = pending.shift()!;
      sol += curve.devSellSol(progress, o.tokens); sells++; held -= o.tokens; ordered -= o.tokens;
      progress = Math.min(0.999, market + held / R0);
    }
    if (held <= 1) return { sol, sells, exit: "strategy", lastProgress: progress };
    peak = Math.max(peak, progress); peakMarket = Math.max(peakMarket, market);
    const prog = progress, free = held - ordered;
    const s: TickState = {
      // soldSol counts the pending orders at this poll's price (2026-12-05 review: with a fill delay of 2+ polls, recover-cost re-ordered the same
      // sell each poll while the first was pending, and sold about twice what it meant to).
      t, progress: prog, market, peak, peakMarket, mcap: curve.mcapSol(prog), bag0, held: free, entrySol, soldSol: sol + (ordered > 0 ? curve.devSellSol(prog, ordered) : 0), sells, curve,
      quote: (tokens) => curve.devSellSol(prog, Math.min(tokens, free)),
    };
    const want = Math.max(0, Math.min(free, strat.target(s)));
    if (want < free - 1) {
      if (fillDelay > 0) { pending.push({ due: k + fillDelay, tokens: free - want }); ordered += free - want; }
      else {
        sol += curve.devSellSol(progress, held - want); sells++; held = want;
        progress = Math.min(0.999, market + held / R0);
      }
    }
    if (held <= 1) return { sol, sells, exit: "strategy", lastProgress: progress };
  }
  // Orders still pending and anything left are sold at the last pre-completion sample (or the end of the window).
  for (const o of pending) { sol += curve.devSellSol(progress, o.tokens); sells++; held -= o.tokens; progress = Math.min(0.999, progress - o.tokens / R0); }
  if (held <= 1) return { sol, sells, exit: "strategy", lastProgress: progress };
  sol += curve.devSellSol(progress, held);
  return { sol, sells: sells + 1, exit: coin.completeAt !== null ? "pre-completion" : "end-of-window", lastProgress: progress };
}

/**
 * The polls a run made, not only the changes it stored: samples are kept only when progress or the dev's balance changed, but the collector polled
 * the coin on a known schedule (its lanes), and a poll without a change means the state was the same. Between stored samples this inserts a copy of
 * the previous sample at every poll time, up to `untilSec` after create, so time-based plans (sell at 3 s) and fill delays act at the real poll times.
 * Only for runs that record their lanes (fast lane from 2026-12-02); older runs return their samples unchanged.
 */
export function pollTicks(coin: CoinRecord, run: RunFile["run"], plain: boolean, untilSec: number): Sample[] {
  if (!run.fastSec) return coin.samples;
  const fastEnd = (run.fastMin ?? 0) * 60, plainEnd = plain && run.plainSec ? (run.plainMin ?? 0) * 60 : 0;
  const every = (t: number) => (t < fastEnd ? run.fastSec! : t < plainEnd ? run.plainSec! : run.pollSec);
  const out: Sample[] = [];
  const s = coin.samples;
  for (let i = 0; i < s.length; i++) {
    out.push(s[i]);
    if (i + 1 >= s.length) break;
    for (let t = s[i][0] + every(s[i][0]); t < s[i + 1][0] && t < untilSec; t += every(t)) out.push([t, s[i][1], s[i][2]]);
  }
  return out;
}

/** Lower bound of creator fees the dev would earn from other traders' volume (|Δ real SOL| between polls × bps). */
export function creatorFeeLowerBound(coin: CoinRecord, curve: Curve, creatorBps = 30): number {
  let vol = 0;
  const s = coin.samples;
  for (let i = 1; i < s.length; i++) vol += Math.abs(curve.realSolAt(s[i][1]) - curve.realSolAt(s[i - 1][1]));
  return (vol * creatorBps) / 10_000;
}
