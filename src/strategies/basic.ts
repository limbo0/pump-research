// Building blocks. Each returns a concrete Strategy; families in index.ts expand them over param grids.
import { type Strategy, type TickState, pct, tokensFor } from "./types";

/** Hold everything; the engine sells what's left at the end of the window (or just before completion). */
export const holdToEnd = (): Strategy => ({ id: "hold-to-end", family: "baseline", target: (s) => s.held });

/** Sell everything right away (first tick, ~15 s after launch). */
export const sellAtOnce = (): Strategy => ({ id: "sell-immediately", family: "baseline", target: () => 0 });

/**
 * Ladder on curve progress: `weights[i]` of the bag is sold the first time progress reaches `levels[i]`.
 * Uses the peak, so a level that was reached stays done even after our sell pushes the curve back below it.
 */
export function ladder(levels: number[], weights = levels.map(() => 1), family = "ladder"): Strategy {
  const tot = weights.reduce((a, b) => a + b, 0);
  const cum = weights.map((_, i) => weights.slice(0, i + 1).reduce((a, b) => a + b, 0) / tot);
  const w = weights.every((x) => x === weights[0]) ? "" : ` w=${weights.join(":")}`;
  return {
    id: levels.length === 1 ? `all-at ${pct(levels[0])}` : `ladder ${levels.map(pct).join("/")}${w}`, family,
    target: (s) => { let f = 0; for (let i = 0; i < levels.length; i++) if (s.peak >= levels[i]) f = cum[i]; return Math.min(s.held, s.bag0 * (1 - f)); },
  };
}

/** Same as ladder, but levels are market caps in SOL. */
export function mcapLadder(mcaps: number[]): Strategy {
  const inner = ladder(mcaps.map((m) => m), undefined);
  return {
    id: `mcap-ladder ${mcaps.map((m) => `${m}`).join("/")} SOL`, family: "mcap-ladder",
    target: (s) => inner.target({ ...s, peak: s.curve.mcapSol(s.peak) } as TickState),
  };
}

/** Trailing stop: once market progress has reached `arm`, sell everything if it falls `drop` (progress points) below its peak. */
export function trailing(arm: number, drop: number): Strategy {
  return {
    id: `trail arm ${pct(arm)} drop ${Math.round(drop * 100)}pt`, family: "trailing",
    target: (s) => (s.peakMarket >= arm && s.market <= s.peakMarket - drop ? 0 : s.held),
  };
}

/** Stop-loss on bag value: sell everything if the remaining bag is worth less than `ratio` × what it cost (pro rata). */
export function stopLoss(ratio: number): Strategy {
  return {
    id: `stop-loss ${pct(ratio)}`, family: "stop-loss",
    target: (s) => (s.held > 0 && s.quote(s.held) < ratio * s.entrySol * (s.held / s.bag0) ? 0 : s.held),
  };
}

/** Time slices: sell 1/n of the bag every `everyMin` minutes, first slice after `everyMin`. */
export function timeSlices(n: number, everyMin: number): Strategy {
  return {
    id: `time ${n}×${everyMin}min`, family: "time",
    target: (s) => Math.min(s.held, s.bag0 * (1 - Math.min(n, Math.floor(s.t / 60 / everyMin)) / n)),
  };
}

/** Hard deadline: everything sold `min` minutes after launch. */
export function deadline(min: number): Strategy {
  return { id: `deadline ${min}min`, family: "deadline", target: (s) => (s.t >= min * 60 ? 0 : s.held) };
}

/** Free ride: when progress first reaches `at`, sell just enough to get the dev buy back; keep the rest. */
export function recoverCost(at: number): Strategy {
  return {
    id: `recover-cost at ${pct(at)}`, family: "free-ride",
    target: (s) => (s.peak >= at && s.soldSol < s.entrySol * 0.999 ? Math.max(0, s.held - tokensFor(s, s.entrySol - s.soldSol)) : s.held),
  };
}
