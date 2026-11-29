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
import type { CoinRecord } from "./types";

export interface RunResult { sol: number; sells: number; exit: "strategy" | "end-of-window" | "pre-completion"; lastProgress: number }

export function replay(coin: CoinRecord, strat: Strategy, curve: Curve, bag0: number, entrySol: number): RunResult {
  const R0 = curve.r0;
  const pre = coin.samples.filter((x) => x[1] < 1);
  let held = bag0, sol = 0, sells = 0, peak = 0, peakMarket = 0, progress = 0;
  for (const [t, p, devBal] of pre) {
    const market = Math.max(0, p - devBal / R0);
    progress = Math.min(0.999, market + held / R0);
    peak = Math.max(peak, progress); peakMarket = Math.max(peakMarket, market);
    const prog = progress;
    const s: TickState = {
      t, progress: prog, market, peak, peakMarket, mcap: curve.mcapSol(prog), bag0, held, entrySol, soldSol: sol, sells, curve,
      quote: (tokens) => curve.devSellSol(prog, Math.min(tokens, held)),
    };
    const want = Math.max(0, Math.min(held, strat.target(s)));
    if (want < held - 1) {
      sol += curve.devSellSol(progress, held - want); sells++; held = want;
      progress = Math.min(0.999, market + held / R0);
    }
    if (held <= 1) return { sol, sells, exit: "strategy", lastProgress: progress };
  }
  sol += curve.devSellSol(progress, held);
  return { sol, sells: sells + 1, exit: coin.completeAt !== null ? "pre-completion" : "end-of-window", lastProgress: progress };
}

/** Lower bound of creator fees the dev would earn from other traders' volume (|Δ real SOL| between polls × bps). */
export function creatorFeeLowerBound(coin: CoinRecord, curve: Curve, creatorBps = 30): number {
  let vol = 0;
  const s = coin.samples;
  for (let i = 1; i < s.length; i++) vol += Math.abs(curve.realSolAt(s[i][1]) - curve.realSolAt(s[i - 1][1]));
  return (vol * creatorBps) / 10_000;
}
