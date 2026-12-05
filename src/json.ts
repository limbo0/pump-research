// npm run json -- <file> [jq filter] [extra jq flags…]: a formatted view of any data file (.json or .json.gz) through jq. Read-only: the stored
// files stay compact (owner, 2026-12-05: formatting them would grow data/ 17–45% and slow the collector's 60 s saves).
// Examples: npm run json -- data/early/20261204-2150.json.gz '.coins[0]'   ·   npm run json -- data/deployers.json '.deployers | length'
// Long output: append `| less -R`. Without jq on PATH, only the default filter "." works (Node formats it).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const [file, filter = ".", ...flags] = process.argv.slice(2);
if (!file || file === "-h" || file === "--help") {
  console.error("usage: npm run json -- <file.json | file.json.gz> [jq filter, default .] [jq flags, e.g. -r -c]   (long output: | less -R)");
  process.exit(file ? 0 : 1);
}
let text: string;
try { const raw = readFileSync(file); text = (file.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"); }
catch (e) { console.error(`json: can't read ${file}: ${(e as Error).message.split("\n")[0]}`); process.exit(1); }

const colour = process.stdout.isTTY && !flags.some((f) => f === "-M" || f === "--monochrome-output") ? ["-C"] : [];
const r = spawnSync("jq", [...colour, ...flags, filter], { input: text, stdio: ["pipe", "inherit", "inherit"], maxBuffer: 2 ** 31 - 1 });
if (r.error && (r.error as NodeJS.ErrnoException).code === "ENOENT") {
  if (filter !== "." || flags.length) { console.error("json: jq not found: install jq for filters and flags"); process.exit(1); }
  try { process.stdout.write(JSON.stringify(JSON.parse(text), null, 2) + "\n"); process.exit(0); }
  catch (e) { console.error(`json: ${file} is not valid JSON: ${(e as Error).message}`); process.exit(1); }
}
if (r.error) { console.error(`json: jq failed: ${r.error.message}`); process.exit(1); }
process.exit(r.status ?? 1);
