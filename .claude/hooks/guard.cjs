#!/usr/bin/env node
// PreToolUse guard for Claude Code (see .claude/settings.json). Reads the tool call as JSON on stdin; denies it if it would
//   - Bash: print an RPC URL / API key from the environment, dump the environment, or read a .env file;
//   - Write/Edit: put a secret in any file, write a keypair/.env file, or add transaction signing/sending code under src/.
// Silent (exit 0, no output) when the call is fine. Rules: CLAUDE.md → Rules.
const path = require("node:path");
const { SIGNING, FORBIDDEN_FILE, findSecret } = require("./patterns.cjs");

// Every RPC endpoint variable (SOLANA_RPC_URL, SOLANA_RPC_URL_2, …), the websocket one, and API keys.
const SECRET_VARS = "SOLANA_RPC_URL\\w*|SOLANA_WS_URL\\w*|ANTHROPIC_API_KEY|ANTHROPIC_AUTH_TOKEN|HELIUS_[A-Z_]*|ALCHEMY_[A-Z_]*";
const BASH_RULES = [
  // $VAR, ${VAR}, ${VAR:-x} print the value; ${VAR:+yes} only says whether it is set, so it is allowed.
  // (?![\w]…): the whole name must be taken, so ${SOLANA_RPC_URL_2:+set} isn't read as ${SOLANA_RPC_URL followed by "_2".
  [new RegExp(`\\$\\{(${SECRET_VARS})(?![\\w]|:\\+)|\\$(${SECRET_VARS})\\b|process\\.env(\\.|\\[["'])(${SECRET_VARS})`), "reads a secret environment variable (use hostOf(url) or ${VAR:+set})"],
  [new RegExp(`\\bprintenv\\b\\s*($|[;&|)]|(${SECRET_VARS})\\b)`), "prints the environment"],
  [/(^|[;&|(]\s*|\s)env\s*($|[;&|)])/, "dumps the environment"],
  [/(^|[;&|(]\s*)(set|export\s+-p|declare\s+-[px])\s*($|[;&|)])/, "dumps shell variables"],
  [/\/proc\/[^\s]*\/environ/, "reads a process environment"],
  [/(^|[\s'"=/<])\.env(\.(?!example\b|sample\b|template\b)[\w.-]+)?(?=$|[\s'";|&)])/, "touches a .env file"],
];

let raw = "";
process.stdin.on("data", (d) => (raw += d)).on("end", () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); } // not our business: never break the tool on bad input
  const reason = check(input.tool_name, input.tool_input ?? {});
  if (reason) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny",
      permissionDecisionReason: `Blocked by .claude/hooks/guard.cjs: ${reason}. This repo is public and read-only (CLAUDE.md → Rules).` } }));
  }
  process.exit(0);
});

function check(tool, ti) {
  if (tool === "Bash") {
    const cmd = String(ti.command ?? "");
    for (const [re, why] of BASH_RULES) if (re.test(cmd)) return `this command ${why}`;
    const secret = findSecret(cmd);
    return secret ? `the command contains ${secret}` : null;
  }
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(tool)) {
    const file = String(ti.file_path ?? ti.notebook_path ?? "");
    const text = [ti.content, ti.new_string, ti.new_source, ...(ti.edits ?? []).map((e) => e.new_string)].filter((x) => typeof x === "string").join("\n");
    if (FORBIDDEN_FILE.test(file)) return `${path.basename(file)} is a secret or keypair file name`;
    const secret = findSecret(text);
    if (secret) return `the new content contains ${secret}`;
    const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
    const rel = path.relative(root, path.resolve(root, file));
    if (rel.startsWith(`src${path.sep}`) && SIGNING.test(text)) return `the new code under src/ signs or sends transactions or handles keys (${text.match(SIGNING)[0]})`;
  }
  return null;
}
