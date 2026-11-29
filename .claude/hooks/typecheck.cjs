#!/usr/bin/env node
// PostToolUse hook for Claude Code (see .claude/settings.json): after a .ts file under src/ is written or edited, run the project
// typecheck (`tsc`, ~4 s) and hand any errors back to Claude so they are fixed in the same turn. Silent when the typecheck passes.
const { spawnSync } = require("node:child_process");
const path = require("node:path");

let raw = "";
process.stdin.on("data", (d) => (raw += d)).on("end", () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const file = String(input.tool_input?.file_path ?? input.tool_response?.filePath ?? "");
  const rel = path.relative(root, path.resolve(root, file));
  if (!rel.startsWith(`src${path.sep}`) || !rel.endsWith(".ts")) process.exit(0);

  const tsc = spawnSync(path.join(root, "node_modules", ".bin", "tsc"), ["-p", root], { cwd: root, encoding: "utf8", timeout: 50_000 });
  if (tsc.error) process.exit(0); // tsc missing (no npm install yet) or timed out: don't block on the checker itself
  if (tsc.status === 0) process.exit(0);
  const errors = (tsc.stdout + tsc.stderr).trim().split("\n");
  const shown = errors.slice(0, 30).join("\n") + (errors.length > 30 ? `\n… ${errors.length - 30} more lines` : "");
  process.stdout.write(JSON.stringify({ decision: "block",
    reason: `TypeScript errors after editing ${rel} (npm run typecheck):\n${shown}\nFix them, unless you are part-way through a multi-file change.` }));
  process.exit(0);
});
