// Risk of the launch plan, replayed on on-chain facts (2026-12-03). Pure: no RPC, no clock; `plan.ts` prints the tables.
//
// For one coin of the spec, our dev takes the place of the real one: we buy what it bought in the create tx (same tokens, same cost: the Pump trade
// event's SOL + fee + creator fee), every other wallet's trade stays as it was, and we sell the whole bag `k` slots after the trigger's slot (or at
// --sec seconds if the trigger didn't come). Up to our sell, the others' trades are the ones they really made after seeing the same create and the
// same dev buy, so the replay is close; nothing after our sell matters. The curve state at our sell = our tokens + the others' net tokens bought
// (constant product: the state depends only on tokens out), priced with the exact curve math of `curve.ts` on the run's own parameters.
// Within the landing slot we don't know our position, so the worse of landing first (before that slot's trades) or last is used.
// The result is an estimate built from facts (labelled so in the report); creator fees (claimable by us) are kept apart and not counted.
import { Curve } from "./curve";
import type { EarlyCoin } from "./early-core";
import { type LedgerCoin, type LedgerEvent, tradeNet } from "./ledger-core";

export const SLOT_SEC = 0.4;

/** The dev's buy inside the create tx (the real dev's tokens and total cost), or undefined if the facts lack it. */
export function devCreateBuy(c: EarlyCoin): { tok: bigint; cost: bigint; cfee: bigint } | undefined {
  const W = new Set(c.wallets), b = c.trades.filter((t) => t.sig === c.createSig && t.buy && W.has(t.user));
  if (!b.length) return undefined;
  return { tok: b.reduce((s, t) => s + BigInt(t.tok), 0n), cost: b.reduce((s, t) => s + BigInt(t.sol + t.fee + t.cfee), 0n), cfee: b.reduce((s, t) => s + BigInt(t.cfee), 0n) };
}

/** The other (non-dev, non-linked) wallets' net tokens bought from the curve before slot `S` (landing first in it) and through slot `S` (landing last). */
export function othersNet(c: EarlyCoin, linked: Set<string>, S: number): { first: bigint; last: bigint; cfee: bigint } {
  const W = new Set(c.wallets); let first = 0n, last = 0n, cfee = 0n;
  for (const t of c.trades) {
    if (t.slot > S || W.has(t.user) || linked.has(t.user)) continue;
    const d = t.buy ? BigInt(t.tok) : -BigInt(t.tok);
    last += d; if (t.slot < S) { first += d; cfee += BigInt(t.cfee); }
  }
  return { first, last, cfee };
}

export interface Replay {
  fired: boolean; sellSlot: number; sellSec: number; // sell slot and its time after the create (slots × 0.4 s)
  others: bigint; negClamped: boolean;                // others' net tokens at the sell (the worse of first/last), clamped at 0
  cost: bigint; proceeds: bigint;                     // lamports: our buy (fees included) and our sell's net (after protocol and creator fee)
  trade: bigint;                                      // proceeds − cost (before launch overhead)
  creatorFees: bigint;                                // claimable by us: the creator fee on our own buy and sell + on the others' trades before our sell
}

/**
 * Our launch replayed on one coin: the trigger slot (`fireSlot`, undefined = didn't fire within `sec`), a landing delay of `k` slots.
 * `undefined` when the facts can't support it (no dev buy, or the coin's early window doesn't cover the sell).
 */
export function replay(c: EarlyCoin, curve: Curve, linked: Set<string>, fireSlot: number | undefined, k: number, sec: number): Replay | undefined {
  const buy = devCreateBuy(c);
  if (!buy || buy.tok <= 0n) return undefined;
  const sellSlot = (fireSlot ?? c.createSlot + Math.round(sec / SLOT_SEC)) + k, sellSec = (sellSlot - c.createSlot) * SLOT_SEC;
  if (c.coveredSec < Math.ceil(sellSec)) return undefined;
  const n = othersNet(c, linked, sellSlot), worse = n.first < n.last ? n.first : n.last;
  const others = worse < 0n ? 0n : worse; // others can't hold more than they bought; below 0 = tokens that reached them another way (not in ours)
  const s = curve.sell(Number(buy.tok + others) / curve.r0, buy.tok);
  return { fired: fireSlot !== undefined, sellSlot, sellSec, others, negClamped: worse < 0n, cost: buy.cost, proceeds: s.net,
    trade: s.net - buy.cost, creatorFees: buy.cfee + s.creatorFee + n.cfee };
}

/** A real dev's launch overhead (lamports): its exact SOL result minus its Pump trades' SOL (create rent, tx fees, priority fees, tips, rent back). */
export const overhead = (l: { result: number; solIn: number; solOut: number }) => l.result - (l.solOut - l.solIn);

/** The model check: every dev-wallet sell in the window, priced from the curve state rebuilt from all earlier trades (tokens out = every trade's net
 * before it, the dev's own included), vs what the sell really returned (its Pump event: SOL − fee − creator fee). Lamports; `cost` = the dev's buy. */
