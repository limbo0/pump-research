// `npm run check`: one offline command that verifies the whole project. No network, no secrets; ~1 min.
//   1. typecheck (tsc)
//   2. guard hook tests (.claude/hooks/test.sh)
//   3. curve.ts vs the Pump SDK on the accounts snapshot in test/fixtures/pump-accounts.json
//   4. backtest regression: the full backtest on test/fixtures/runs must reproduce test/expected/backtest.md exactly,
//      and its like-for-like mode (--dev-buy real) test/expected/backtest-real.md
//   5. ledger parser: real raw transactions (test/fixtures/txs.json.gz) must parse to test/expected/ledger-txs.json
//   6. deployers regression: the real-dev report on test/fixtures/ledgers must reproduce test/expected/deployers.md exactly
//   6b. launch-rules regression: the rule search on the same fixture (--min-n 3) must reproduce test/expected/launch-rules.md exactly
//   6c. launch-model regression: the model on the same fixture must reproduce test/expected/launch-model.md exactly
//   7. early-buyers regression: the early-buyer report on test/fixtures/early (8 real coins) must reproduce test/expected/early.md exactly
//   7b. plan regression: the launch-plan report (risk replay included) on the same fixture (--tool any) must reproduce test/expected/plan.md exactly
//   7c. shadow regression: the shadow report on test/fixtures/shadow (one real session) must reproduce test/expected/shadow.md exactly
//   7d. risk replay (test/risk.ts): fixture dev sells reproduced from the rebuilt curve state, synthetic fired / no-buyer / slot / clamp / bankroll cases
//   8. bots regression: the bot report on the same fixture (+ test/fixtures/early/bots) must reproduce test/expected/bots.md exactly
//   9. RPC endpoint pool (test/rpc-pool.ts): load sharing, failover, cooldown, missing-tx retry, against local fake servers (no network)
//
//   npm run check                 # run all; exit 1 if anything fails
//   npm run check -- --update     # after an INTENDED change to results: rewrite the test/expected/ files (review the diff first!)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { PUMP_SDK } from "@pump-fun/pump-sdk";
import { compareWithSdk } from "./curve-sdk";
import { sdkInfo } from "./rpc";
import { parseTx } from "./ledger-core";
import { readJson } from "./runs";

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
/** Compares output with an expected file (or writes it with --update / when missing); lists the first changed lines. */
function regress(name: string, got: string, expected: string) {
  if (a.update || !existsSync(expected)) {
    writeFileSync(expected, got);
    results.push([name, true, `wrote ${expected} (${got.split("\n").length} lines): review it with git diff before committing`]);
    return;
  }
  const want = readFileSync(expected, "utf8");
  if (got === want) { results.push([name, true, `output identical to ${expected}`]); return; }
  const g = got.split("\n"), w = want.split("\n"), diffs: string[] = [];
  for (let i = 0; i < Math.max(g.length, w.length) && diffs.length < 12; i++)
    if (g[i] !== w[i]) diffs.push(`line ${i + 1}\n  expected: ${w[i] ?? "(none)"}\n  got:      ${g[i] ?? "(none)"}`);
  results.push([name, false, `${diffs.join("\n")}\nIf this change is intended: npm run check -- --update, then record it in FINDINGS.md.`]);
}
const dropTitle = (out: string, title: string) => out.split("\n").filter((l) => !l.startsWith(title)).join("\n").trimEnd() + "\n";

