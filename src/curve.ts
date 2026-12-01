// Exact Pump bonding-curve math (bigint), mirroring @pump-fun/pump-sdk 4.3.1 for SOL-quoted, non-Mayhem curves:
//   buy:  input = (budget − 1) × 10⁴ ÷ (10⁴ + feeBps);  tokens = input × vT ÷ (vS + input)
//   sell: sol = tokens × vS ÷ (vT + tokens);  net = sol − ceil(sol × protocolBps ÷ 10⁴) − ceil(sol × creatorBps ÷ 10⁴)
//   fee tier: chosen by market cap = vS × supply ÷ vT (lamports) before the trade.
// Parameters come from the snapshot saved in each data file, so a backtest uses the protocol values in force when the data was recorded.
// `npm run curve` checks this module against the SDK on live mainnet parameters.

export interface FeeTierSnap { thresholdLamports: string; protocolBps: number; creatorBps: number; lpBps: number }
export interface CurveParamsSnap {
  initialVirtualSolReserves: string;   // lamports
  initialVirtualTokenReserves: string; // base units (6 decimals)
  initialRealTokenReserves: string;
  tokenTotalSupply: string;
  feeTiers: FeeTierSnap[];
}

export class Curve {
  readonly V0: bigint; readonly T0: bigint; readonly R0: bigint; readonly supply: bigint; readonly k: bigint;
  private tiers: { th: bigint; p: bigint; c: bigint }[];
  constructor(s: CurveParamsSnap) {
    this.V0 = BigInt(s.initialVirtualSolReserves); this.T0 = BigInt(s.initialVirtualTokenReserves);
    this.R0 = BigInt(s.initialRealTokenReserves); this.supply = BigInt(s.tokenTotalSupply);
    this.k = this.V0 * this.T0;
    if (!s.feeTiers.length) throw new Error("no fee tiers in snapshot");
    this.tiers = s.feeTiers.map((t) => ({ th: BigInt(t.thresholdLamports), p: BigInt(t.protocolBps + t.lpBps), c: BigInt(t.creatorBps) }));
  }
  /** Sellable curve tokens as a JS number (for progress arithmetic). */
  get r0(): number { return Number(this.R0); }

  /** Virtual reserves when `progress` (0..1) of the sellable tokens are out of the curve. */
  reservesAt(progress: number): { vT: bigint; vS: bigint } {
    const p = Math.min(Math.max(progress, 0), 1);
    const out = BigInt(Math.round(p * Number(this.R0)));
    const vT = this.T0 - out;
    return { vT, vS: this.k / vT };
  }
  private feeBps(vS: bigint, vT: bigint) {
    const mcap = (vS * this.supply) / vT;
    let t = this.tiers[0];
    if (mcap >= t.th) for (const x of [...this.tiers].reverse()) if (mcap >= x.th) { t = x; break; }
    return t;
  }
  /** Market cap in SOL at `progress`. */
  mcapSol(progress: number): number {
    const { vT, vS } = this.reservesAt(progress);
    return Number((vS * this.supply) / vT) / 1e9;
  }
  /** Spot price in lamports per base unit. */
  spot(progress: number): number { const { vT, vS } = this.reservesAt(progress); return Number(vS) / Number(vT); }

  /** Tokens a first buy of `budgetLamports` (fees included) gets on a fresh curve. */
  firstBuyTokens(budgetLamports: bigint): bigint {
    const vT = this.T0, vS = this.V0, f = this.feeBps(vS, vT);
    const input = ((budgetLamports - 1n) * 10_000n) / (10_000n + f.p + f.c);
    const tokens = (input * vT) / (vS + input);
    return tokens < this.R0 ? tokens : this.R0;
  }
  /** SOL a first buy costs in total (fees included) when it sends `solToCurve` SOL into a fresh curve (the inverse of firstBuyTokens' fee step). */
  firstBuyCost(solToCurve: number): number {
    const f = this.feeBps(this.V0, this.T0);
    return solToCurve * (1 + Number(f.p + f.c) / 10_000);
  }
  /** Selling `tokens` at `progress`: lamports received (after all fees) and the creator-fee part of the fees. */
  sell(progress: number, tokens: bigint): { net: bigint; creatorFee: bigint } {
    if (tokens <= 0n) return { net: 0n, creatorFee: 0n };
    const { vT, vS } = this.reservesAt(progress);
    const sol = (tokens * vS) / (vT + tokens);
    const f = this.feeBps(vS, vT);
    const ceil = (a: bigint) => (a + 9_999n) / 10_000n;
    const creatorFee = ceil(sol * f.c);
    return { net: sol - ceil(sol * f.p) - creatorFee, creatorFee };
  }
  /** Net lamports for selling `tokens` at `progress` (what a seller receives; matches the SDK for coins with a creator). */
  sellLamports(progress: number, tokens: bigint): bigint { return this.sell(progress, tokens).net; }
  /**
   * SOL the DEV ends up with from selling: net proceeds + the creator fee on that sell, which goes to the dev's own
   * creator vault (claimable with collect_creator_fee). This is what the backtest counts.
   */
  devSellSol(progress: number, tokens: number): number {
    const r = this.sell(progress, BigInt(Math.floor(Math.max(0, tokens))));
    return Number(r.net + r.creatorFee) / 1e9;
  }
  sellSol(progress: number, tokens: number): number { return Number(this.sellLamports(progress, BigInt(Math.floor(Math.max(0, tokens))))) / 1e9; }
  /** Curve lamports (real SOL) at `progress` — for volume estimates. */
  realSolAt(progress: number): number { return Number(this.reservesAt(progress).vS - this.V0) / 1e9; }
}
