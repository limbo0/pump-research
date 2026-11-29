// `npm run fetch-data`: copy every run file from the `data` branch into ./data (read-only on the branch).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "buffer", maxBuffer: 1 << 30 });
git("fetch", "--quiet", "origin", "data");
const files = git("ls-tree", "-r", "--name-only", "FETCH_HEAD").toString().split("\n").filter((f) => /^runs\/.+\.json\.gz$/.test(f));
mkdirSync("data", { recursive: true });
for (const f of files) writeFileSync(join("data", basename(f)), git("show", `FETCH_HEAD:${f}`));
console.log(`${files.length} run files → ./data`);
