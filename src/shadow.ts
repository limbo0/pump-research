// Shadow mode (2026-12-03, owner chose it over a devnet test): watch real launches of the spec live on mainnet and run our trigger on them,
// to measure the one input of our estimate that was assumed: how late we see the buying. Read-only: nothing is signed or sent.
//
//   npm run shadow -- [--min 120] [--commitment processed|confirmed] [--pts 3] [--sec 5] [--watch-sec 15] [--tool "Axiom (j7m.io)"] [--out data/shadow/<UTC>.json]
//
// - Discovery as the collector (logsSubscribe on Pump's mint authority, the same create decoder); the spec: plain SOL, round dev buy above 2 and
//   up to 5 SOL, launch tool; a create tx with other wallets buying (a bundle) is counted but not watched.
// - Per spec coin, for --watch-sec seconds: accountSubscribe on its bonding curve (the trigger as our seller would compute it: tokens sold minus
//   the dev's buy, in curve points; it can't tell linked buyers apart) and logsSubscribe on the curve (each trade's user, for the report's join
//   with the early-buyers facts).
// - Lag: slotSubscribe records when each slot was first seen here; an update's lag = when it arrived − when its slot was first seen.
//   That is relative to the RPC node's view, not the leader's, so it understates the true lag by the node's own delay.
// `npm run shadow-report` joins the file with data/early (the facts) → reports/shadow/.
import { PUMP_SDK } from "@pump-fun/pump-sdk";
import { parseArgs } from "node:util";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { LogsStream, fetchPumpParams, hostOf, rpcHosts, sdkInfo, wsUrls } from "./rpc";
import { MINT_AUTHORITY, decodeCreates, decodeEvents } from "./create-decode";
import { SPEC_TOOL, isSpecLaunch } from "./spec";
import { istClock } from "./time";

const { values: a } = parseArgs({ options: {
  min: { type: "string", default: "120" }, commitment: { type: "string", default: "processed" }, pts: { type: "string", default: "3" },
  sec: { type: "string", default: "5" }, "watch-sec": { type: "string", default: "15" }, tool: { type: "string", default: SPEC_TOOL }, out: { type: "string" },
}, strict: true });
const COMMITMENT = a.commitment as "processed" | "confirmed";
if (COMMITMENT !== "processed" && COMMITMENT !== "confirmed") throw new Error(`--commitment must be processed or confirmed`);
const RUN_MS = Number(a.min) * 60_000, PTS = Number(a.pts) / 100, SEC = Number(a.sec), WATCH_MS = Number(a["watch-sec"]) * 1000;
const startedAt = Math.floor(Date.now() / 1000);
const OUT = a.out ?? `data/shadow/${new Date(startedAt * 1000).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json`;

/** One websocket per endpoint; subscriptions are added and removed while it runs, and sent again after a reconnect. */
class WsHub {
  private subs = new Map<string, { method: string; params: unknown[]; cb: (result: any, host: string) => void }>();
  private conns: { url: string; host: string; ws: WebSocket | null; up: boolean; nextId: number; pending: Map<number, { key: string; method: string }>; subKey: Map<number, string>; keySub: Map<string, number> }[];
  private closed = false;
  reconnects = 0;
  constructor(urls: string[]) { this.conns = urls.map((url) => ({ url, host: hostOf(url), ws: null, up: false, nextId: 1, pending: new Map(), subKey: new Map(), keySub: new Map() })); }
  start() { this.conns.forEach((c) => this.connect(c)); }
  stop() { this.closed = true; for (const c of this.conns) c.ws?.close(); }
  subscribe(key: string, method: string, params: unknown[], cb: (result: any, host: string) => void) {
    this.subs.set(key, { method, params, cb });
    for (const c of this.conns) if (c.up) this.send(c, key);
  }
  unsubscribe(key: string) {
    const s = this.subs.get(key); if (!s) return;
    this.subs.delete(key);
    for (const c of this.conns) {
      const id = c.keySub.get(key); if (id === undefined) continue;
      c.keySub.delete(key); c.subKey.delete(id);
      if (c.up) c.ws!.send(JSON.stringify({ jsonrpc: "2.0", id: c.nextId++, method: s.method.replace("Subscribe", "Unsubscribe"), params: [id] }));
    }
  }
  private send(c: (typeof this.conns)[number], key: string) {
    const s = this.subs.get(key)!, id = c.nextId++;
    c.pending.set(id, { key, method: s.method });
    c.ws!.send(JSON.stringify({ jsonrpc: "2.0", id, method: s.method, params: s.params }));
  }
  private connect(c: (typeof this.conns)[number]) {
    if (this.closed) return;
    const ws = new WebSocket(c.url); c.ws = ws;
    ws.onopen = () => { c.up = true; c.pending.clear(); c.subKey.clear(); c.keySub.clear(); for (const k of this.subs.keys()) this.send(c, k); };
    ws.onmessage = (m) => {
      try {
        const d = JSON.parse(String(m.data));
        if (d.id !== undefined && typeof d.result === "number") {
          const p = c.pending.get(d.id); c.pending.delete(d.id);
          if (p && this.subs.has(p.key)) { c.subKey.set(d.result, p.key); c.keySub.set(p.key, d.result); }
          else if (p) ws.send(JSON.stringify({ jsonrpc: "2.0", id: c.nextId++, method: p.method.replace("Subscribe", "Unsubscribe"), params: [d.result] })); // unsubscribed meanwhile
          return;
        }
        const key = d.params ? c.subKey.get(d.params.subscription) : undefined;
        if (key) this.subs.get(key)?.cb(d.params.result, c.host);
      } catch { /* ignore malformed frame */ }
    };
    ws.onclose = () => { if (this.closed) return; if (c.up) { c.up = false; this.reconnects++; } setTimeout(() => this.connect(c), 2000); };
    ws.onerror = () => { /* onclose follows */ };
  }
}

