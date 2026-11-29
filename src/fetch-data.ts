// `npm run fetch-data`: copy every run file from the `data` branch into ./data (read-only on the branch).
// Fetches from `origin` (SSH) without prompting; if that fails (no SSH key loaded, e.g. in Claude's shell), falls back to the
// public HTTPS URL of the same GitHub repo. The repo is public, so HTTPS needs no credentials.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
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

/** Copies runs/*.json.gz from FETCH_HEAD into ./data; returns the copied file names. */
export function copyRuns(): string[] {
  const files = git("ls-tree", "-r", "--name-only", "FETCH_HEAD").toString().split("\n").filter((f) => /^runs\/.+\.json\.gz$/.test(f));
  mkdirSync("data", { recursive: true });
  for (const f of files) writeFileSync(join("data", basename(f)), git("show", `FETCH_HEAD:${f}`));
  return files.map((f) => basename(f));
}

if (require.main === module) {
  const via = fetchDataBranch();
  console.log(`${copyRuns().length} run files → ./data (fetched via ${via})`);
}
