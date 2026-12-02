// Test of the RPC endpoint pool (src/rpc.ts) against three local fake RPC servers: no network, ~2 s. Run by `npm run check` (step 7).
// A: fast (5 ms); B: slow (60 ms); C: answers 429 to its first 5 requests, then fast. A has no transactions (getTransaction → null).
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { defaultConcurrency, mapLimit, publicOnly, resetPool, rpc, rpcHosts, rpcUrls } from "../src/rpc";

const counts: Record<string, number> = { A: 0, B: 0, C: 0 };
function fake(name: string, delayMs: number, opts: { limitFirst?: number; noTx?: boolean; maxAtOnce?: number; noArchive?: boolean } = {}): Promise<Server> {
  let n = 0, open = 0;
  const srv = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    open++; res.on("finish", () => open--);
    req.on("end", () => setTimeout(() => {
      const { method, params } = JSON.parse(body);
      if (++n <= (opts.limitFirst ?? 0) || open > (opts.maxAtOnce ?? Infinity)) { res.writeHead(429).end(); return; }
      counts[name] = (counts[name] ?? 0) + 1;
      if (opts.noArchive && method === "getTransaction") { // like a plan without history: HTTP 403 with a JSON error
        res.writeHead(403, { "content-type": "application/json" })
          .end(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32002, message: "Archive, Debug and Trace requests are not available on your current plan" } }));
        return;
      }
      const reply = (x: object) => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ jsonrpc: "2.0", id: 1, ...x }));
      if (method === "getTransaction") reply({ result: opts.noTx || params[0] === "missing" ? null : { slot: 1, from: name } });
      else if (method === "badParams") reply({ error: { code: -32602, message: "invalid params" } });
      else reply({ result: 42 });
    }, delayMs));
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r(srv)));
}

const results: [string, boolean, string][] = [];
const check = (name: string, ok: boolean, detail = "") => results.push([name, ok, detail]);

(async () => {
  const [a, b, c] = await Promise.all([fake("A", 5, { noTx: true }), fake("B", 60), fake("C", 5, { limitFirst: 5 })]);
  const url = (s: Server) => `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  const env = process.env;
  for (const k of Object.keys(env)) if (/^SOLANA_RPC_URL/.test(k)) delete env[k];
  env["SOLANA_RPC_URL"] = url(a); env["SOLANA_RPC_URL_2"] = `${url(b)}, ${url(c)}`; // a second variable may hold a list
  resetPool();
  check("three endpoints configured", rpcUrls().length === 3 && rpcHosts().split(",").length === 3 && !publicOnly() && defaultConcurrency() === 24, rpcHosts());

  // 4 rounds of 75 parallel requests, 700 ms apart (as a job spreads its requests over time): C cools down after its 429s, then rejoins.
  const got: number[] = []; let lastRoundC = 0;
  for (let r = 0; r < 4; r++) {
    const before = counts.C;
    got.push(...await mapLimit(Array.from({ length: 75 }, (_, i) => i), 24, () => rpc<number>("getSlot", [])));
    lastRoundC = counts.C - before;
    if (r < 3) await new Promise((res) => setTimeout(res, 700));
  }
  check("300 parallel requests all answered", got.length === 300 && got.every((x) => x === 42));
  check("every endpoint shared the work", counts.A > 0 && counts.B > 0 && counts.C > 0, JSON.stringify(counts));
  check("the fast endpoint took more than the slow one", counts.A > 2 * counts.B, JSON.stringify(counts));
  check("the rate-limited endpoint recovered and served requests", lastRoundC > 5, `last round ${lastRoundC}; ${JSON.stringify(counts)}`);

  const tx = await rpc<any>("getTransaction", ["abc", {}]);
  check("a transaction missing on one endpoint is found on another", tx?.from === "B" || tx?.from === "C", JSON.stringify(tx));
  check("a transaction missing everywhere is null", (await rpc("getTransaction", ["missing", {}])) === null);
  let thrown = "";
  try { await rpc("badParams", []); } catch (e) { thrown = (e as Error).message; }
  check("a permanent error is thrown at once", thrown.includes("-32602"), thrown);

  // An endpoint that answers 429 whenever more than 3 requests are open at once (a provider's rate limit): the pool learns it and nothing fails.
  counts.D = 0;
  const d = await fake("D", 20, { maxAtOnce: 3 });
  env["SOLANA_RPC_URL"] = url(d); delete env["SOLANA_RPC_URL_2"]; resetPool();
  let lost = 0;
  await mapLimit(Array.from({ length: 120 }, (_, i) => i), 16, () => rpc("getSlot", []).catch(() => { lost++; }));
  check("a strict rate limit is learned: all 120 requests answered, 16 at a time against a limit of 3", lost === 0 && counts.D === 120, `lost ${lost}, served ${counts.D}`);
  d.close();

  // An endpoint whose plan refuses history (getTransaction) but serves the rest: refused requests go elsewhere at once, nothing fails,
  // after 50 refusals it isn't asked for getTransaction any more, and it still serves getSlot.
  const g = await fake("G", 5, { noArchive: true }), h = await fake("H", 20);
  env["SOLANA_RPC_URL"] = `${url(g)},${url(h)}`; resetPool(); counts.G = 0; counts.H = 0;
  const txs = await mapLimit(Array.from({ length: 150 }, (_, i) => i), 8, () => rpc<any>("getTransaction", ["abc", {}]));
  const gAfter = counts.G;
  await mapLimit(Array.from({ length: 20 }, (_, i) => i), 4, () => rpc<any>("getTransaction", ["abc", {}]));
  check("a plan refusal goes to another endpoint: all 150 transactions found", txs.every((t) => t?.from === "H"), JSON.stringify(counts));
  check("after enough refusals the method isn't sent there any more", counts.G === gAfter && gAfter >= 50, `G ${gAfter} → ${counts.G}`);
  const before = counts.G;
  await mapLimit(Array.from({ length: 40 }, (_, i) => i), 8, () => rpc<number>("getSlot", []));
  check("the refusing endpoint still serves other methods", counts.G > before, `G getSlot ${counts.G - before}`);
  g.close(); h.close();

  env["SOLANA_RPC_URL"] = "0123456789abcdef"; resetPool();
  let bad = ""; try { rpcUrls(); } catch (e) { bad = (e as Error).message; }
  check("a bare API key instead of a URL is refused (and not echoed)", bad.includes("full URLs") && !bad.includes("0123456789abcdef"), bad);

  for (const s of [a, b, c]) s.close();
  let failed = 0;
  for (const [name, ok, detail] of results) { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `: ${detail}`}`); }
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
