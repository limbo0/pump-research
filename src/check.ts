// `npm run check`: one offline command that verifies the whole project. No network, no secrets; ~1 min.
//   1. typecheck (tsc)
//   2. guard hook tests (.claude/hooks/test.sh)
//   3. curve.ts vs the Pump SDK on the accounts snapshot in test/fixtures/pump-accounts.json
//   4. backtest regression: the full backtest on test/fixtures/runs must reproduce test/expected/backtest.md exactly
//
//   npm run check                 # run all; exit 1 if anything fails
//   npm run check -- --update     # after an INTENDED change to results: rewrite test/expected/backtest.md (review the diff first!)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { PUMP_SDK } from "@pump-fun/pump-sdk";
import { compareWithSdk } from "./curve-sdk";
import { sdkInfo } from "./rpc";

const { values: a } = parseArgs({ strict: true, options: { update: { type: "boolean", default: false } } });
const EXPECTED = "test/expected/backtest.md";
const FIXTURES = ["test/fixtures/runs/plain-sample.json.gz", "test/fixtures/runs/all-types-sample.json.gz", "test/fixtures/runs/overlap-copy.json.gz"];
const results: [string, boolean, string][] = [];
const run = (cmd: string, args: string[]) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, timeout: 300_000 });

// 1. Typecheck
{
  const r = run("node_modules/.bin/tsc", ["-p", "."]);
  results.push(["typecheck", r.status === 0, r.status === 0 ? "tsc clean" : (r.stdout + r.stderr).trim().split("\n").slice(0, 15).join("\n")]);
}
// 2. Guard hook tests
{
  const r = run("bash", [".claude/hooks/test.sh"]);
  results.push(["guard hook tests", r.status === 0, (r.stdout + r.stderr).trim().split("\n").slice(-15).join("\n")]);
}
// 3. Curve math vs SDK, offline
{
  const snap = JSON.parse(readFileSync("test/fixtures/pump-accounts.json", "utf8"));
  const params = { g: PUMP_SDK.decodeGlobal(sdkInfo(snap.global.data)), fc: PUMP_SDK.decodeFeeConfig(sdkInfo(snap.feeConfig.data)) };
  const { mismatches, buys, sells } = compareWithSdk(params);
  results.push(["curve.ts vs SDK (snapshot " + snap.fetchedAt.slice(0, 10) + ")", mismatches.length === 0,
    mismatches.length ? mismatches.slice(0, 5).join("\n") : `${buys} buys + ${sells} sells match to the lamport`]);
}
// 4. Backtest regression (seeded, so the output is exactly repeatable; the timestamped title line is dropped)
{
  const r = run("node_modules/.bin/tsx", ["src/backtest.ts", ...FIXTURES, "--no-report", "--seed", "1"]);
  const got = r.stdout.split("\n").filter((l) => !l.startsWith("# Dev sell-strategy backtest")).join("\n").trimEnd() + "\n";
  if (r.status !== 0) results.push(["backtest regression", false, `backtest crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else if (a.update || !existsSync(EXPECTED)) {
    writeFileSync(EXPECTED, got);
    results.push(["backtest regression", true, `wrote ${EXPECTED} (${got.split("\n").length} lines): review it with git diff before committing`]);
  } else {
    const want = readFileSync(EXPECTED, "utf8");
    if (got === want) results.push(["backtest regression", true, `output identical to ${EXPECTED}`]);
    else {
      const g = got.split("\n"), w = want.split("\n"), diffs: string[] = [];
      for (let i = 0; i < Math.max(g.length, w.length) && diffs.length < 12; i++)
        if (g[i] !== w[i]) diffs.push(`line ${i + 1}\n  expected: ${w[i] ?? "(none)"}\n  got:      ${g[i] ?? "(none)"}`);
      results.push(["backtest regression", false, `${diffs.join("\n")}\nIf this change is intended: npm run check -- --update, then record it in FINDINGS.md.`]);
    }
  }
}

let failed = 0;
for (const [name, ok, detail] of results) {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}\n${detail.split("\n").map((l) => `      ${l}`).join("\n")}`);
}
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks pass");
process.exit(failed ? 1 : 0);
