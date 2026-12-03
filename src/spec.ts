// The launch spec (2026-12-02/03), shared by `plan` (scored on facts) and shadow mode (watched live), so both use the same definition:
// launch tool (Axiom by default), a round dev buy (x.00) above 2 and up to 5 SOL; the trigger is the other (unlinked) wallets' net buying in curve points.
import { type EarlyCoin, LINKED, labelBuyers } from "./early-core";
import { toolOf } from "./features";

export const SPEC_TOOL = "Axiom (j7m.io)";
export const isRound = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
/** Dev buy and launch tool of the spec (bundles and linked buyers are checked separately: they need the create tx / the early facts). */
export const isSpecLaunch = (devSol0: number, uri: string | undefined, tool = SPEC_TOOL) =>
  devSol0 > 2 && devSol0 <= 5 && isRound(devSol0) && (tool === "any" || toolOf(uri) === tool); // "any": every tool (the regression's fixture coins lack URIs)

/** The linked early buyers (labels from the facts) and the unlinked wallets' net buying (curve points) after each of their trades: [seconds after create, net]
 * (block times, whole seconds); `slots` is the same path by slot (~0.4 s), for timing finer than a second. */
export function unlinkedPath(c: EarlyCoin, operators?: Set<string>): { linked: Set<string>; path: [number, number][]; slots: [number, number][] } {
  const labels = labelBuyers(c, operators), W = new Set(c.wallets);
  const linked = new Set([...labels].filter(([, l]) => LINKED.has(l)).map(([w]) => w));
  let net = 0; const path: [number, number][] = [], slots: [number, number][] = [];
  for (const t of c.trades) { if (W.has(t.user) || linked.has(t.user)) continue; net += t.buy ? t.tok : -t.tok; path.push([t.t, net / c.r0]); slots.push([t.slot, net / c.r0]); }
  return { linked, path, slots };
}
/** The unlinked net buying at second T (the last value at or before it). */
export const netAt = (path: [number, number][], T: number) => { let n = 0; for (const [t, v] of path) { if (t > T) break; n = v; } return n; };
