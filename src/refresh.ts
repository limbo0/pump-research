// `npm run refresh`: the mechanical part of "a new run finished": fetch, check run health, backtest the full runs.
//   npm run refresh -- [--no-fetch] [--min-collect 30]
// 1. Fetch the data branch (SSH, falling back to public HTTPS) and copy its runs into ./data.
// 2. Pick the full runs: v1 run files with >= --min-collect minutes of discovery (not the 10-minute test runs or smoke tests)
//    that have finished (endedAt set). Unfinished local runs (still recording, or crashed) are listed and left out.
// 3. Print a health table and flag problems (websocket gaps, short runs, no coins).
// 4. Backtest the picked runs → reports/<ts>.md (simulation; duplicates across overlapping runs are dropped by the backtest).
// 5. If there are real-dev ledgers (data/ledgers, from the data branch or `npm run ledger`): `npm run deployers` → reports/deployers-<ts>.md (facts).
//     Then `npm run launch-rules` → reports/launch-rules-<ts>.md (facts: launch choices scored out of sample) and `npm run launch-model` → reports/launch-model-<ts>.md (P(win | launch choices), a model estimate).
// 5b. If there are early-buyer files (data/early): `npm run early-report` → reports/early-<ts>.md (facts), the bots report, and `npm run plan` → reports/plan-<ts>.md (the launch spec scored on facts).
// 6. Say what's new since the last refresh (state in data/.refresh-state.json) and which reports to compare with.
// The /new-run skill (.claude/skills/new-run) runs this, then interprets the report and updates FINDINGS.md.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { copied, copyRuns, fetchDataBranch } from "./fetch-data";
import { pickFullRuns } from "./runs";
import { istTime } from "./time";

const { values: a } = parseArgs({ strict: true, options: { "no-fetch": { type: "boolean", default: false }, "min-collect": { type: "string", default: "30" } } });
const STATE = "data/.refresh-state.json";
const iso = (unix: number) => istTime(unix);

// 1. Fetch
if (!a["no-fetch"]) {
  try { const via = fetchDataBranch(); console.log(`fetched the data branch via ${via}: ${copyRuns().length} run files → ./data, ${copied.ledgers} ledgers → ./data/ledgers, ${copied.early} early-buyer files → ./data/early`); }
  catch (e) { console.log(`WARNING: could not fetch the data branch (${(e as Error).message.split("\n")[0]}); using ./data as it is`); }
}

// 2. Pick full runs
const { runs, skipped } = pickFullRuns("data", Number(a["min-collect"]));

// 3. Health
console.log(`\n## Runs (${runs.length} full)\n`);
console.log("| file | start (IST) | hours | rpc host | ws gaps / reconnects | creates | tracked | completed | flags |");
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
const isBacktest = (f: string) => /^\d{8}-\d{4}\.md$/.test(f), isDeployers = (f: string) => /^deployers-\d{8}-\d{4}\.md$/.test(f);
const report = readdirSync("reports").filter((f) => isBacktest(f) && !before.has(f)).sort().at(-1);
const previous = [...before].filter(isBacktest).sort().at(-1);

// 5. Real-dev report (facts), when ledgers exist
const hasLedgers = existsSync("data/ledgers") && readdirSync("data/ledgers").some((f) => /\.json(\.gz)?$/.test(f));
let depReport: string | undefined;
if (hasLedgers) {
  const dp = spawnSync("node_modules/.bin/tsx", ["src/deployers.ts", "data/ledgers", "--runs", "data"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (dp.status !== 0) console.log(`\ndeployers failed:\n${dp.stderr}`);
  else depReport = readdirSync("reports").filter((f) => isDeployers(f) && !before.has(f)).sort().at(-1);
  const lr = spawnSync("node_modules/.bin/tsx", ["src/launch-rules.ts", "data/ledgers", "--runs", "data"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (lr.status !== 0) console.log(`\nlaunch-rules failed:\n${lr.stderr}`);
  const lm = spawnSync("node_modules/.bin/tsx", ["src/launch-model.ts", "data/ledgers", "--runs", "data"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (lm.status !== 0) console.log(`\nlaunch-model failed:\n${lm.stderr}`);
}
const depPrevious = [...before].filter(isDeployers).sort().at(-1);
// 5b. Early buyers (facts), when early-buyer files exist (from `npm run early-buyers` or the data branch)
const isEarly = (f: string) => /^early-\d{8}-\d{4}\.md$/.test(f);
const hasEarly = existsSync("data/early") && readdirSync("data/early").some((f) => /\.json(\.gz)?$/.test(f));
let earlyReport: string | undefined;
if (hasEarly) {
  const er = spawnSync("node_modules/.bin/tsx", ["src/early-report.ts", "data/early", "--ledgers", "data/ledgers"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (er.status !== 0) console.log(`\nearly-report failed:\n${er.stderr}`);
  else earlyReport = readdirSync("reports").filter((f) => isEarly(f) && !before.has(f)).sort().at(-1);
  // Bots (facts): registry, entries, exits and P&L of wallets that buy early across unrelated deployers (offline; fetched pairs from data/bots).
  const bt2 = spawnSync("node_modules/.bin/tsx", ["src/bots.ts", "data/early", "--ledgers", "data/ledgers", "--report-only"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (bt2.status !== 0) console.log(`\nbots report failed:\n${bt2.stderr}`);
  // The launch plan (facts): the current spec's two halves (buying comes / devs who did it won), time split and per day.
  const pl = spawnSync("node_modules/.bin/tsx", ["src/plan.ts", "data/early", "--ledgers", "data/ledgers", "--runs", "data"], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (pl.status !== 0) console.log(`\nplan report failed:\n${pl.stderr}`);
}
const coinsLine = bt.stdout.split("\n").find((l) => l.startsWith("**")) ?? "";

// 6. What's new
const state: { runs: string[] } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { runs: [] };
const fresh = runs.map((r) => r.file).filter((f) => !state.runs.includes(f));
writeFileSync(STATE, JSON.stringify({ runs: runs.map((r) => r.file), report, depReport, earlyReport, at: new Date().toISOString() }, null, 1));
console.log(`\n## Backtest\n${coinsLine}`);
console.log(`report:   reports/${report}`);
console.log(`previous: ${previous ? `reports/${previous}` : "(none)"}`);
console.log(`\n## Real devs (on-chain facts)`);
if (!hasLedgers) console.log("no ledgers yet (the ledger workflow writes them to the data branch; locally: npm run ledger)");
else { console.log(`report:   ${depReport ? `reports/${depReport}` : "(failed)"}`); console.log(`previous: ${depPrevious ? `reports/${depPrevious}` : "(none)"}`);
  console.log(`rules:    ${readdirSync("reports").filter((f) => /^launch-rules-/.test(f) && !before.has(f)).sort().at(-1) ?? "(failed)"}`);
  console.log(`model:    ${readdirSync("reports").filter((f) => /^launch-model-/.test(f) && !before.has(f)).sort().at(-1) ?? "(failed)"}`); }
if (hasEarly) console.log(`\n## Early buyers and bots (on-chain facts)\nreport:   ${earlyReport ? `reports/${earlyReport}` : "(failed)"}\nbots:     ${readdirSync("reports").filter((f) => /^bots-/.test(f) && !before.has(f)).sort().at(-1) ?? "(none)"}\nplan:     ${readdirSync("reports").filter((f) => /^plan-/.test(f) && !before.has(f)).sort().at(-1) ?? "(none)"}`);
console.log(`new runs since the last refresh: ${fresh.length ? fresh.join(", ") : "none"}`);
