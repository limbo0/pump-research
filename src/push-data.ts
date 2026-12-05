// `npm run push-data`: upload locally recorded runs and real-dev ledgers to the `data` branch, next to the GitHub Actions ones.
//   npm run push-data -- [--dry-run] [--include-unfinished] [--min-collect 30] [--remote origin]
// Takes every v1 run file in ./data that is uncompressed (*.json: written by a local `npm run collect`), finished (endedAt set),
// and at least --min-collect minutes long (skips smoke tests). Each is gzipped to runs/local-YYYYMMDD-HHMM.json.gz (collector start, UTC).
// Uses a temporary detached worktree, so your checkout and branches are untouched. Needs push access (your SSH key).
// Ledgers (data/ledgers/<run id>.json, written by `npm run ledger`) go to ledgers/<run id>.json.gz, merged per coin with the copy already on the
// branch (the most recently checked coin wins), so a push never replaces newer facts fetched by GitHub Actions.
// Early-buyer files (data/early/<run id>.json, `npm run early-buyers`) go to early/<run id>.json.gz, merged per coin the same way.
// `npm run fetch-data` then brings local and GitHub runs together; the backtest drops duplicate coins from overlapping runs.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync, gunzipSync } from "node:zlib";
import { type BotFile, type EarlyFile, mergeBots, mergeEarly } from "./early-core";
import { type LedgerFile, mergeLedgers } from "./ledger-core";
import { discoveryMin, runId } from "./runs";
import type { RunFile } from "./types";

const { values: a } = parseArgs({ strict: true, options: {
  "dry-run": { type: "boolean", default: false }, "include-unfinished": { type: "boolean", default: false },
  "min-collect": { type: "string", default: "30" }, remote: { type: "string", default: "origin" },
} });
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const stamp = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

