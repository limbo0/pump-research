// `npm run curve`: checks src/curve.ts against the SDK on live mainnet parameters, then prints the bag-value table.
import { PUMP_PROGRAM_ID, SOL_LIKE_QUOTE_MINTS, getBuyTokenAmountFromSolAmount, getSellSolAmountFromTokenAmount, newBondingCurve } from "@pump-fun/pump-sdk";
import BN from "bn.js";
import { Curve } from "./curve";
import { fetchPumpParams, hostOf, rpcUrl } from "./rpc";

// The SDK's quote functions take web3.js PublicKeys; reuse the SDK's own instead of importing web3.js.
const NATIVE_MINT = SOL_LIKE_QUOTE_MINTS[1]; // wrapped SOL
const SOME_CREATOR = PUMP_PROGRAM_ID;        // any non-default key

(async () => {
  const { g, fc } = await fetchPumpParams();
  const curve = new Curve({
    initialVirtualSolReserves: g.initialVirtualSolReserves.toString(), initialVirtualTokenReserves: g.initialVirtualTokenReserves.toString(),
    initialRealTokenReserves: g.initialRealTokenReserves.toString(), tokenTotalSupply: g.tokenTotalSupply.toString(),
    feeTiers: fc.feeTiers.map((t) => ({ thresholdLamports: t.marketCapLamportsThreshold.toString(), protocolBps: t.fees.protocolFeeBps.toNumber(), creatorBps: t.fees.creatorFeeBps.toNumber(), lpBps: t.fees.lpFeeBps.toNumber() })),
  });
  console.log(`rpc host ${hostOf(rpcUrl())}; fee tiers: ${fc.feeTiers.map((t) => `≥${Number(t.marketCapLamportsThreshold.toString()) / 1e9} SOL ${t.fees.protocolFeeBps}+${t.fees.creatorFeeBps}+${t.fees.lpFeeBps}`).join("; ")}`);

  // 1) buy: ours vs SDK
  let bad = 0;
  for (const sol of [0.1, 0.5, 1, 2, 5]) {
    const lam = BigInt(Math.round(sol * 1e9));
    const ours = curve.firstBuyTokens(lam);
    const sdkTok = BigInt(getBuyTokenAmountFromSolAmount({ global: g, feeConfig: fc, mintSupply: null, bondingCurve: null, amount: new BN(lam.toString()), quoteMint: NATIVE_MINT }).toString());
    if (ours !== sdkTok) { bad++; console.log(`BUY MISMATCH ${sol} SOL: ours ${ours} sdk ${sdkTok}`); }
  }
  // 2) sell at many progress levels: ours vs SDK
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
      if (ours !== sdkSol) { bad++; if (bad < 5) console.log(`SELL MISMATCH p=${p.toFixed(2)} tokens=${tok}: ours ${ours} sdk ${sdkSol}`); }
    }
  }
  console.log(bad ? `curve.ts DIFFERS from the SDK in ${bad} cases` : "curve.ts matches the SDK exactly (5 buys, 196 sells)");

  // 3) table
  const p0 = Number(bag) / curve.r0;
  console.log(`\n1 SOL dev buy → ${(Number(bag) / 1e6).toLocaleString()} tokens = ${(Number(bag) / Number(curve.supply) * 100).toFixed(2)}% of supply = ${(p0 * 100).toFixed(2)}% progress`);
  console.log("progress  mcap SOL  seller gets (SOL)  dev gets incl. own creator fee (SOL)");
  for (const p of [p0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.999])
    console.log(`${(p * 100).toFixed(1).padStart(7)}%  ${curve.mcapSol(p).toFixed(1).padStart(8)}  ${curve.sellSol(p, Number(bag)).toFixed(3).padStart(17)}  ${curve.devSellSol(p, Number(bag)).toFixed(3).padStart(10)}`);
  process.exit(bad ? 1 : 0);
})();
