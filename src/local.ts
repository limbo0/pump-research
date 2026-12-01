// `npm run local`: do on your own computer what the two GitHub workflows do, in the same order (read-only on Solana).
//   npm run local                       # all: collect (180 + 120 min) → push the run → fetch → ledger → push the ledgers
//   npm run local -- collect            # only the `collect` workflow: record, then push the run
//   npm run local -- ledger             # only the `ledger` workflow: fetch → ledger → push the ledgers
//   options: --collect-min 180 --follow-min 120 --ledger-args="--limit 50" (with "=": the value starts with --) --no-push
//   env: SOLANA_RPC_URL, SOLANA_RPC_URL_2, … (yours, from your shell: never printed, only the hosts; several endpoints share the work)
// Before starting it checks: the RPC host, whether a GitHub collect/ledger run is going on now (needs `gh`; overlapping is safe, just
// duplicate work), and whether pushing to the `data` branch will work (your SSH key), so a 5-hour run doesn't end in a failed push.
// The collector runs under `systemd-inhibit` (when available) so the computer doesn't sleep. Ctrl-C once stops collecting early:
// the run is saved as finished and the remaining steps still run (a run with < 30 min of discovery isn't pushed). Ctrl-C twice aborts.
import { spawn, spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { publicOnly, rpcHosts, rpcUrls } from "./rpc";

const { values: a, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
  "collect-min": { type: "string", default: "180" }, "follow-min": { type: "string", default: "120" },
  "ledger-args": { type: "string", default: "" }, "no-push": { type: "boolean", default: false },
} });
const mode = positionals[0] ?? "all";
if (!["all", "collect", "ledger"].includes(mode) || positionals.length > 1) {
  console.error("usage: npm run local -- [all|collect|ledger] [--collect-min 180] [--follow-min 120] [--ledger-args=\"…\"] [--no-push]"); process.exit(2);
}
const doCollect = mode !== "ledger", doLedger = mode !== "collect", push = !a["no-push"];
const has = (cmd: string) => spawnSync("sh", ["-c", `command -v ${cmd}`], { stdio: "ignore" }).status === 0;
const hhmm = (ms: number) => new Date(ms).toISOString().slice(11, 16) + " UTC";

let interrupts = 0, lastInt = 0;
process.on("SIGINT", () => { // the child gets the same Ctrl-C: the collector saves and exits, then the next steps run
  // One keypress arrives more than once (the terminal signals the whole process group, and tsx forwards it again): count presses 1.5 s apart.
  if (Date.now() - lastInt < 1500) return;
  lastInt = Date.now();
  if (++interrupts >= 2) { console.log("\nlocal: aborted (second Ctrl-C)"); process.exit(130); }
  console.log("\nlocal: Ctrl-C: the current step stops; the remaining steps still run (Ctrl-C again to abort)");
});

function step(title: string, cmd: string, args: string[]): Promise<boolean> {
  console.log(`\n=== ${title} (${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC)`);
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { stdio: "inherit" });
    p.on("error", (e) => { console.error(`local: ${e.message}`); resolve(false); });
    p.on("exit", (code) => { if (code) console.error(`local: "${title}" exited with ${code}`); resolve(code === 0); });
  });
}
const npm = (title: string, ...args: string[]) => step(title, "npm", ["run", "--silent", ...args]);

function preflight() {
  console.log(`local: ${mode}; RPC ${rpcHosts()} (${rpcUrls().length} endpoint${rpcUrls().length > 1 ? "s, the work is shared" : ""})${push ? "" : "; --no-push: results stay in ./data"}`);
  if (publicOnly()) console.log("  ! SOLANA_RPC_URL is not set: the public RPC drops coins while collecting and rate-limits the ledger heavily (set it in your shell first)");
  if (has("gh")) {
    const r = spawnSync("gh", ["run", "list", "-L", "20", "--json", "workflowName,status,createdAt,url"], { encoding: "utf8" });
    if (r.status === 0) {
      const busy = (JSON.parse(r.stdout) as any[]).filter((x) => ["collect", "ledger"].includes(x.workflowName) && ["in_progress", "queued"].includes(x.status));
      for (const x of busy) console.log(`  ! GitHub ${x.workflowName} is ${x.status} (started ${x.createdAt.slice(0, 16).replace("T", " ")} UTC): fine to overlap`
        + ` (duplicate coins are dropped, ledgers merge per coin), just double work. ${x.url}`);
      if (!busy.length) console.log("  GitHub: no collect or ledger run in progress");
    } else console.log("  (couldn't ask GitHub for running workflows: `gh auth login` to enable this check)");
  }
  if (push) {
    const r = spawnSync("git", ["ls-remote", "--heads", "origin", "data"], { encoding: "utf8", timeout: 20_000,
      env: { ...process.env, GIT_SSH_COMMAND: "ssh -o BatchMode=yes -o ConnectTimeout=10", GIT_TERMINAL_PROMPT: "0" } });
    if (r.status !== 0) {
      console.error("  ✗ can't reach the `data` branch on origin without a prompt (SSH key not loaded?): pushing would fail at the end."
        + "\n    Load your key (ssh-add) and retry, or pass --no-push and run `npm run push-data` later."); process.exit(1);
    }
    console.log("  push access to origin: ok");
  }
  if (doCollect) {
    const ms = (Number(a["collect-min"]) + Number(a["follow-min"])) * 60_000;
    console.log(`  collect: ${a["collect-min"]} min discovery + ${a["follow-min"]} min follow → ends ~${hhmm(Date.now() + ms)}; keep this terminal open and the computer on power`);
  }
}

async function main() {
  preflight();
  const failed: string[] = [];
  if (doCollect) {
    const collect = ["tsx", "src/collect.ts", "--collect-min", a["collect-min"]!, "--follow-min", a["follow-min"]!];
    const ok = has("systemd-inhibit")
      ? await step("collect (sleep blocked by systemd-inhibit)", "systemd-inhibit", ["--what=sleep:idle", "--who=pump-research", "--why=recording Pump.fun coins", "npx", ...collect])
      : await step("collect", "npx", collect);
    if (!ok && !interrupts) failed.push("collect");
    interrupts = 0; // a Ctrl-C that ended collecting doesn't count toward aborting the rest
    if (push && !(await npm("push the run to the data branch", "push-data"))) failed.push("push-data (run)");
  }
  if (doLedger) {
    if (!(await npm("fetch runs and ledgers from the data branch", "fetch-data"))) failed.push("fetch-data");
    const extra = a["ledger-args"]!.split(/\s+/).filter(Boolean);
    // Workers: 8 per endpoint (1 on the public RPC, which answers 429 to anything more): the ledger's default.
    if (!(await npm("ledger (real devs' transactions)", "ledger", "--", ...extra))) failed.push("ledger");
    interrupts = 0;
    if (push && !(await npm("push the ledgers to the data branch", "push-data"))) failed.push("push-data (ledgers)");
  }
  console.log(failed.length ? `\nlocal: done with problems in: ${failed.join(", ")} (see above)` : "\nlocal: done");
  console.log("next: /new-run in Claude Code (or `npm run refresh`) to build the reports and update FINDINGS.md");
  process.exit(failed.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