interface ShadowTrade { ms: number; slot: number; sig: string; user: string; buy: boolean; tok: number; sol: number; host: string }
interface ShadowCoin {
  mint: string; sig: string; symbol: string; curve: string; deployer: string; devWallet: string; creator: string; wallets: string[]; devSol0: number; devTokens0: number; r0: number; uri: string;
  createSlot: number; createMs: number; bundle?: string[];
  account: [ms: number, slot: number, sold: number, host: string][]; // curve updates (first arrival per slot and value)
  trades: ShadowTrade[];                                         // the curve's Pump trades of this mint, first arrival
  fire?: { ms: number; slot: number; pts: number; host: string }; // the live trigger: others' net buying ≥ --pts within --sec s (by slot time)
  slotMs: Record<string, number>;                                // when each slot of the window was first seen here
}
export interface ShadowFile {
  version: 1; kind: "shadow"; startedAt: number; endedAt: number | null; commitment: string; pts: number; sec: number; watchSec: number; tool: string;
  rpcHost: string; wsGaps: { from: number; to: number }[]; wsReconnects: number; counts: { creates: number; spec: number; bundles: number; watched: number }; coins: ShadowCoin[];
}

async function main() {
  const { g } = await fetchPumpParams();
  const R0 = Number(g.initialRealTokenReserves.toString());
  const file: ShadowFile = { version: 1, kind: "shadow", startedAt, endedAt: null, commitment: COMMITMENT, pts: PTS * 100, sec: SEC, watchSec: WATCH_MS / 1000, tool: a.tool!,
    rpcHost: rpcHosts(), wsGaps: [], wsReconnects: 0, counts: { creates: 0, spec: 0, bundles: 0, watched: 0 }, coins: [] };
  const slotFirst = new Map<number, number>();
  const hub = new WsHub(wsUrls());
  hub.start();
  hub.subscribe("slot", "slotSubscribe", [], (r) => {
    const s = Number(r.slot), t = Date.now();
    if (!slotFirst.has(s)) slotFirst.set(s, t);
    if (slotFirst.size > 6000) for (const k of slotFirst.keys()) { if (slotFirst.size <= 4000) break; slotFirst.delete(k); } // ~40 min of slots
  });
  const slotTime = (slot: number, ref: number) => { const x = slotFirst.get(slot), y = slotFirst.get(ref); return x !== undefined && y !== undefined ? (x - y) / 1000 : (slot - ref) * 0.4; };

  const watch = (c: ShadowCoin) => {
    const devs = new Set(c.wallets); let devSold = 0, lastSold = -1, lastSlot = c.createSlot;
    const seenSig = new Set<string>();
    hub.subscribe(`a:${c.mint}`, "accountSubscribe", [c.curve, { encoding: "base64", commitment: COMMITMENT }], (r, host) => {
      const ms = Date.now(), slot = Number(r.context?.slot ?? 0);
      const bc = r.value?.data ? PUMP_SDK.decodeBondingCurveNullable(sdkInfo(r.value.data[0])) : null;
      if (!bc) return;
      const sold = c.r0 - Number(bc.realTokenReserves.toString());
      lastSlot = Math.max(lastSlot, slot);
      if (sold === lastSold) return;
      lastSold = sold; c.account.push([ms, slot, sold, host]);
      // Others' net buying as our seller would see it: tokens sold, minus the dev's buy, plus what the dev has sold back (from the logs seen so far).
      const net = (sold - c.devTokens0 + devSold) / c.r0;
      if (!c.fire && devSold === 0 && net >= PTS && slotTime(slot, c.createSlot) <= SEC) {
        c.fire = { ms, slot, pts: +(100 * net).toFixed(2), host };
        console.log(`${istClock()} IST   ${c.symbol}: trigger +${c.fire.pts} pts at +${slotTime(slot, c.createSlot).toFixed(1)} s (slot +${slot - c.createSlot}), arrived ${slotFirst.has(slot) ? `${ms - slotFirst.get(slot)!} ms` : "?"} after its slot (${host})`);
      }
    });
    hub.subscribe(`l:${c.mint}`, "logsSubscribe", [{ mentions: [c.curve] }, { commitment: COMMITMENT }], (r, host) => {
      const ms = Date.now(), v = r.value, slot = Number(r.context?.slot ?? 0);
      if (!v || v.err || seenSig.has(v.signature)) return;
      seenSig.add(v.signature);
      for (const ev of decodeEvents(v.logs ?? [])) {
        if (ev?.name !== "TradeEvent") continue;
        const t: any = ev.data;
        if (t.mint.toBase58() !== c.mint) continue;
        const user = t.user.toBase58(), buy = !!t.is_buy, tok = Number(t.token_amount.toString());
        if (devs.has(user) && !buy) devSold += tok;
        c.trades.push({ ms, slot, sig: v.signature, user, buy, tok, sol: Number(t.sol_amount.toString()) / 1e9, host });
      }
    });
    setTimeout(() => {
      hub.unsubscribe(`a:${c.mint}`); hub.unsubscribe(`l:${c.mint}`);
      const top = Math.max(lastSlot, ...c.trades.map((t) => t.slot));
      for (const [s, t] of slotFirst) if (s >= c.createSlot - 2 && s <= top) c.slotMs[s] = t;
      if (!c.fire) console.log(`${istClock()} IST   ${c.symbol}: no trigger within ${SEC} s (${c.trades.length} trades seen)`);
    }, WATCH_MS + 2000);
  };

  const stream = new LogsStream(wsUrls(), MINT_AUTHORITY, (v, slot) => {
    const ms = Date.now();
    if (v.err || ms - startedAt * 1000 > RUN_MS) return;
    for (const d of decodeCreates(decodeEvents(v.logs), R0)) {
      file.counts.creates++;
      const uri = String(d.e.uri ?? "").slice(0, 200);
      if (!d.solQuoted || d.e.is_mayhem_mode || d.e.is_holder_reward || !isSpecLaunch(d.devSol0, uri, a.tool)) continue;
      file.counts.spec++;
      const c: ShadowCoin = { mint: d.mint, sig: v.signature, symbol: String(d.e.symbol).slice(0, 16), curve: d.curve, deployer: d.deployer, devWallet: d.devWallet, creator: d.creator,
        wallets: [...new Set([d.devWallet, d.deployer, d.creator])], devSol0: d.devSol0, devTokens0: d.devTokens0, r0: d.r0, uri,
        createSlot: slot, createMs: ms, account: [], trades: [], slotMs: {} };
      const lag = slotFirst.has(slot) ? `${ms - slotFirst.get(slot)!} ms` : "?";
      if (d.coBuyers.length) { c.bundle = d.coBuyers; file.counts.bundles++; file.coins.push(c); console.log(`${istClock()} IST ${c.symbol} ${d.devSol0.toFixed(2)} SOL: bundle (${d.coBuyers.length} co-buyers), not watched`); continue; }
      file.counts.watched++; file.coins.push(c);
      console.log(`${istClock()} IST ${c.symbol} ${d.devSol0.toFixed(2)} SOL: create seen ${lag} after its slot; watching ${WATCH_MS / 1000} s`);
      watch(c);
    }
  }, COMMITMENT);
  stream.start();

  const save = (final = false) => {
    file.wsGaps = stream.gaps; file.wsReconnects = stream.reconnects + hub.reconnects;
    if (final) file.endedAt = Math.round(Date.now() / 1000);
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT + ".tmp", JSON.stringify(file)); renameSync(OUT + ".tmp", OUT);
  };
  const finish = (why: string) => { stream.stop(); hub.stop(); save(true); console.log(`${why}: ${file.counts.watched} spec coins watched (${file.counts.bundles} bundles skipped) of ${file.counts.creates} creates → ${OUT}`); process.exit(0); };
  let stopping = false;
  for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => { if (stopping) return; stopping = true; finish(sig); });
  console.log(`shadow: rpc ${file.rpcHost} (websockets on ${wsUrls().length}), ${COMMITMENT}, ${a.min} min, spec ${a.tool} round 2–5 SOL, trigger +${a.pts} pts within ${SEC} s → ${OUT}`);
  console.log("Read-only: nothing is signed or sent.");
  setInterval(() => save(), 60_000).unref();
  setTimeout(() => finish("done"), RUN_MS + WATCH_MS + 3000);
}
main().catch((e) => { console.error((e as Error).message); process.exit(1); });
