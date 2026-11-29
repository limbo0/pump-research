import type { Curve } from "../curve";

/** What a strategy sees at each poll (every ~15 s of a recorded coin). Token amounts are base units (6 decimals). */
export interface TickState {
  t: number;            // seconds since the coin was created
  progress: number;     // curve progress 0..1 with our bag in it — what pump.fun would show
  market: number;       // progress from other traders only (our bag and the original dev's bag excluded)
  peak: number;         // highest `progress` so far
  peakMarket: number;   // highest `market` so far — use this for trailing stops so our own sells don't trigger them
  mcap: number;         // market cap in SOL at `progress`
  bag0: number;         // tokens bought by the dev buy
  held: number;         // tokens still held
  entrySol: number;     // SOL spent on the dev buy
  soldSol: number;      // SOL received from sells so far
  sells: number;        // number of sells so far
  curve: Curve;
  /** SOL received if `tokens` were sold right now (exact curve math, fees included). */
  quote(tokens: number): number;
}

/**
 * A strategy says how many tokens it wants to HOLD after this tick (0..held). The engine sells the difference.
 * Returning a target (not "sell X") keeps strategies stateless and lets `allOf()` combine them: the combined
 * target is the lowest target of its parts.
 */
export interface Strategy {
  id: string;           // unique and stable: family + params, e.g. "ladder(30%,+20,x4)"
  family: string;
  target(s: TickState): number;
}

/** A family = a description + a param grid that expands into concrete strategies. */
export interface Family {
  name: string;
  description: string;
  grid(): Strategy[];
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Combine strategies: hold the minimum any part wants (i.e. obey whichever part wants to sell most). */
export function allOf(id: string, family: string, ...parts: Strategy[]): Strategy {
  return { id, family, target: (s) => Math.min(...parts.map((p) => p.target(s))) };
}

/** Tokens to sell for `sol` net proceeds now (binary search on the exact quote). */
export function tokensFor(s: TickState, sol: number): number {
  if (sol <= 0) return 0;
  if (s.quote(s.held) <= sol) return s.held;
  let lo = 0, hi = s.held;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (s.quote(mid) < sol) lo = mid; else hi = mid; }
  return hi;
}
