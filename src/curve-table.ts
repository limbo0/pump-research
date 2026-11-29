// `npm run curve`: checks src/curve.ts against the SDK on live mainnet parameters, then prints the bag-value table.
// (`npm run check` runs the same comparison offline on the accounts snapshot in test/fixtures/pump-accounts.json.)
import { compareWithSdk, curveFromParams } from "./curve-sdk";
import { fetchPumpParams, hostOf, rpcUrl } from "./rpc";

(async () => {
  const params = await fetchPumpParams();
  const { fc } = params;
  const curve = curveFromParams(params);
  console.log(`rpc host ${hostOf(rpcUrl())}; fee tiers: ${fc.feeTiers.map((t) => `≥${Number(t.marketCapLamportsThreshold.toString()) / 1e9} SOL ${t.fees.protocolFeeBps}+${t.fees.creatorFeeBps}+${t.fees.lpFeeBps}`).join("; ")}`);

  const { mismatches, buys, sells } = compareWithSdk(params);
  for (const m of mismatches.slice(0, 5)) console.log(`MISMATCH ${m}`);
  console.log(mismatches.length ? `curve.ts DIFFERS from the SDK in ${mismatches.length} cases` : `curve.ts matches the SDK exactly (${buys} buys, ${sells} sells)`);

  const bag = curve.firstBuyTokens(1_000_000_000n);
  const p0 = Number(bag) / curve.r0;
  console.log(`\n1 SOL dev buy → ${(Number(bag) / 1e6).toLocaleString("en-US")} tokens = ${(Number(bag) / Number(curve.supply) * 100).toFixed(2)}% of supply = ${(p0 * 100).toFixed(2)}% progress`);
  console.log("progress  mcap SOL  seller gets (SOL)  dev gets incl. own creator fee (SOL)");
  for (const p of [p0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.999])
    console.log(`${(p * 100).toFixed(1).padStart(7)}%  ${curve.mcapSol(p).toFixed(1).padStart(8)}  ${curve.sellSol(p, Number(bag)).toFixed(3).padStart(17)}  ${curve.devSellSol(p, Number(bag)).toFixed(3).padStart(10)}`);
  process.exit(mismatches.length ? 1 : 0);
})();
