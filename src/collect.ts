// Read-only mainnet collector. Never signs or sends anything.
// Discovers new create_v2 coins from Pump's CreateEvent (websocket logsSubscribe on the mint_authority PDA), keeps coins like
// the owner's (SOL-quoted, Mayhem off, no holder reward), and polls each coin's bonding curve + the creator's token balance.
//
//   npm run collect -- --collect-min 180 --follow-min 120 [--poll-sec 15] [--out data/run.json]
//   env: SOLANA_RPC_URL (default public mainnet), SOLANA_WS_URL (default: RPC URL with ws/wss)
import { Connection, PublicKey } from "@solana/web3.js";
import { NATIVE_MINT, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { BorshEventCoder } from "@coral-xyz/anchor";
import { OnlinePumpSdk, PUMP_SDK, pumpIdl } from "@pump-fun/pump-sdk";
import { parseArgs } from "node:util";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { LogsStream, hostOf, rpc, rpcCalls, rpcUrl, sleep, wsUrl } from "./rpc";
import type { CoinRecord, RunFile } from "./types";

const MINT_AUTHORITY = "TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM"; // Pump mint_authority PDA: every create mentions it
const DEFAULT_PUBKEY = PublicKey.default.toBase58();

const { values: a } = parseArgs({ options: {
  "collect-min": { type: "string", default: "180" }, "follow-min": { type: "string", default: "120" },
  "poll-sec": { type: "string", default: "15" }, out: { type: "string" },
}, strict: true });
const COLLECT_S = Number(a["collect-min"]) * 60, FOLLOW_S = Number(a["follow-min"]) * 60, POLL_S = Number(a["poll-sec"]);
const startedAt = Math.floor(Date.now() / 1000);
const OUT = a.out ?? `data/${new Date(startedAt * 1000).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json`;
const now = () => Date.now() / 1000;

async function main() {
  const conn = new Connection(rpcUrl(), "confirmed");
  const sdk = new OnlinePumpSdk(conn);
  const [g, fc] = await Promise.all([sdk.fetchGlobal(), sdk.fetchFeeConfig()]);
  const R0 = Number(g.initialRealTokenReserves.toString());

  const file: RunFile = {
    version: 1,
    run: { startedAt, endedAt: null, collectMin: COLLECT_S / 60, followMin: FOLLOW_S / 60, pollSec: POLL_S, rpcHost: hostOf(rpcUrl()),
      wsGaps: [], wsReconnects: 0, counts: { creates: 0, tracked: 0, mayhem: 0, nonSolQuote: 0, holderReward: 0, noDevBuy: 0 } },
    params: {
      initialVirtualSolReserves: g.initialVirtualSolReserves.toString(),
      initialVirtualTokenReserves: g.initialVirtualTokenReserves.toString(),
      initialRealTokenReserves: g.initialRealTokenReserves.toString(),
      tokenTotalSupply: g.tokenTotalSupply.toString(),
      feeTiers: fc.feeTiers.map((t) => ({ thresholdLamports: t.marketCapLamportsThreshold.toString(),
        protocolBps: t.fees.protocolFeeBps.toNumber(), creatorBps: t.fees.creatorFeeBps.toNumber(), lpBps: t.fees.lpFeeBps.toNumber() })),
    },
    coins: [],
  };
  const coins = new Map<string, CoinRecord>();
  const c = file.run.counts;
  const coder = new BorshEventCoder(pumpIdl as any);

  const stream = new LogsStream(wsUrl(), MINT_AUTHORITY, (v) => {
    if (v.err || now() - startedAt > COLLECT_S) return;
    const events = v.logs.filter((l) => l.startsWith("Program data: ")).map((l) => { try { return coder.decode(l.slice(14)); } catch { return null; } });
    for (const ev of events) {
      if (ev?.name !== "CreateEvent") continue;
      const e: any = ev.data;
      c.creates++;
      const quote = e.quote_mint?.toBase58?.() ?? DEFAULT_PUBKEY;
      if (e.is_mayhem_mode) { c.mayhem++; continue; }
      if (quote !== DEFAULT_PUBKEY && quote !== NATIVE_MINT.toBase58()) { c.nonSolQuote++; continue; }
      if (e.is_holder_reward) { c.holderReward++; continue; }
      const mint: string = e.mint.toBase58(), creator: PublicKey = e.creator;
      const buy: any = events.find((x) => x?.name === "TradeEvent" && (x.data as any).is_buy && (x.data as any).mint.equals(e.mint) && (x.data as any).user.equals(creator))?.data;
      if (!buy) c.noDevBuy++;
      const devTokens0 = buy ? Number(buy.token_amount.toString()) : 0;
      const p0 = buy ? (R0 - Number(buy.real_token_reserves.toString())) / R0 : 0;
      coins.set(mint, {
        sig: v.signature, t0: Number(e.timestamp.toString()), seenAt: Math.round(now()), mint, creator: creator.toBase58(),
        curve: e.bonding_curve.toBase58(), devAta: getAssociatedTokenAddressSync(e.mint, creator, true, e.token_program).toBase58(),
        name: String(e.name).slice(0, 40), symbol: String(e.symbol).slice(0, 16), creatorFeeBps: Number(e.creator_fee_bps?.toString() ?? 0),
        devTokens0, devSol0: buy ? Number(buy.sol_amount.toString()) / 1e9 : 0,
        samples: [[0, +p0.toFixed(5), devTokens0]], peak: p0, peakAt: 0, completeAt: null, done: false,
      });
      c.tracked++;
    }
  });
  stream.start();

  const save = (final = false) => {
    file.run.wsGaps = stream.gaps; file.run.wsReconnects = stream.reconnects;
    if (final) file.run.endedAt = Math.round(now());
    file.coins = [...coins.values()];
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT + ".tmp", JSON.stringify(file)); renameSync(OUT + ".tmp", OUT);
  };
  let stopping = false;
  for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => { if (stopping) return; stopping = true; save(true); console.log(`${sig}: saved ${OUT}`); process.exit(0); });

  console.log(`collector: rpc host ${file.run.rpcHost}, collect ${COLLECT_S / 60} min, follow ${FOLLOW_S / 60} min, poll ${POLL_S} s → ${OUT}`);
  console.log(`fee tiers: ${file.params.feeTiers.map((t) => `≥${Number(t.thresholdLamports) / 1e9} SOL ${t.protocolBps}+${t.creatorBps}+${t.lpBps}`).join("; ")}`);
  let lastLog = 0;
  const hardStop = startedAt + COLLECT_S + FOLLOW_S + 120;
  while (true) {
    const t = now();
    if (t - startedAt > COLLECT_S) stream.stop();
    const live = [...coins.values()].filter((x) => !x.done);
    for (const x of live) if (t - x.t0 > FOLLOW_S) x.done = true;
    const todo = live.filter((x) => !x.done);
    for (let i = 0; i < todo.length; i += 50) {
      const chunk = todo.slice(i, i + 50);
      try {
        const res: any = await rpc("getMultipleAccounts", [chunk.flatMap((x) => [x.curve, x.devAta]), { encoding: "base64", commitment: "confirmed" }]);
        const ts = now();
        chunk.forEach((x, j) => {
          const ca = res.value[2 * j], da = res.value[2 * j + 1];
          if (!ca) return;
          const bc = PUMP_SDK.decodeBondingCurveNullable({ data: Buffer.from(ca.data[0], "base64"), executable: false, lamports: ca.lamports, owner: new PublicKey(ca.owner), rentEpoch: 0 } as any);
          if (!bc) return;
          const prog = bc.complete ? 1 : (R0 - Number(bc.realTokenReserves.toString())) / R0;
          const bal = da ? Number(Buffer.from(da.data[0], "base64").readBigUInt64LE(64)) : 0;
          const rel = Math.round(ts - x.t0), last = x.samples[x.samples.length - 1];
          if (Math.abs(last[1] - prog) > 1e-5 || last[2] !== bal) x.samples.push([rel, +prog.toFixed(5), bal]);
          if (prog > x.peak) { x.peak = prog; x.peakAt = rel; }
          if (bc.complete && x.completeAt === null) { x.completeAt = rel; x.done = true; }
        });
      } catch (e) { console.error(`poll error: ${(e as Error).message}`); }
    }
    if (t - lastLog >= 60) {
      lastLog = t; save();
      const all = [...coins.values()];
      console.log(`${new Date().toISOString().slice(11, 19)} creates=${c.creates} tracked=${c.tracked} live=${all.filter((x) => !x.done).length} complete=${all.filter((x) => x.completeAt !== null).length} mayhem=${c.mayhem} wsReconnects=${stream.reconnects} rpcCalls=${rpcCalls}`);
    }
    const collecting = t - startedAt <= COLLECT_S;
    if ((!collecting && [...coins.values()].every((x) => x.done)) || t > hardStop) break;
    await sleep(Math.max(0, POLL_S * 1000 - (now() - t) * 1000));
  }
  save(true);
  console.log(`done: ${coins.size} coins → ${OUT}`);
  process.exit(0);
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
