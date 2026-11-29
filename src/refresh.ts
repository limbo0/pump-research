// `npm run refresh`: the mechanical part of "a new run finished": fetch, check run health, backtest the full runs.
//   npm run refresh -- [--no-fetch] [--min-collect 30]
// 1. Fetch the data branch (SSH, falling back to public HTTPS) and copy its runs into ./data.
// 2. Pick the full runs: v1 run files with >= --min-collect minutes of discovery (not the 10-minute test runs or smoke tests)
//    that have finished (endedAt set). Unfinished local runs (still recording, or crashed) are listed and left out.
// 3. Print a health table and flag problems (websocket gaps, short runs, no coins).
// 4. Backtest the picked runs → reports/<ts>.md (duplicates across overlapping runs are dropped by the backtest).
// 5. Say what's new since the last refresh (state in data/.refresh-state.json) and which report to compare with.
// The /new-run skill (.claude/skills/new-run) runs this, then interprets the report and updates FINDINGS.md.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { copyRuns, fetchDataBranch } from "./fetch-data";
import type { RunFile } from "./types";

const { values: a } = parseArgs({ strict: true, options: { "no-fetch": { type: "boolean", default: false }, "min-collect": { type: "string", default: "30" } } });
const STATE = "data/.refresh-state.json";
const iso = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 16).replace("T", " ");

// 1. Fetch
if (!a["no-fetch"]) {
  try { const via = fetchDataBranch(); console.log(`fetched the data branch via ${via}: ${copyRuns().length} run files → ./data`); }
  catch (e) { console.log(`WARNING: could not fetch the data branch (${(e as Error).message.split("\n")[0]}); using ./data as it is`); }
}

// 2. Pick full runs (one entry per run: a local .json and its pushed copy local-*.json.gz are the same run)
interface Run { file: string; rf: RunFile }
const runs: Run[] = [], skipped: string[] = [];
const seenStart = new Map<number, string>();
for (const f of existsSync("data") ? readdirSync("data").filter((x) => /\.json(\.gz)?$/.test(x)).sort() : []) {
  const file = join("data", f);
  let rf: RunFile;
  try { const raw = readFileSync(file); rf = JSON.parse((f.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8")); }
  catch { skipped.push(`${file}: unreadable`); continue; }
  if (rf.version !== 1 || !rf.run || !Array.isArray(rf.coins)) { skipped.push(`${file}: not a v1 run file`); continue; }
  if (rf.run.collectMin < Number(a["min-collect"])) { skipped.push(`${file}: test run (${rf.run.collectMin} min discovery)`); continue; }
  if (rf.run.endedAt === null) { skipped.push(`${file}: unfinished (still recording, or crashed) — started ${iso(rf.run.startedAt)} UTC, ${rf.coins.length} coins so far`); continue; }
  const twin = seenStart.get(rf.run.startedAt);
  if (twin) { skipped.push(`${file}: same run as ${twin}`); continue; }
  seenStart.set(rf.run.startedAt, file);
  runs.push({ file, rf });
}
runs.sort((x, y) => x.rf.run.startedAt - y.rf.run.startedAt);

// 3. Health
console.log(`\n## Runs (${runs.length} full)\n`);
console.log("| file | start (UTC) | hours | rpc host | ws gaps / reconnects | creates | tracked | completed | flags |");
console.log("|---|---|---|---|---|---|---|---|---|");
let problems = 0;
for (const { file, rf } of runs) {
  const r = rf.run, hours = (r.endedAt! - r.startedAt) / 3600, expected = (r.collectMin + r.followMin) / 60;
  const gapMin = r.wsGaps.reduce((s, g) => s + (g.to - g.from), 0) / 60;
  const flags = [
    hours < expected * 0.9 ? `short (${expected.toFixed(1)} h expected)` : "",
    gapMin > 1 ? `${gapMin.toFixed(0)} min without websocket` : "",
    r.wsReconnects > 3 ? "many reconnects" : "",
    rf.coins.length === 0 ? "no coins" : "",
  ].filter(Boolean);
  if (flags.length) problems++;
  console.log(`| ${file} | ${iso(r.startedAt)} | ${hours.toFixed(1)} | ${r.rpcHost} | ${r.wsGaps.length} / ${r.wsReconnects} | ${r.counts.creates} | ${r.counts.tracked} | ${rf.coins.filter((c) => c.completeAt !== null).length} | ${flags.join("; ") || "ok"} |`);
}
if (skipped.length) { console.log("\nLeft out:"); for (const s of skipped) console.log(`- ${s}`); }
if (problems) console.log(`\nWARNING: ${problems} run(s) flagged above; check them before trusting the results.`);
if (!runs.length) { console.log("\nno full runs to backtest"); process.exit(1); }

// 4. Backtest
const before = new Set(existsSync("reports") ? readdirSync("reports").filter((f) => f.endsWith(".md")) : []);
const bt = spawnSync("node_modules/.bin/tsx", ["src/backtest.ts", ...runs.map((r) => r.file)], { encoding: "utf8", maxBuffer: 1 << 26 });
if (bt.status !== 0) { console.log(`\nbacktest failed:\n${bt.stderr}`); process.exit(1); }
const report = readdirSync("reports").filter((f) => f.endsWith(".md") && !before.has(f)).sort().at(-1);
const previous = [...before].sort().at(-1);
const coinsLine = bt.stdout.split("\n").find((l) => l.startsWith("**")) ?? "";

// 5. What's new
const state: { runs: string[] } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { runs: [] };
const fresh = runs.map((r) => r.file).filter((f) => !state.runs.includes(f));
writeFileSync(STATE, JSON.stringify({ runs: runs.map((r) => r.file), report, at: new Date().toISOString() }, null, 1));
console.log(`\n## Backtest\n${coinsLine}`);
console.log(`report:   reports/${report}`);
console.log(`previous: ${previous ? `reports/${previous}` : "(none)"}`);
console.log(`new runs since the last refresh: ${fresh.length ? fresh.join(", ") : "none"}`);
