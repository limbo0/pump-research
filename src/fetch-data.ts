// `npm run fetch-data`: copy every run file (runs/), real-dev ledger (ledgers/) and early-buyer file (early/) from the `data` branch into ./data (read-only on the branch).
// Fetches from `origin` (SSH) without prompting; if that fails (no SSH key loaded, e.g. in Claude's shell), falls back to the
// public HTTPS URL of the same GitHub repo. The repo is public, so HTTPS needs no credentials.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "buffer", maxBuffer: 1 << 30 });

/** Fetches the data branch into FETCH_HEAD; returns how ("origin" or "https"), or throws if both fail. */
export function fetchDataBranch(): string {
  const quiet = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: "ssh -o BatchMode=yes -o ConnectTimeout=10" };
  const viaOrigin = spawnSync("git", ["fetch", "--quiet", "origin", "data"], { env: quiet, encoding: "utf8", timeout: 60_000 });
  if (viaOrigin.status === 0) return "origin";
  const origin = git("remote", "get-url", "origin").toString().trim();
  const m = origin.match(/github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/);
  if (!m) throw new Error(`fetch from origin failed and ${origin} is not a GitHub URL: ${viaOrigin.stderr.trim()}`);
  const viaHttps = spawnSync("git", ["fetch", "--quiet", `https://github.com/${m[1]}.git`, "data"], { env: quiet, encoding: "utf8", timeout: 120_000 });
  if (viaHttps.status !== 0) throw new Error(`fetch failed over SSH and HTTPS: ${viaHttps.stderr.trim()}`);
  return "https";
}

/** Copies runs/*.json.gz into ./data and ledgers/*.json.gz into ./data/ledgers from FETCH_HEAD; returns the copied run file names. */
export function copyRuns(): string[] {
  const all = git("ls-tree", "-r", "--name-only", "FETCH_HEAD").toString().split("\n");
  const files = all.filter((f) => /^runs\/.+\.json\.gz$/.test(f)), ledgers = all.filter((f) => /^ledgers\/.+\.json\.gz$/.test(f));
  mkdirSync("data/ledgers", { recursive: true });
  for (const f of files) writeFileSync(join("data", basename(f)), git("show", `FETCH_HEAD:${f}`));
  // A local data/ledgers/<id>.json may be newer than the fetched .json.gz: readers merge both per coin (latest checkedAt wins).
  for (const f of ledgers) writeFileSync(join("data/ledgers", basename(f)), git("show", `FETCH_HEAD:${f}`));
  copied.ledgers = ledgers.length;
  const early = all.filter((f) => /^early\/.+\.json\.gz$/.test(f));
  if (early.length) mkdirSync("data/early", { recursive: true });
  for (const f of early) writeFileSync(join("data/early", basename(f)), git("show", `FETCH_HEAD:${f}`));
  copied.early = early.length;
  const shadow = all.filter((f) => /^shadow\/.+\.json\.gz$/.test(f));
  if (shadow.length) mkdirSync("data/shadow", { recursive: true });
  for (const f of shadow) writeFileSync(join("data/shadow", basename(f)), git("show", `FETCH_HEAD:${f}`));
  copied.shadow = shadow.length;
  // Merged by time with the local copy (2026-12-05 review: overwriting lost local snapshots not pushed yet), capped as push-data does.
  if (all.includes("usage/history.json")) {
    mkdirSync("data/usage", { recursive: true }); const f = "data/usage/history.json";
    const branch: { at: string }[] = JSON.parse(git("show", "FETCH_HEAD:usage/history.json").toString("utf8"));
    let local: { at: string }[] = []; try { if (existsSync(f)) local = JSON.parse(readFileSync(f, "utf8")); } catch { local = []; }
    const merged = [...new Map([...branch, ...local].map((x) => [x.at, x])).values()].sort((x, y) => (x.at < y.at ? -1 : 1)).slice(-2000);
    writeFileSync(f, JSON.stringify(merged, null, 1)); }
  if (all.includes("bots/bots.json.gz")) { mkdirSync("data/bots", { recursive: true }); writeFileSync("data/bots/bots.json.gz", git("show", "FETCH_HEAD:bots/bots.json.gz")); }
  return files.map((f) => basename(f));
}
export const copied = { ledgers: 0, early: 0, shadow: 0 };

if (require.main === module) {
  const via = fetchDataBranch();
  console.log(`${copyRuns().length} run files → ./data, ${copied.ledgers} ledger files → ./data/ledgers, ${copied.early} early-buyer files → ./data/early, ${copied.shadow} shadow sessions → ./data/shadow (fetched via ${via})`);
}
