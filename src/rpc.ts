// RPC helpers. The RPC URL may embed an API key: never print it — use hostOf().
export const PUBLIC_RPC = "https://api.mainnet-beta.solana.com";

/** SOLANA_RPC_URL may be given as https://… or wss://… (providers like Helius use the same URL for both). Never printed. */
function configured(): string {
  const v = (process.env.SOLANA_RPC_URL ?? "").trim();
  if (!v) return PUBLIC_RPC;
  if (!/^(https?|wss?):\/\//.test(v))
    throw new Error("SOLANA_RPC_URL must be a full URL starting with https:// or wss:// (e.g. https://mainnet.helius-rpc.com/?api-key=<key>), not a bare API key");
  return v;
}
export function rpcUrl(): string { return configured().replace(/^ws(s?):\/\//, (_m, s) => `http${s}://`); }
export function wsUrl(): string {
  if (process.env.SOLANA_WS_URL?.trim()) return process.env.SOLANA_WS_URL.trim();
  return rpcUrl().replace(/^http(s?):\/\//, (_m, s) => `ws${s}://`);
}
export function hostOf(url: string): string { try { return new URL(url).host; } catch { return "(invalid url)"; } }
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export let rpcCalls = 0;
export async function rpc<T = any>(method: string, params: unknown[], url = rpcUrl()): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 8; i++) {
    try {
      rpcCalls++;
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      if (r.status === 429 || r.status >= 500) { last = new Error(`HTTP ${r.status}`); await sleep(500 * 2 ** i); continue; }
      const j: any = await r.json();
      if (j.error) {
        if ([-32005, -32429, 429].includes(j.error.code)) { last = new Error(j.error.message); await sleep(500 * 2 ** i); continue; }
        throw new Error(`${method}: ${j.error.code} ${j.error.message}`);
      }
      return j.result as T;
    } catch (e) { last = e; if (i < 7) await sleep(500 * 2 ** i); }
  }
  throw new Error(`${method}: retries exhausted (${(last as Error)?.message})`);
}

/**
 * logsSubscribe with auto-reconnect and an idle watchdog. Records gaps (seconds with no connection) so the
 * data file says when coins may have been missed.
 */
export class LogsStream {
  private ws: WebSocket | null = null;
  private lastMsg = 0;
  private closed = false;
  private downSince: number | null = null;
  readonly gaps: { from: number; to: number }[] = [];
  reconnects = 0;
  constructor(private url: string, private mentions: string, private onLogs: (v: { signature: string; err: unknown; logs: string[] }) => void) {}

  start() { this.connect(); setInterval(() => this.watchdog(), 10_000).unref(); }
  stop() { this.closed = true; this.ws?.close(); }

  private connect() {
    if (this.closed) return;
    const ws = new WebSocket(this.url);
    this.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "logsSubscribe", params: [{ mentions: [this.mentions] }, { commitment: "confirmed" }] }));
      this.lastMsg = Date.now();
      if (this.downSince !== null) { this.gaps.push({ from: Math.round(this.downSince / 1000), to: Math.round(Date.now() / 1000) }); this.downSince = null; }
    };
    ws.onmessage = (m) => {
      this.lastMsg = Date.now();
      try { const v = JSON.parse(String(m.data)).params?.result?.value; if (v) this.onLogs(v); } catch { /* ignore malformed frame */ }
    };
    ws.onclose = () => { if (this.closed) return; this.markDown(); setTimeout(() => this.connect(), 2000); };
    ws.onerror = () => { /* onclose follows */ };
  }
  private markDown() { if (this.downSince === null) { this.downSince = Date.now(); this.reconnects++; } }
  private watchdog() {
    if (this.closed || !this.ws) return;
    if (Date.now() - this.lastMsg > 60_000) { this.markDown(); try { this.ws.close(); } catch {} } // stale: force reconnect
  }
}
