// `npm run rpc-check`: is every configured RPC endpoint working, and does the pool share the work? (read-only, ~100 requests, ~20 s)
// Prints hosts only, never URLs. Per endpoint: HTTP (getSlot latency), transaction history (an old fixture tx), websocket (logsSubscribe acknowledged).
// Then 100 requests through the pool, and how they were shared.
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { hostOf, mapLimit, poolSummary, publicOnly, rpc, rpcUrls, wsUrls } from "./rpc";

const OLD_TX = (JSON.parse(gunzipSync(readFileSync("test/fixtures/txs.json.gz")).toString()) as { sig: string }[])[0].sig; // a 2026-11-29 transaction

function wsCheck(url: string): Promise<string> {
  return new Promise((resolve) => {
    const t0 = Date.now(), ws = new WebSocket(url);
    const done = (s: string) => { clearTimeout(timer); try { ws.close(); } catch {} resolve(s); };
    const timer = setTimeout(() => done("no answer in 10 s"), 10_000);
    ws.onopen = () => ws.send(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "slotSubscribe" }));
    ws.onmessage = (m) => { const j = JSON.parse(String(m.data)); done(j.error ? `error ${j.error.code} ${j.error.message}` : `ok (${Date.now() - t0} ms)`); };
    ws.onerror = () => done("connection failed");
  });
}

(async () => {
  const urls = rpcUrls();
  console.log(`${urls.length} endpoint(s)${publicOnly() ? " (only the public RPC: SOLANA_RPC_URL is not set in this shell)" : ""}`);
  let bad = 0;
  for (const [i, url] of urls.entries()) {
    const line: string[] = [];
    try { const t0 = Date.now(); const slot = await rpc<number>("getSlot", [], url); line.push(`http ok (slot ${slot}, ${Date.now() - t0} ms)`); }
    catch (e) { bad++; line.push(`http FAILED: ${(e as Error).message.replace(/https?:\/\/\S+/g, "<url>")}`); }
    try { const tx = await rpc<any>("getTransaction", [OLD_TX, { encoding: "json", maxSupportedTransactionVersion: 1 }], url); line.push(tx ? "history ok" : "history MISSING (old txs not served: fine for collecting, not for ledger/early-buyers)"); if (!tx) bad++; }
    catch (e) { bad++; line.push(`history FAILED: ${(e as Error).message.replace(/https?:\/\/\S+/g, "<url>")}`); }
    const ws = wsUrls().find((w) => hostOf(w) === hostOf(url));
    const w = ws ? await wsCheck(ws) : "no websocket URL"; if (!w.startsWith("ok")) bad++;
    line.push(`websocket ${w}`);
    console.log(`  ${i + 1}. ${hostOf(url)}: ${line.join("; ")}`);
  }
  console.log("pool: 100 getSlot requests, 16 at a time ...");
  const t0 = Date.now();
  await mapLimit(Array.from({ length: 100 }, (_, i) => i), 16, () => rpc("getSlot", []));
  console.log(`  done in ${((Date.now() - t0) / 1000).toFixed(1)} s. ${poolSummary()}`);
  console.log(bad ? `${bad} problem(s) above` : "all endpoints work");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error((e as Error).message.replace(/https?:\/\/\S+/g, "<url>")); process.exit(1); });
