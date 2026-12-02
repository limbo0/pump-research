// Read-only mainnet collector. Never signs or sends anything.
// Discovers every new Pump coin from its CreateEvent (websocket logsSubscribe on the mint_authority PDA), of every type (Mayhem,
// any quote mint, holder reward, cashback), and polls each coin's bonding curve + the creator's token balance.
//
//   npm run collect -- --collect-min 180 --follow-min 120 [--poll-sec 15] [--fast-sec 1] [--fast-min 2] [--plain-sec 5] [--plain-min 30] [--no-budget] [--out data/run.json]
// Fast lane: coins younger than --fast-min minutes are polled every --fast-sec seconds (the first seconds decide most outcomes); the --poll-sec loop
// takes them over after that. --fast-sec 0 turns it off. ~17 creates/min → ~34 coins in the lane → one getMultipleAccounts per second.
// Plain lane (2026-12-02, owner: "change the sampling from 15 sec to faster"): plain SOL coins (the owner's type, the only ones scored) are polled
// every --plain-sec seconds until --plain-min minutes old (~5 creates/min → ~140 coins → 3 calls per 5 s); every other coin every --poll-sec.
// Lanes: fast 1 s (all types, < 2 min) → plain 5 s (plain SOL, < 30 min) → 15 s. ~60k requests per 5-hour run (was ~40k with 2 s / 15 s).
// Credits: applyBudgets("collect") as in the bulk jobs (--no-budget to skip): an endpoint over its budget gets no more polls, the others take them.
//   env: SOLANA_RPC_URL (default public mainnet), SOLANA_WS_URL (default: RPC URL with ws/wss)
import { BorshEventCoder } from "@coral-xyz/anchor";
import { PUMP_SDK, pumpIdl } from "@pump-fun/pump-sdk";
import { parseArgs } from "node:util";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { LogsStream, fetchPumpParams, mapLimit, poolSummary, publicOnly, rpc, rpcCalls, rpcHosts, rpcUrls, sdkInfo, sleep, wsUrls } from "./rpc";
import { ataOf } from "./pda";
import type { CoinRecord, RunFile } from "./types";
import { istClock } from "./time";
import { applyBudgets } from "./rpc-usage";
import { coinType } from "./launches";

const MINT_AUTHORITY = "TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM"; // Pump mint_authority PDA: every create mentions it
const DEFAULT_PUBKEY = "11111111111111111111111111111111";
const NATIVE_MINT = "So11111111111111111111111111111111111111112";

const { values: a } = parseArgs({ options: {
  "collect-min": { type: "string", default: "180" }, "follow-min": { type: "string", default: "120" },
  "poll-sec": { type: "string", default: "15" }, "fast-sec": { type: "string", default: "1" }, "fast-min": { type: "string", default: "2" },
  "plain-sec": { type: "string", default: "5" }, "plain-min": { type: "string", default: "30" }, "no-budget": { type: "boolean", default: false }, out: { type: "string" },
}, strict: true });
const COLLECT_S = Number(a["collect-min"]) * 60, FOLLOW_S = Number(a["follow-min"]) * 60, POLL_S = Number(a["poll-sec"]);
const FAST_S = Number(a["fast-sec"]), FAST_WIN = FAST_S > 0 ? Number(a["fast-min"]) * 60 : 0; // fast lane: poll interval, and for how long after create
const PLAIN_S = Number(a["plain-sec"]), PLAIN_WIN = PLAIN_S > 0 ? Number(a["plain-min"]) * 60 : 0; // plain lane: plain SOL coins, until this age
const POLL_CONC = publicOnly() ? 2 : 4 * rpcUrls().length; // getMultipleAccounts requests in flight at once during a poll
const startedAt = Math.floor(Date.now() / 1000);
const OUT = a.out ?? `data/${new Date(startedAt * 1000).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json`;
const now = () => Date.now() / 1000;

