// Compares src/curve.ts with @pump-fun/pump-sdk on given Global + FeeConfig accounts: 5 buys and 196 sells must match to the lamport.
// Used live by `npm run curve` (fresh mainnet accounts) and offline by `npm run check` (accounts snapshot in test/fixtures).
import { PUMP_PROGRAM_ID, SOL_LIKE_QUOTE_MINTS, getBuyTokenAmountFromSolAmount, getSellSolAmountFromTokenAmount, newBondingCurve } from "@pump-fun/pump-sdk";
import BN from "bn.js";
import { Curve } from "./curve";
import type { fetchPumpParams } from "./rpc";

// The SDK's quote functions take web3.js PublicKeys; reuse the SDK's own instead of importing web3.js.
const NATIVE_MINT = SOL_LIKE_QUOTE_MINTS[1]; // wrapped SOL
const SOME_CREATOR = PUMP_PROGRAM_ID;        // any non-default key

export type PumpParams = Awaited<ReturnType<typeof fetchPumpParams>>;

export function curveFromParams({ g, fc }: PumpParams): Curve {
  return new Curve({
    initialVirtualSolReserves: g.initialVirtualSolReserves.toString(), initialVirtualTokenReserves: g.initialVirtualTokenReserves.toString(),
    initialRealTokenReserves: g.initialRealTokenReserves.toString(), tokenTotalSupply: g.tokenTotalSupply.toString(),
    feeTiers: fc.feeTiers.map((t) => ({ thresholdLamports: t.marketCapLamportsThreshold.toString(), protocolBps: t.fees.protocolFeeBps.toNumber(), creatorBps: t.fees.creatorFeeBps.toNumber(), lpBps: t.fees.lpFeeBps.toNumber() })),
  });
}

/** Returns the mismatches (empty = curve.ts matches the SDK exactly) and how many cases were compared. */
export function compareWithSdk({ g, fc }: PumpParams): { mismatches: string[]; buys: number; sells: number } {
  const curve = curveFromParams({ g, fc });
  const mismatches: string[] = [];
  let buys = 0, sells = 0;
  for (const sol of [0.1, 0.5, 1, 2, 5]) {
    const lam = BigInt(Math.round(sol * 1e9));
    const ours = curve.firstBuyTokens(lam);
    const sdkTok = BigInt(getBuyTokenAmountFromSolAmount({ global: g, feeConfig: fc, mintSupply: null, bondingCurve: null, amount: new BN(lam.toString()), quoteMint: NATIVE_MINT }).toString());
    buys++;
    if (ours !== sdkTok) mismatches.push(`BUY ${sol} SOL: ours ${ours} sdk ${sdkTok}`);
  }
  const bag = curve.firstBuyTokens(1_000_000_000n);
  for (let p = 0.02; p < 1; p += 0.01) {
    const { vT, vS } = curve.reservesAt(p);
    const bc = newBondingCurve(g, NATIVE_MINT);
    bc.creator = SOME_CREATOR; // real coins have a creator; with the default key the SDK skips the creator fee
    bc.virtualTokenReserves = new BN(vT.toString()); bc.virtualQuoteReserves = new BN(vS.toString());
    bc.realTokenReserves = new BN((curve.R0 - (curve.T0 - vT)).toString()); bc.realQuoteReserves = new BN((vS - curve.V0).toString());
    for (const tok of [bag / 7n, bag]) {
      const sdkSol = BigInt(getSellSolAmountFromTokenAmount({ global: g, feeConfig: fc, mintSupply: g.tokenTotalSupply, bondingCurve: bc, amount: new BN(tok.toString()) }).toString());
      const ours = curve.sellLamports(p, tok);
      sells++;
      if (ours !== sdkSol) mismatches.push(`SELL p=${p.toFixed(2)} tokens=${tok}: ours ${ours} sdk ${sdkSol}`);
    }
  }
  return { mismatches, buys, sells };
}