export function replaySells(c: EarlyCoin, curve: Curve): { predicted: bigint; actual: bigint; cost: bigint }[] {
  const W = new Set(c.wallets), buy = devCreateBuy(c);
  if (!buy) return [];
  const out: { predicted: bigint; actual: bigint; cost: bigint }[] = [];
  let sold = 0n; // tokens out of the curve before the current trade
  for (const t of c.trades) {
    if (W.has(t.user) && !t.buy) out.push({ predicted: curve.sell(Number(sold) / curve.r0, BigInt(t.tok)).net, actual: BigInt(t.sol - t.fee - t.cfee), cost: buy.cost });
    sold += t.buy ? BigInt(t.tok) : -BigInt(t.tok);
  }
  return out;
}

/** Execution facts around a real dev's first sell: other wallets' sells earlier in the same slot (ahead of it), and a sandwich (one wallet sold
 * just before it and bought after it in the same slot). Trade order within a slot is the chain order of the early facts. */
export function sellRace(c: EarlyCoin): { ahead: number; sandwich: boolean } | undefined {
  const W = new Set(c.wallets), k = c.trades.findIndex((t) => W.has(t.user) && !t.buy);
  if (k < 0) return undefined;
  const S = c.trades[k].slot, same = c.trades.map((t, i) => ({ t, i })).filter(({ t }) => t.slot === S && !W.has(t.user));
  const before = same.filter(({ i }) => i < k), after = same.filter(({ i }) => i > k);
  const sellers = new Set(before.filter(({ t }) => !t.buy).map(({ t }) => t.user));
  return { ahead: sellers.size, sandwich: after.some(({ t }) => t.buy && sellers.has(t.user)) };
}

/** Failed transactions a dev wallet paid for between the create and its first successful sell (most likely sell attempts that didn't land). */
export function failedBeforeSell(lc: LedgerCoin): { failed: number; firstFailedToSell?: number } | undefined {
  const W = new Set(lc.wallets);
  const sell = lc.txs.find((t) => !t.err && t.ev.some((e) => e.e === "trade" && !e.buy && W.has(e.user)));
  if (!sell) return undefined;
  const f = lc.txs.filter((t) => t.err && W.has(t.payer) && t.slot <= sell.slot && t.sig !== lc.createSig);
  return { failed: f.length, ...(f.length ? { firstFailedToSell: sell.time - f[0].time } : {}) };
}

/** Bankroll over `n` launches of `stake` SOL each, resampling per-SOL results (seeded, so reports repeat). */
export function bankroll(draw: (rnd: () => number) => number, n: number, stake: number, reps = 4000, seed = 1) {
  let s = seed; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 2147483648; // exact mod 2^31 (2026-12-05 review: the float product lost low bits)
  const totals: number[] = [], dds: number[] = [];
  for (let r = 0; r < reps; r++) {
    let tot = 0, peak = 0, dd = 0;
    for (let i = 0; i < n; i++) { tot += stake * draw(rnd); peak = Math.max(peak, tot); dd = Math.max(dd, peak - tot); }
    totals.push(tot); dds.push(dd);
  }
  totals.sort((x, y) => x - y); dds.sort((x, y) => x - y);
  const at = (v: number[], p: number) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  return { pLoss: totals.filter((t) => t <= 0).length / reps, p5: at(totals, 0.05), median: at(totals, 0.5), dd95: at(dds, 0.95) };
}

/** Where a launch's overhead is paid, per clean transaction of the dev wallets (2026-12-04): what the dev wallets' SOL changed by beyond their Pump trades,
 * the tx fee left out (lamports; negative = paid). Txs with a dev buy and a dev sell, other mints, cut logs or failures are skipped. The create tx's
 * extra holds the create rent and whatever the launch tool charges with it; a sell's extra holds a router's fee and tips. Facts. */
export function txOverhead(lc: LedgerCoin): { kind: "create" | "buy" | "sell"; vol: number; extra: number; programs: string[] }[] {
  const W = new Set(lc.wallets), out: { kind: "create" | "buy" | "sell"; vol: number; extra: number; programs: string[] }[] = [];
  for (const t of lc.txs) {
    if (t.err || t.otherMints || t.truncated) continue;
    const dt = t.ev.filter((e): e is Extract<LedgerEvent, { e: "trade" }> => e.e === "trade" && W.has(e.user));
    if (!dt.length || (dt.some((e) => e.buy) && dt.some((e) => !e.buy))) continue;
    const chg = Object.entries(t.sol).filter(([w]) => W.has(w)).reduce((s, [, v]) => s + v, 0), net = dt.reduce((s, e) => s + tradeNet(e), 0);
    out.push({ kind: t.sig === lc.createSig ? "create" : dt[0].buy ? "buy" : "sell", vol: dt.reduce((s, e) => s + e.sol, 0),
      extra: chg - net + (W.has(t.payer) ? t.fee : 0), programs: t.programs });
  }
  return out;
}