// 1. Pick the local runs.
const picked: { src: string; dest: string; gz: Buffer; coins: number }[] = [];
for (const f of existsSync("data") ? readdirSync("data").filter((x) => x.endsWith(".json")).sort() : []) {
  const src = join("data", f), text = readFileSync(src, "utf8");
  let rf: RunFile;
  try { rf = JSON.parse(text); } catch { console.log(`skip ${src}: not valid JSON (still being written?)`); continue; }
  if (rf.version !== 1 || !rf.run || !Array.isArray(rf.coins)) { console.log(`skip ${src}: not a v1 run file`); continue; }
  if (discoveryMin(rf.run) < Number(a["min-collect"])) { console.log(`skip ${src}: test run or stopped early (${discoveryMin(rf.run)} min discovery)`); continue; }
  if (rf.run.endedAt === null && !a["include-unfinished"]) { console.log(`skip ${src}: not finished (still running, or crashed: pass --include-unfinished)`); continue; }
  // The repo is public: refuse a file whose run info carries an RPC URL or key (the collector stores the host only).
  // Coins' metadata URIs are deployer-written public data and legitimately contain URLs, so they are left out of this check.
  const runInfo = JSON.stringify({ ...rf, coins: undefined });
  if (!/^[a-z0-9.-]+(:\d+)?(,[a-z0-9.-]+(:\d+)?)*$/i.test(rf.run.rpcHost) || /api[-_]?key|https?:\/\/|wss?:\/\//i.test(runInfo)) {
    console.error(`REFUSING ${src}: its run info contains a URL or "api-key" (rpcHost must be bare hosts)`); process.exit(1);
  }
  picked.push({ src, dest: `runs/local-${stamp(rf.run.startedAt)}.json.gz`, gz: gzipSync(text, { level: 9 }), coins: rf.coins.length });
}
// Ledgers written locally by `npm run ledger` (uncompressed); fetched copies (.json.gz) came from the branch.
const ledgers: { src: string; dest: string; lf: LedgerFile }[] = [];
for (const f of existsSync("data/ledgers") ? readdirSync("data/ledgers").filter((x) => x.endsWith(".json")).sort() : []) {
  const src = join("data/ledgers", f), text = readFileSync(src, "utf8");
  let lf: LedgerFile;
  try { lf = JSON.parse(text); } catch { console.log(`skip ${src}: not valid JSON (still being written?)`); continue; }
  if (lf.version !== 1 || !Array.isArray(lf.coins)) { console.log(`skip ${src}: not a v1 ledger`); continue; }
  if (/api[-_]?key|https?:\/\/|wss?:\/\//i.test(text)) { console.error(`REFUSING ${src}: it contains a URL or "api-key"`); process.exit(1); }
  ledgers.push({ src, dest: `ledgers/${runId(f)}.json.gz`, lf });
}
// Early-buyer files written by `npm run early-buyers` → early/<run id>.json.gz, merged per coin the same way.
const early: { src: string; dest: string; ef: EarlyFile }[] = [];
for (const f of existsSync("data/early") ? readdirSync("data/early").filter((x) => x.endsWith(".json")).sort() : []) {
  const src = join("data/early", f), text = readFileSync(src, "utf8");
  let ef: EarlyFile;
  try { ef = JSON.parse(text); } catch { console.log(`skip ${src}: not valid JSON (still being written?)`); continue; }
  if (ef.version !== 1 || !Array.isArray(ef.coins)) { console.log(`skip ${src}: not a v1 early-buyer file`); continue; }
  if (/api[-_]?key|https?:\/\/|wss?:\/\//i.test(text)) { console.error(`REFUSING ${src}: it contains a URL or "api-key"`); process.exit(1); }
  early.push({ src, dest: `early/${runId(f)}.json.gz`, ef });
}
// Shadow-mode sessions (`npm run shadow`, finished) → shadow/<name>.json.gz. Coins carry their metadata URI (public), so only the session
// header is checked for a URL or key, as for run files.
const shadows: { src: string; dest: string; gz: Buffer }[] = [];
for (const f of existsSync("data/shadow") ? readdirSync("data/shadow").filter((x) => x.endsWith(".json")).sort() : []) {
  const src = join("data/shadow", f);
  let sf: { kind?: string; endedAt?: number | null; coins?: unknown[] };
  try { sf = JSON.parse(readFileSync(src, "utf8")); } catch { console.log(`skip ${src}: not valid JSON (still being written?)`); continue; }
  if (sf.kind !== "shadow" || !Array.isArray(sf.coins)) { console.log(`skip ${src}: not a shadow file`); continue; }
  if (!sf.endedAt) { console.log(`skip ${src}: session not finished`); continue; }
  if (/api[-_]?key|https?:\/\/|wss?:\/\//i.test(JSON.stringify({ ...sf, coins: undefined }))) { console.error(`REFUSING ${src}: its header contains a URL or "api-key"`); process.exit(1); }
  shadows.push({ src, dest: `shadow/${f}.gz`, gz: gzipSync(JSON.stringify(sf), { level: 9 }) });
}
// The bot file written by `npm run bots` → bots/bots.json.gz, merged per (bot, coin).
let botFile: BotFile | null = null;
if (existsSync("data/bots/bots.json")) {
  const text = readFileSync("data/bots/bots.json", "utf8");
  if (/api[-_]?key|https?:\/\/|wss?:\/\//i.test(text)) { console.error("REFUSING data/bots/bots.json: it contains a URL or \"api-key\""); process.exit(1); }
  try { botFile = JSON.parse(text); } catch { console.log("skip data/bots/bots.json: not valid JSON (still being written?)"); }
}
// RPC usage snapshots (npm run rpc-usage / the jobs' budgets) → usage/history.json, merged by time: hosts and numbers only.
let usageHist: { at: string }[] | null = null;
if (existsSync("data/usage/history.json")) {
  const text = readFileSync("data/usage/history.json", "utf8");
  if (/api[-_]?key|https?:\/\/|wss?:\/\//i.test(text)) { console.error("REFUSING data/usage/history.json: it contains a URL or \"api-key\""); process.exit(1); }
  try { usageHist = JSON.parse(text); } catch { console.log("skip data/usage/history.json: not valid JSON"); }
}
if (!picked.length && !ledgers.length && !early.length && !shadows.length && !botFile && !usageHist) { console.log("nothing to push"); process.exit(0); }

// 2. Check out the data branch in a temporary worktree.
const repo = git(".", "rev-parse", "--show-toplevel");
git(repo, "fetch", "--quiet", a.remote!, "data");
const wt = mkdtempSync(join(tmpdir(), "pump-data-"));
try { pushRuns(); }
finally {
  try { git(repo, "worktree", "remove", "--force", wt); } catch { rmSync(wt, { recursive: true, force: true }); git(repo, "worktree", "prune"); }
}

function pushRuns() { // returns instead of exiting, so the worktree above is always removed
  git(repo, "worktree", "add", "--quiet", "--detach", wt, "FETCH_HEAD");
  const changed: string[] = [];
  for (const p of picked) {
    const dest = join(wt, p.dest);
    const same = existsSync(dest) && gunzipSync(readFileSync(dest)).equals(gunzipSync(p.gz));
    const state = same ? "unchanged" : existsSync(dest) ? "update" : "new";
    console.log(`${state.padEnd(9)} ${p.src} → ${p.dest} (${p.coins} coins, ${(p.gz.length / 1024).toFixed(0)} KB)`);
    if (same) continue;
    changed.push(p.dest);
    if (!a["dry-run"]) { mkdirSync(join(wt, "runs"), { recursive: true }); writeFileSync(dest, p.gz); }
  }
  for (const l of ledgers) {
    const dest = join(wt, l.dest);
    const onBranch: LedgerFile | null = existsSync(dest) ? JSON.parse(gunzipSync(readFileSync(dest)).toString("utf8")) : null;
    const merged = mergeLedgers(l.lf.run, onBranch, l.lf), text = JSON.stringify(merged);
    const same = onBranch !== null && JSON.stringify(mergeLedgers(l.lf.run, onBranch)) === text;
    console.log(`${(same ? "unchanged" : onBranch ? "update" : "new").padEnd(9)} ${l.src} → ${l.dest} (${merged.coins.length} coins)`);
    if (same) continue;
    changed.push(l.dest);
    if (!a["dry-run"]) { mkdirSync(join(wt, "ledgers"), { recursive: true }); writeFileSync(dest, gzipSync(text, { level: 9 })); }
  }
  for (const e of early) {
    const dest = join(wt, e.dest);
    const onBranch: EarlyFile | null = existsSync(dest) ? JSON.parse(gunzipSync(readFileSync(dest)).toString("utf8")) : null;
    const merged = mergeEarly(e.ef.run, e.ef.windowSec, onBranch, e.ef), text = JSON.stringify(merged);
    const same = onBranch !== null && JSON.stringify(mergeEarly(e.ef.run, e.ef.windowSec, onBranch)) === text;
    console.log(`${(same ? "unchanged" : onBranch ? "update" : "new").padEnd(9)} ${e.src} → ${e.dest} (${merged.coins.length} coins)`);
    if (same) continue;
    changed.push(e.dest);
    if (!a["dry-run"]) { mkdirSync(join(wt, "early"), { recursive: true }); writeFileSync(dest, gzipSync(text, { level: 9 })); }
  }
  for (const p of shadows) {
    const dest = join(wt, p.dest);
    const same = existsSync(dest) && gunzipSync(readFileSync(dest)).equals(gunzipSync(p.gz));
    console.log(`${(same ? "unchanged" : existsSync(dest) ? "update" : "new").padEnd(9)} ${p.src} → ${p.dest}`);
    if (same) continue;
    changed.push(p.dest);
    if (!a["dry-run"]) { mkdirSync(join(wt, "shadow"), { recursive: true }); writeFileSync(dest, p.gz); }
  }
  if (botFile) {
    const dest = join(wt, "bots/bots.json.gz");
    const onBranch: BotFile | null = existsSync(dest) ? JSON.parse(gunzipSync(readFileSync(dest)).toString("utf8")) : null;
    const merged = mergeBots(onBranch, botFile), text = JSON.stringify(merged);
    const same = onBranch !== null && JSON.stringify(mergeBots(onBranch)) === text;
    console.log(`${(same ? "unchanged" : onBranch ? "update" : "new").padEnd(9)} data/bots/bots.json → bots/bots.json.gz (${merged.pairs.length} pairs)`);
    if (!same) { changed.push("bots/bots.json.gz"); if (!a["dry-run"]) { mkdirSync(join(wt, "bots"), { recursive: true }); writeFileSync(dest, gzipSync(text, { level: 9 })); } }
  }
  if (usageHist) {
    const dest = join(wt, "usage/history.json");
    const onBranch: { at: string }[] = existsSync(dest) ? JSON.parse(readFileSync(dest, "utf8")) : [];
    const merged = [...new Map([...onBranch, ...usageHist].map((x) => [x.at, x])).values()].sort((x, y) => (x.at < y.at ? -1 : 1)).slice(-2000);
    // Compare the newest snapshot, not the count (2026-12-05 review: at the 2,000 cap the counts match and new snapshots were never pushed).
    if (merged.length !== onBranch.length || merged[merged.length - 1]?.at !== onBranch[onBranch.length - 1]?.at) {
      console.log(`update    data/usage/history.json → usage/history.json (${merged.length} snapshots)`);
      changed.push("usage/history.json");
      if (!a["dry-run"]) { mkdirSync(join(wt, "usage"), { recursive: true }); writeFileSync(dest, JSON.stringify(merged, null, 1)); }
    }
  }
  if (!changed.length || a["dry-run"]) { console.log(a["dry-run"] ? `dry run: ${changed.length} file(s) would be pushed` : "nothing new to push"); return; }

  // 3. Commit and push; if GitHub Actions pushed meanwhile, rebase onto it and retry.
  git(wt, "add", ...changed);
  git(wt, "commit", "--quiet", "-m", `data: ${changed.length === 1 ? changed[0] : `${changed.length} files (${changed.join(", ").slice(0, 200)})`}`);
  for (let i = 0; ; i++) {
    try { git(wt, "push", "--quiet", a.remote!, "HEAD:refs/heads/data"); break; }
    catch (e) {
      if (i >= 2) throw e;
      console.log("push rejected (the branch moved), rebasing and retrying");
      git(wt, "fetch", "--quiet", a.remote!, "data"); git(wt, "rebase", "--quiet", "FETCH_HEAD");
    }
  }
  console.log(`pushed ${changed.length} file(s) to ${a.remote}/data`);
}