// 4. Backtest regression (seeded, so the output is exactly repeatable; the timestamped title line is dropped)
{
  const r = run("node_modules/.bin/tsx", ["src/backtest.ts", ...FIXTURES, "--no-report", "--seed", "1"]);
  if (r.status !== 0) results.push(["backtest regression", false, `backtest crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("backtest regression", dropTitle(r.stdout, "# Dev sell-strategy backtest"), EXPECTED);
  // Like for like (--dev-buy real): our dev buys what each coin's real dev bought; results per 1 SOL spent.
  const rr = run("node_modules/.bin/tsx", ["src/backtest.ts", ...FIXTURES, "--dev-buy", "real", "--no-report", "--seed", "1"]);
  if (rr.status !== 0) results.push(["backtest like-for-like regression", false, `backtest crashed:\n${rr.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("backtest like-for-like regression", dropTitle(rr.stdout, "# Dev sell-strategy backtest"), "test/expected/backtest-real.md");
}
// 5. Ledger parser on real raw transactions (create, sell, a mixed tx, a truncated-log Mayhem tx, a deployer ≠ creator create)
{
  const txs = readJson<{ why: string; sig: string; mint: string; wallets: string[]; tx: any }[]>("test/fixtures/txs.json.gz");
  const got = JSON.stringify(txs.map((t) => ({ why: t.why, parsed: parseTx(t.tx, t.sig, t.mint, t.wallets) })), null, 1) + "\n";
  regress(`ledger parser (${txs.length} real txs)`, got, "test/expected/ledger-txs.json");
}
// 6. Real-dev report regression on the fixture ledgers (pure: no RPC, no clock except the title line)
{
  const r = run("node_modules/.bin/tsx", ["src/deployers.ts", "test/fixtures/ledgers", "--runs", "test/fixtures/runs", "--no-report"]);
  if (r.status !== 0) results.push(["deployers regression", false, `deployers crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("deployers regression", dropTitle(r.stdout, "# Real devs: wins and losses"), "test/expected/deployers.md");
}

// 6b. Launch-rule search regression on the same fixture (small groups allowed so the tables fill)
{
  const r = run("node_modules/.bin/tsx", ["src/launch-rules.ts", "test/fixtures/ledgers", "--runs", "test/fixtures/runs", "--min-n", "3", "--top", "10", "--no-report"]);
  if (r.status !== 0) results.push(["launch-rules regression", false, `launch-rules crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("launch-rules regression", dropTitle(r.stdout, "# Launch rules"), "test/expected/launch-rules.md");
}

// 6c. Launch model regression on the same fixture (deterministic: Newton's method from zero)
{
  const r = run("node_modules/.bin/tsx", ["src/launch-model.ts", "test/fixtures/ledgers", "--runs", "test/fixtures/runs", "--no-report"]);
  if (r.status !== 0) results.push(["launch-model regression", false, `launch-model crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("launch-model regression", dropTitle(r.stdout, "# Launch model"), "test/expected/launch-model.md");
}

// 7. Early-buyer report regression on the fixture coins (pure: no RPC, no clock except the title line)
{
  const r = run("node_modules/.bin/tsx", ["src/early-report.ts", "test/fixtures/early/coins", "--ledgers", "test/fixtures/early/ledgers", "--no-report"]);
  if (r.status !== 0) results.push(["early-buyers regression", false, `early-report crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("early-buyers regression", dropTitle(r.stdout, "# Early buyers"), "test/expected/early.md");
}
// 7b. Launch-plan report on the fixture coins. The fixture runs predate recorded metadata URIs, so `--tool any` (every launch tool): 2 round coins,
// which also run the risk replay (its other paths: test/risk.ts, step 7d).
{
  const r = run("node_modules/.bin/tsx", ["src/plan.ts", "test/fixtures/early/coins", "--ledgers", "test/fixtures/early/ledgers", "--runs", "test/fixtures/runs", "--tool", "any", "--meta", "none", "--no-report"]);
  if (r.status !== 0) results.push(["plan regression", false, `plan crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("plan regression", dropTitle(r.stdout, "# The launch plan"), "test/expected/plan.md");
}
// 7c. Shadow-mode report on a real 8-minute session (2 spec launches; early facts of one of them, fetched from the session file: the join)
{
  const r = run("node_modules/.bin/tsx", ["src/shadow-report.ts", "test/fixtures/shadow", "--early", "test/fixtures/shadow-early", "--no-report"]);
  if (r.status !== 0) results.push(["shadow regression", false, `shadow-report crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("shadow regression", dropTitle(r.stdout, "# Shadow mode"), "test/expected/shadow.md");
}
// 8. Bot report regression (offline: --report-only on the fixture's early coins and fetched bot pairs)
{
  const r = run("node_modules/.bin/tsx", ["src/bots.ts", "test/fixtures/early/coins", "--ledgers", "test/fixtures/early/ledgers", "--bots-dir", "test/fixtures/early/bots", "--report-only", "--no-report"]);
  if (r.status !== 0) results.push(["bots regression", false, `bots crashed:\n${r.stderr.trim().split("\n").slice(-10).join("\n")}`]);
  else regress("bots regression", dropTitle(r.stdout, "# Early-buying bots"), "test/expected/bots.md");
}
// 9. RPC endpoint pool against three local fake RPC servers (no network)
{
  const rr = run("node_modules/.bin/tsx", ["test/risk.ts"]); // 7d. the risk replay (src/risk.ts): fixture sells reproduced, synthetic paths
  results.push(["risk replay", rr.status === 0, rr.status === 0 ? "fixture dev sells reproduced, fired / no-buyer / slot / clamp / bankroll paths (test/risk.ts)" : (rr.stdout + rr.stderr).trim().split("\n").filter((l) => !l.startsWith("ok")).join("\n")]);
  const r = run("node_modules/.bin/tsx", ["test/rpc-pool.ts"]);
  results.push(["RPC endpoint pool", r.status === 0, r.status === 0 ? "load shared, failover and retries work (test/rpc-pool.ts)" : (r.stdout + r.stderr).trim().split("\n").filter((l) => !l.startsWith("ok")).join("\n")]);
}
// 10. `npm run json` (2026-12-05): a .json.gz fixture through jq with a filter; skipped where jq isn't installed.
{
  const hasJq = run("jq", ["--version"]).status === 0;
  if (!hasJq) results.push(["json viewer (jq)", true, "skipped (no jq on PATH)"]);
  else {
    const r = run("node_modules/.bin/tsx", ["src/json.ts", "test/fixtures/early/coins/plain-sample.json.gz", ".coins | length"]);
    const ok = r.status === 0 && /^\d+$/.test(r.stdout.trim());
    results.push(["json viewer (jq)", ok, ok ? `test/fixtures/early/coins/plain-sample.json.gz '.coins | length' → ${r.stdout.trim()}` : (r.stdout + r.stderr).trim()]);
  }
}

let failed = 0;
for (const [name, ok, detail] of results) {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}\n${detail.split("\n").map((l) => `      ${l}`).join("\n")}`);
}
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks pass");
process.exit(failed ? 1 : 0);
