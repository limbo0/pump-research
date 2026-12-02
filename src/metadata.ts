// `npm run metadata -- [run files/dirs] [--min-dev-sol 2] [--max-dev-sol 5] [--concurrency 3] [--limit N]`
// Fetches each plain SOL coin's public metadata JSON (its `uri`) once and caches the fields that a launch chooses: socials (twitter, telegram,
// website, and whether the twitter link is a tweet or a profile), `createdOn`, description length, image host. No RPC, no keys: plain HTTPS GETs of
// public URLs. IPFS URIs go through the Pinata public gateway (ipfs.io and dweb.link refuse scripts). Cache: data/meta/metadata.json (gitignored),
// merged per mint; failed fetches are retried on the next run. Facts about what the dev published, not about outcomes (the reports join them).
import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "./runs";
import { coinType } from "./launches";
import type { RunFile } from "./types";

export interface Meta {
  fetchedAt: number; ok: boolean; error?: string;
  createdOn?: string; twitter?: string; telegram?: string; website?: string; descLen?: number; imageHost?: string;
}
export const META_FILE = "data/meta/metadata.json";
export function loadMeta(): Record<string, Meta> { try { return existsSync(META_FILE) ? JSON.parse(readFileSync(META_FILE, "utf8")) : {}; } catch { return {}; } }

/** "tweet" (a status link), "profile", "other link" or "none": what the twitter field points to. */
export const twitterKind = (m?: Meta) => !m?.ok ? "unknown" : !m.twitter ? "none" : /\/status(es)?\/\d+/.test(m.twitter) ? "tweet" : /^(https?:\/\/)?(www\.)?(x|twitter)\.com\/[A-Za-z0-9_]+\/?(\?.*)?$/.test(m.twitter) ? "profile" : "other link";

// IPFS gateways that answer scripts (2026-12-02): rotated per request, the next one tried on a refusal (429/403/5xx).
const GATEWAYS = ["https://ipfs.filebase.io/ipfs/", "https://4everland.io/ipfs/", "https://gateway.pinata.cloud/ipfs/"];
let gw = 0;
const urlsFor = (uri: string) => { const m = uri.match(/\/ipfs\/([A-Za-z0-9]+)/); if (!m) return [uri]; const k = gw++ % GATEWAYS.length; return [...GATEWAYS.slice(k), ...GATEWAYS.slice(0, k)].map((g) => g + m[1]); };
const hostOfUrl = (u?: string) => { try { return u ? new URL(u).host : undefined; } catch { return undefined; } };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 300) : undefined);

async function fetchMeta(uri: string): Promise<Meta> {
  const at = Math.round(Date.now() / 1000);
  let error = "";
  for (const url of urlsFor(uri)) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "pump-research/1.0", accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
      if (!r.ok) { error = `HTTP ${r.status}`; if (r.status === 404 && !url.includes("/ipfs/")) break; continue; }
      const j: any = JSON.parse(await r.text());
      return { fetchedAt: at, ok: true, createdOn: str(j.createdOn), twitter: str(j.twitter), telegram: str(j.telegram), website: str(j.website),
        descLen: typeof j.description === "string" ? j.description.length : 0, imageHost: hostOfUrl(str(j.image)) };
    } catch (e) { error = (e as Error).message.slice(0, 80); }
  }
  return { fetchedAt: at, ok: false, error };
}

if (require.main === module) {
  const { values: a, positionals } = parseArgs({ allowPositionals: true, options: {
    "min-dev-sol": { type: "string", default: "2" }, "max-dev-sol": { type: "string", default: "5" }, concurrency: { type: "string", default: "3" }, limit: { type: "string" } } });
  const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /^\d{8}-\d{4}\.json(\.gz)?$/.test(p.split("/").pop()!) ? [p] : [];
  const files = (positionals.length ? positionals : ["data"]).flatMap(walk).sort();
  const lo = Number(a["min-dev-sol"]), hi = Number(a["max-dev-sol"]);
  const todo = new Map<string, string>();
  for (const f of files) for (const c of readJson<RunFile>(f).coins) if (c.uri && coinType(c) === "plain SOL" && c.devSol0 > lo && c.devSol0 <= hi) todo.set(c.mint, c.uri);
  const cache = loadMeta();
  const missing = [...todo].filter(([m]) => !cache[m]?.ok);
  const list = a.limit ? missing.slice(0, Number(a.limit)) : missing;
  console.log(`metadata: ${todo.size} coins with a URI in ${lo}–${hi} SOL; ${todo.size - missing.length} cached; fetching ${list.length}`);
  let i = 0, ok = 0;
  const save = () => { mkdirSync("data/meta", { recursive: true }); writeFileSync(META_FILE, JSON.stringify(cache)); };
  const worker = async () => { while (i < list.length) { const [mint, uri] = list[i++]; cache[mint] = await fetchMeta(uri); if (cache[mint].ok) ok++; if (i % 100 === 0) { save(); console.log(`  ${i}/${list.length} (${ok} ok)`); } } };
  (async () => { await Promise.all(Array.from({ length: Number(a.concurrency) }, worker)); save(); console.log(`done: ${ok} of ${list.length} fetched → ${META_FILE}`); })();
}