async function main() {
  if (!a["no-budget"] && !publicOnly()) await applyBudgets("collect"); // Helius credits / Alchemy CU: keep the collector inside its share
  const { g, fc } = await fetchPumpParams();
  const R0 = Number(g.initialRealTokenReserves.toString());

  const file: RunFile = {
    version: 1,
    run: { startedAt, endedAt: null, collectMin: COLLECT_S / 60, followMin: FOLLOW_S / 60, pollSec: POLL_S, ...(FAST_WIN ? { fastSec: FAST_S, fastMin: FAST_WIN / 60 } : {}), ...(PLAIN_WIN ? { plainSec: PLAIN_S, plainMin: PLAIN_WIN / 60 } : {}), rpcHost: rpcHosts(),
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

  const onLogs = async (v: { signature: string; err: unknown; logs: string[] }) => {
    if (v.err || now() - startedAt > COLLECT_S) return;
    const events = v.logs.filter((l) => l.startsWith("Program data: ")).map((l) => { try { return coder.decode(l.slice(14)); } catch { return null; } });
    for (const ev of events) {
      if (ev?.name !== "CreateEvent") continue;
      const e: any = ev.data;
      c.creates++;
      // Every coin type is tracked. The counts keep the old precedence (Mayhem, then other quote, then holder reward).
      const quote: string = e.quote_mint?.toBase58?.() ?? DEFAULT_PUBKEY;
      const solQuoted = quote === DEFAULT_PUBKEY || quote === NATIVE_MINT;
      if (e.is_mayhem_mode) c.mayhem++;
      else if (!solQuoted) c.nonSolQuote++;
      else if (e.is_holder_reward) c.holderReward++;
      // `deployer` signs the create. Usually it is the creator, but for holder-reward coins (and some other-quote coins) the creator is
      // another wallet and the deployer does the buy. The "dev" we follow is whichever of the two bought in the create tx.
      const mint: string = e.mint.toBase58(), creator: string = e.creator.toBase58(), deployer: string = e.user?.toBase58?.() ?? creator;
      if (coins.has(mint)) continue;
      const buyBy = (w: string) => events.find((x) => x?.name === "TradeEvent" && (x.data as any).is_buy && (x.data as any).mint.toBase58() === mint && (x.data as any).user.toBase58() === w)?.data;
      const buy: any = buyBy(creator) ?? (deployer !== creator ? buyBy(deployer) : undefined);
      const devWallet: string = buy ? buy.user.toBase58() : creator;
      if (!buy) c.noDevBuy++;
      // Each coin's own starting reserves (Mayhem coins can differ from Global); fall back to Global if the event lacks them.
      const r0 = Number(e.real_token_reserves?.toString() ?? 0) || R0;
      const devTokens0 = buy ? Number(buy.token_amount.toString()) : 0;
      const p0 = buy ? (r0 - Number(buy.real_token_reserves.toString())) / r0 : 0;
      const seenAt = Math.round(now());
      const tokenProgram: string = e.token_program.toBase58();
      const devAta = await ataOf(devWallet, mint, tokenProgram);
      coins.set(mint, {
        sig: v.signature, t0: Number(e.timestamp.toString()), seenAt, mint, creator, deployer, devWallet,
        curve: e.bonding_curve.toBase58(), devAta,
        name: String(e.name).slice(0, 40), symbol: String(e.symbol).slice(0, 16), creatorFeeBps: Number(e.creator_fee_bps?.toString() ?? 0),
        devTokens0, devSol0: buy && solQuoted ? Number(buy.sol_amount.toString()) / 1e9 : 0,
        mayhem: !!e.is_mayhem_mode, quoteMint: quote, holderReward: !!e.is_holder_reward, cashback: !!e.is_cashback_enabled,
        tokenProgram, depth: Number(e.depth ?? 0), uri: String(e.uri ?? "").slice(0, 200), r0,
        supply: Number(e.token_total_supply?.toString() ?? 0), devQuote0: buy ? Number((solQuoted ? buy.sol_amount : buy.quote_amount ?? buy.sol_amount).toString()) : 0,
        samples: [[0, +p0.toFixed(5), devTokens0]], peak: p0, peakAt: 0, completeAt: null, done: false,
      });
      c.tracked++;
    }
  };
  const stream = new LogsStream(wsUrls(), MINT_AUTHORITY, (v) => { onLogs(v).catch((e) => console.error(`create decode error: ${(e as Error).message}`)); });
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

  console.log(`collector: rpc ${file.run.rpcHost} (websocket on ${stream.connections}, polls ${POLL_CONC} requests at a time), collect ${COLLECT_S / 60} min, follow ${FOLLOW_S / 60} min, poll ${POLL_S} s${FAST_WIN ? ` (${FAST_S} s for coins < ${FAST_WIN / 60} min old)` : ""}${PLAIN_WIN ? ` (${PLAIN_S} s for plain SOL coins < ${PLAIN_WIN / 60} min old)` : ""} → ${OUT}`);
  console.log(`fee tiers: ${file.params.feeTiers.map((t) => `≥${Number(t.thresholdLamports) / 1e9} SOL ${t.protocolBps}+${t.creatorBps}+${t.lpBps}`).join("; ")}`);
  let lastLog = 0;
  const hardStop = startedAt + COLLECT_S + FOLLOW_S + 120;
  // One poll of some coins: chunks of 50 (curve + dev token account = 100 accounts, the RPC's limit), sent in parallel across the endpoint pool.
  // Samples are stored only when progress or the dev's balance changed. Shared by the regular loop and the fast lane.
  type Tracked = typeof coins extends Map<string, infer V> ? V : never;
  const pollCoins = (todo: Tracked[]) => {
    const chunks: (typeof todo)[] = [];
    for (let i = 0; i < todo.length; i += 50) chunks.push(todo.slice(i, i + 50));
    return mapLimit(chunks, POLL_CONC, async (chunk) => {
      try {
        const res: any = await rpc("getMultipleAccounts", [chunk.flatMap((x) => [x.curve, x.devAta]), { encoding: "base64", commitment: "confirmed" }]);
        const ts = now();
        chunk.forEach((x, j) => {
          const ca = res.value[2 * j], da = res.value[2 * j + 1];
          if (!ca || x.done) return;
          const bc = PUMP_SDK.decodeBondingCurveNullable(sdkInfo(ca.data[0]));
          if (!bc) return;
          const r0 = x.r0 ?? R0, prog = bc.complete ? 1 : (r0 - Number(bc.realTokenReserves.toString())) / r0;
          const bal = da ? Number(Buffer.from(da.data[0], "base64").readBigUInt64LE(64)) : 0;
          const rel = Math.round(ts - x.t0), last = x.samples[x.samples.length - 1];
          if (Math.abs(last[1] - prog) > 1e-5 || last[2] !== bal) x.samples.push([rel, +prog.toFixed(5), bal]);
          if (prog > x.peak) { x.peak = prog; x.peakAt = rel; }
          if (bc.complete && x.completeAt === null) { x.completeAt = rel; x.done = true; }
        });
      } catch (e) { console.error(`poll error: ${(e as Error).message}`); }
    });
  };
  let finished = false; const lanePolls = { fast: 0, plain: 0 };
  const inPlainLane = (x: Tracked, t: number) => PLAIN_WIN > 0 && coinType(x) === "plain SOL" && t - x.t0 >= FAST_WIN && t - x.t0 < PLAIN_WIN;
  // A lane polls its coins every `sec` seconds on its own loop, so a slow 15 s batch never delays the 1 s lane.
  const lane = (name: keyof typeof lanePolls, sec: number, pick: (x: Tracked, t: number) => boolean) => (async () => {
    if (sec <= 0) return;
    while (!finished) {
      const t = now();
      const todo = [...coins.values()].filter((x) => !x.done && pick(x, t));
      if (todo.length) { await pollCoins(todo); lanePolls[name]++; }
      await sleep(Math.max(50, sec * 1000 - (now() - t) * 1000));
    }
  })();
  const lanes = [lane("fast", FAST_WIN ? FAST_S : 0, (x, t) => t - x.t0 < FAST_WIN), lane("plain", PLAIN_WIN ? PLAIN_S : 0, inPlainLane)];
  while (true) {
    const t = now();
    if (t - startedAt > COLLECT_S) stream.stop();
    const live = [...coins.values()].filter((x) => !x.done);
    for (const x of live) if (t - x.t0 > FOLLOW_S) x.done = true;
    await pollCoins(live.filter((x) => !x.done && t - x.t0 >= FAST_WIN && !inPlainLane(x, t))); // coins in a lane are polled there
    if (t - lastLog >= 60) {
      lastLog = t; save();
      const all = [...coins.values()];
      console.log(`${istClock()} IST creates=${c.creates} tracked=${c.tracked} live=${all.filter((x) => !x.done).length} complete=${all.filter((x) => x.completeAt !== null).length} mayhem=${c.mayhem} wsReconnects=${stream.reconnects} rpcCalls=${rpcCalls}${FAST_WIN ? ` fastPolls=${lanePolls.fast}` : ""}${PLAIN_WIN ? ` plainPolls=${lanePolls.plain}` : ""}`);
    }
    const collecting = t - startedAt <= COLLECT_S;
    if ((!collecting && [...coins.values()].every((x) => x.done)) || t > hardStop) break;
    await sleep(Math.max(0, POLL_S * 1000 - (now() - t) * 1000));
  }
  finished = true; await Promise.all(lanes);
  save(true);
  console.log(`done: ${coins.size} coins → ${OUT}`);
  console.log(`rpc: ${poolSummary()}`);
  process.exit(0);
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
