// RPC helpers and the endpoint pool. RPC URLs may embed API keys: never print them — use hostOf() / rpcHosts().
import { GLOBAL_PDA, PUMP_FEE_CONFIG_PDA, PUMP_SDK } from "@pump-fun/pump-sdk";

export const PUBLIC_RPC = "https://api.mainnet-beta.solana.com";

// ---------- endpoints ----------
// SOLANA_RPC_URL (one URL, or several separated by commas or spaces) plus SOLANA_RPC_URL_2, SOLANA_RPC_URL_3, …: every endpoint gets a share of
// the work (the pool below). Each may be https://… or wss://… (providers like Helius use the same URL for both). Unset: the public RPC.
// SOLANA_WS_URL, if set, is one more websocket for the collector's subscription.
const ENV = process.env;
function configured(): string[] {
  const names = Object.keys(ENV).filter((k) => /^SOLANA_RPC_URL(_\d+)?$/.test(k)).sort((x, y) => Number(x.split("_")[3] ?? 1) - Number(y.split("_")[3] ?? 1));
  const urls = names.flatMap((k) => (ENV[k] ?? "").split(/[\s,]+/)).map((v) => v.trim()).filter(Boolean);
  for (const v of urls) if (!/^(https?|wss?):\/\//.test(v))
    throw new Error("SOLANA_RPC_URL… must hold full URLs starting with https:// or wss:// (e.g. https://mainnet.helius-rpc.com/?api-key=<key>), not bare API keys");
  return urls.length ? [...new Set(urls)] : [PUBLIC_RPC];
}
const toHttp = (u: string) => u.replace(/^ws(s?):\/\//, (_m, s) => `http${s}://`);
const toWs = (u: string) => u.replace(/^http(s?):\/\//, (_m, s) => `ws${s}://`);
/** All HTTP endpoints, in configuration order. */
export function rpcUrls(): string[] { return [...new Set(configured().map(toHttp))]; }
/** The first endpoint (for callers that need one URL). */
export function rpcUrl(): string { return rpcUrls()[0]; }
/** Websocket URLs: one per endpoint, plus SOLANA_WS_URL if set. */
export function wsUrls(): string[] {
  const extra = (ENV["SOLANA_WS_URL"] ?? "").trim();
  return [...new Set([...configured().map(toWs), ...(extra ? [extra] : [])])];
}
export function wsUrl(): string { return wsUrls()[0]; }
export function hostOf(url: string): string { try { return new URL(url).host; } catch { return "(invalid url)"; } }
/** The endpoints' hosts, comma-separated (safe to print and to store in run files). */
export function rpcHosts(): string { return rpcUrls().map(hostOf).join(","); }
/** True when only the public RPC is configured (it rate-limits hard: bulk jobs keep their concurrency at 1). */
export function publicOnly(): boolean { const u = rpcUrls(); return u.length === 1 && u[0] === PUBLIC_RPC; }
/** Default parallel workers for the bulk jobs (ledger, early-buyers): 8 per keyed endpoint; 1 on the public RPC alone. */
export function defaultConcurrency(): number { return publicOnly() ? 1 : 8 * rpcUrls().filter((u) => u !== PUBLIC_RPC).length; }

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The SDK's decoders take a web3.js AccountInfo but only read `.data`. */
export type SdkAccountInfo = Parameters<typeof PUMP_SDK.decodeBondingCurve>[0];
export const sdkInfo = (base64: string) => ({ data: Buffer.from(base64, "base64") }) as SdkAccountInfo;

/** Pump's Global + FeeConfig accounts, fetched through the pool and decoded by the SDK (retries on RPC errors). */
export async function fetchPumpParams() {
  for (let i = 0; ; i++) {
    try {
      const { value: [ga, fa] } = await rpc<any>("getMultipleAccounts", [[GLOBAL_PDA.toBase58(), PUMP_FEE_CONFIG_PDA.toBase58()], { encoding: "base64", commitment: "confirmed" }]);
      if (!ga || !fa) throw new Error("Pump Global or FeeConfig account not found");
      return { g: PUMP_SDK.decodeGlobal(sdkInfo(ga.data[0])), fc: PUMP_SDK.decodeFeeConfig(sdkInfo(fa.data[0])) };
    } catch (e) { if (i >= 5) throw e; await sleep(500 * 2 ** i); }
  }
}

/** Error text safe to print: URLs (which may hold API keys) and long tokens removed. */
const clean = (t: string) => t.replace(/(https?|wss?):\/\/\S+/g, "<url>").replace(/[A-Za-z0-9_-]{24,}/g, "<…>").replace(/\s+/g, " ").trim();

// ---------- the pool ----------
// Every request goes to the ready endpoint with the lowest (requests in flight + 1) × recent latency: a faster or idler endpoint gets more of
// the work, a slower one less; equal endpoints alternate. Each endpoint also learns how many requests it takes at once (`limit`, like TCP's
// congestion window): a rate limit (429) halves it, each success raises it a little (+1/limit), so a provider's real rate limit is found
// and respected, and requests wait for capacity instead of failing. An endpoint that answers 429/5xx, times out or fails also cools down
// (0.5 s, doubling up to 30 s while it keeps failing; a burst of failures from requests already in flight counts once) and the retry goes
// to another one. A getTransaction that one endpoint can't find (null: not indexed there, or not yet) is asked of the others before it counts
// as missing. Permanent errors (invalid request, unsupported tx version) are thrown at once.
interface Endpoint { url: string; host: string; lastError?: string; budget?: number; spent: number; cost?: (method: string) => number; refused: number; byMethod: Map<string, { ok: number; refused: number }>; unsupported: Set<string>; inFlight: number; limit: number; ewma: number; requests: number; ok: number; limited: number; failed: number; strikes: number; coolUntil: number }
const START_LIMIT = 16, MAX_LIMIT = 64;
const endpoint = (url: string): Endpoint => ({ url, host: hostOf(url), spent: 0, refused: 0, byMethod: new Map(), unsupported: new Set(), inFlight: 0, limit: START_LIMIT, ewma: 200, requests: 0, ok: 0, limited: 0, failed: 0, strikes: 0, coolUntil: 0 });
let pool: Endpoint[] | null = null;
const endpoints = () => (pool ??= rpcUrls().map(endpoint));
/** For tests: forget the endpoints, so the next request reads the environment again. */
export function resetPool() { pool = null; rpcCalls = 0; }

const score = (e: Endpoint) => (e.inFlight + 1) * e.ewma;
function pick(skip: Set<Endpoint>, method: string): Endpoint | { waitMs: number } | { none: true } {
  const t = Date.now(), eps = endpoints().filter((e) => !skip.has(e) && !e.unsupported.has(method) && !overBudget(e));
  if (!eps.length) return { none: true };
  const ready = eps.filter((e) => e.coolUntil <= t && e.inFlight < Math.max(1, Math.floor(e.limit)));
  if (!ready.length) { // all cooling, or all at their limit: wait for the first to cool down, or for a request to finish
    const cooling = eps.filter((e) => e.coolUntil > t);
    return { waitMs: cooling.length === eps.length ? Math.max(1, Math.min(...cooling.map((e) => e.coolUntil)) - t) : 20 };
  }
  return ready.reduce((b, e) => (score(e) < score(b) || (score(e) === score(b) && e.requests < b.requests) ? e : b));
}
// Budgets (set by rpc-usage.ts `applyBudgets` for bulk jobs): an endpoint whose spend for this job (successful requests × the provider's cost per
// method: Helius credits, Alchemy compute units) reaches its budget gets no more requests; when no endpoint is left for a method, rpc() throws
// and `poolExhausted()` tells the job to save and stop. The collector sets none.
const overBudget = (e: Endpoint) => e.budget !== undefined && e.spent >= e.budget;
/** Gives the endpoint(s) with this host a budget for the rest of this process, in the unit of `cost` (per successful request of a method). */
export function setBudget(host: string, units: number, cost: (method: string) => number, index?: number) {
  // `index` (2026-12-05): the endpoint's place in rpcUrls(), so two accounts of one provider on the same host keep their own budgets.
  endpoints().forEach((e, i) => { if (index !== undefined ? i === index : e.host === host) { e.budget = units; e.cost = cost; } });
}
/** True when no endpoint can take `method` any more (all over budget or not serving it): the job should save and stop. */
export function poolExhausted(method = "getTransaction"): boolean { return endpoints().every((e) => overBudget(e) || e.unsupported.has(method)); }
// A "not on your plan" answer (HTTP 403, method not found, archive/history not available) is a refusal, not a failure: the request goes to
// another endpoint at once (no retry spent, no cooldown). Once an endpoint refuses a method more often than it serves it (≥ 50 refusals),
// that method isn't sent there any more; the endpoint keeps serving the others (e.g. a plan without archive still serves recent data).
// "Method not found / unsupported method" (as code -32601 or only in the text, e.g. HTTP 400) means the endpoint doesn't have the method at all:
// it is dropped for that method at once (e.g. Helius-only getTransactionsForAddress on the other providers).
const NO_METHOD = /method not found|unsupported method|method (is )?not supported|does not exist\/is not available/i;
const isRefusal = (status: number, text: string, code?: number) => status === 403 || code === -32601 || NO_METHOD.test(text) || /not available on your|archive|upgrade your plan/i.test(text);
const stat = (e: Endpoint, method: string) => { let m = e.byMethod.get(method); if (!m) e.byMethod.set(method, (m = { ok: 0, refused: 0 })); return m; };
function refuse(e: Endpoint, method: string, code?: number, text = "") {
  const m = stat(e, method); m.refused++; e.refused++;
  if (code === -32601 || NO_METHOD.test(text) || (m.refused >= 50 && m.refused > m.ok)) e.unsupported.add(method);
}
// A failure that arrives while the endpoint is already cooling came from a request sent before: a burst counts as one strike.
const cool = (e: Endpoint, rateLimited: boolean) => {
  if (Date.now() < e.coolUntil) return;
  e.strikes++; e.coolUntil = Date.now() + Math.min(30_000, 500 * 2 ** (e.strikes - 1));
  if (rateLimited) e.limit = Math.max(1, e.limit / 2);
};

export let rpcCalls = 0;
/** An error the RPC returned that retrying can't fix (invalid request/params, unsupported tx version, skipped slot): rpc() throws it at once. */
export class RpcError extends Error { constructor(msg: string, readonly code: number) { super(msg); } }
const PERMANENT = new Set([-32600, -32601, -32602, -32015, -32009, -32007]);
const ATTEMPTS = 10;

/** One JSON-RPC request through the pool (or only to `url`, if given). */
export async function rpc<T = any>(method: string, params: unknown[], url?: string): Promise<T> {
  let last: unknown, failures = 0;
  const tried = new Set<Endpoint>(); // endpoints that refused this request, or answered null to getTransaction
  let sawNull = false;
  const only = url ? endpoint(url) : undefined;
  while (failures < ATTEMPTS + (only ? 0 : endpoints().length)) {
    const p = only ?? pick(tried, method);
    if ("none" in p) { if (sawNull) return null as T; throw new RpcError(`${method}: no configured endpoint serves it${endpoints().some(overBudget) ? " within this job's budget" : ""} (${(last as Error)?.message ?? "refused"})`, -32601); }
    if ("waitMs" in p) { await sleep(p.waitMs); continue; } // every endpoint is cooling down or busy
    const e = p, t0 = Date.now();
    e.inFlight++; e.requests++; rpcCalls++;
    try {
      // A stalled connection would otherwise hang the caller forever; a timeout turns it into a retry.
      const r = await fetch(e.url, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(30_000) });
      e.ewma = 0.8 * e.ewma + 0.2 * (Date.now() - t0);
      if (r.status === 429 || r.status >= 500) { e.limited++; cool(e, r.status === 429); failures++; last = new Error(`HTTP ${r.status} from ${e.host}`); e.lastError = `HTTP ${r.status}`; continue; }
      if (!r.ok) {
        const text = await r.text();
        if (!only && isRefusal(r.status, text)) { refuse(e, method, undefined, text); tried.add(e); e.lastError = `HTTP ${r.status} ${clean(text.slice(0, 120))}`; last = new Error(`${e.lastError} from ${e.host}`); continue; }
        e.failed++; cool(e, false); failures++; e.lastError = `HTTP ${r.status} ${clean(text.slice(0, 120))}`; last = new Error(`${e.lastError} from ${e.host}`); continue;
      }
      const j: any = await r.json();
      if (j.error) {
        const err = new RpcError(`${method}: ${j.error.code} ${j.error.message}`, j.error.code);
        if (!only && isRefusal(200, String(j.error.message ?? ""), j.error.code)) { refuse(e, method, j.error.code, String(j.error.message ?? "")); tried.add(e); last = err; continue; }
        if (PERMANENT.has(j.error.code)) { e.ok++; throw err; }
        const limitedErr = [-32005, -32429, 429].includes(j.error.code);
        if (limitedErr) e.limited++; else { e.failed++; e.lastError = clean(`${method}: ${j.error.code} ${j.error.message}`.slice(0, 160)); }
        cool(e, limitedErr); failures++; last = err; continue; // rate limit, or a server error that may pass
      }
      e.ok++; e.strikes = 0; e.limit = Math.min(MAX_LIMIT, e.limit + 1 / e.limit); stat(e, method).ok++;
      // Helius getTransactionsForAddress is billed per 100 full transactions returned (cost(method) = one unit of 100, minimum one).
      e.spent += (e.cost ? e.cost(method) : 1) * (method === "getTransactionsForAddress" ? Math.max(1, Math.ceil((j.result?.data?.length ?? 0) / 100)) : 1);
      if (j.result === null && method === "getTransaction" && !only) { tried.add(e); sawNull = true; continue; } // ask the others; null when none has it
      return j.result as T;
    } catch (err) {
      if (err instanceof RpcError) throw err;
      e.failed++; cool(e, false); failures++; last = err; e.lastError = clean(String((err as Error)?.message ?? err).slice(0, 160)); // network error or timeout
    } finally {
      e.inFlight--;
    }
    if (only) await sleep(Math.min(30_000, 500 * 2 ** (failures - 1)));
  }
  throw new Error(`${method}: retries exhausted (${(last as Error)?.message})`);
}

/** Per-endpoint request counts (hosts only; the last error with any URL removed), for the end of a job. */
export function poolSummary(): string {
  return endpoints().map((e) => `${e.host}: ${e.requests} requests (${e.ok} ok, ${e.limited} rate-limited, ${e.failed} failed, ~${Math.round(e.ewma)} ms, takes ~${Math.floor(e.limit)} at once`
    + `${e.budget !== undefined ? `, spent ${Math.round(e.spent).toLocaleString("en-US")} of a ${e.budget.toLocaleString("en-US")} budget` : ""}`
    + `${e.refused ? `, ${e.refused} refused by its plan` : ""}${e.unsupported.size ? ` (not sent any more: ${[...e.unsupported].join(", ")})` : ""}`
    + `${(e.failed || e.refused) && e.lastError ? `; last error: ${e.lastError}` : ""})`).join("; ");
}

/** Runs `fn` over `items` with at most `limit` at once; results in input order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    for (let i = next++; i < items.length; i = next++) out[i] = await fn(items[i], i);
  }));
  return out;
}

// ---------- websocket ----------
/**
 * logsSubscribe on every websocket URL at once, with auto-reconnect and an idle watchdog per connection. A notification is passed on once
 * (deduplicated by signature), so a coin is missed only while every connection is down. Gaps record those times (seconds with no connection
 * at all), so the data file says when coins may have been missed; `reconnects` counts every connection's reconnects.
 */
export class LogsStream {
  private conns: { url: string; ws: WebSocket | null; lastMsg: number; up: boolean }[];
  private closed = false;
  private downSince: number | null = null;
  private seen = new Map<string, number>(); // signature → when first seen (pruned after 10 min)
  readonly gaps: { from: number; to: number }[] = [];
  reconnects = 0;
  constructor(urls: string | string[], private mentions: string, private onLogs: (v: { signature: string; err: unknown; logs: string[] }, slot: number) => void,
    private commitment: "processed" | "confirmed" = "confirmed") {
    this.conns = (Array.isArray(urls) ? urls : [urls]).map((url) => ({ url, ws: null, lastMsg: 0, up: false }));
  }

  get connections() { return this.conns.length; }
  start() { this.downSince = Date.now(); this.conns.forEach((c) => this.connect(c)); setInterval(() => this.watchdog(), 10_000).unref(); }
  stop() { this.closed = true; for (const c of this.conns) c.ws?.close(); }

  private connect(c: (typeof this.conns)[number]) {
    if (this.closed) return;
    const ws = new WebSocket(c.url);
    c.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "logsSubscribe", params: [{ mentions: [this.mentions] }, { commitment: this.commitment }] }));
      c.lastMsg = Date.now(); c.up = true;
      if (this.downSince !== null) {
        const from = Math.round(this.downSince / 1000), to = Math.round(Date.now() / 1000);
        if (to > from && this.gaps.length + this.reconnects > 0) this.gaps.push({ from, to }); // the first connect at start isn't a gap
        this.downSince = null;
      }
    };
    ws.onmessage = (m) => {
      c.lastMsg = Date.now();
      try {
        const r = JSON.parse(String(m.data)).params?.result, v = r?.value;
        if (!v || this.seen.has(v.signature)) return;
        this.seen.set(v.signature, Date.now());
        if (this.seen.size > 50_000) for (const [k, t] of this.seen) { if (Date.now() - t < 600_000) break; this.seen.delete(k); }
        this.onLogs(v, Number(r.context?.slot ?? 0));
      } catch { /* ignore malformed frame */ }
    };
    ws.onclose = () => { if (this.closed) return; this.markDown(c); setTimeout(() => this.connect(c), 2000); };
    ws.onerror = () => { /* onclose follows */ };
  }
  private markDown(c: (typeof this.conns)[number]) {
    if (c.up) { c.up = false; this.reconnects++; }
    if (this.conns.every((x) => !x.up) && this.downSince === null) this.downSince = Date.now();
  }
  private watchdog() {
    if (this.closed) return;
    for (const c of this.conns) if (c.ws && c.up && Date.now() - c.lastMsg > 60_000) { this.markDown(c); try { c.ws.close(); } catch {} } // stale: reconnect
  }
}
