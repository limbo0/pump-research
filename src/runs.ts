// Reading run files and picking the full runs (shared by refresh, ledger and deployers).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { RunFile } from "./types";

/** Reads a .json or .json.gz file. */
export function readJson<T = unknown>(file: string): T {
  const raw = readFileSync(file);
  return JSON.parse((file.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8")) as T;
}

/** A run's id: its file name without extension and without the `local-` prefix push-data adds, so a local run and its pushed copy share it. */
export const runId = (file: string) => basename(file).replace(/\.json(\.gz)?$/, "").replace(/^local-/, "");

/** Minutes the run actually discovered coins: the configured --collect-min, or less if it was stopped early (Ctrl-C, a cancelled job). */
export const discoveryMin = (r: RunFile["run"]) =>
  r.endedAt === null ? r.collectMin : Math.min(r.collectMin, Math.floor((r.endedAt - r.startedAt) / 60));

export interface PickedRun { file: string; rf: RunFile }
const iso = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 16).replace("T", " ");

/** Full runs in `dir`: v1, >= minCollect minutes of discovery, finished; one entry per run (a local .json and its pushed local-*.json.gz are the same run). */
export function pickFullRuns(dir = "data", minCollect = 30): { runs: PickedRun[]; skipped: string[] } {
  const runs: PickedRun[] = [], skipped: string[] = [];
  const seenStart = new Map<number, string>();
  for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => /\.json(\.gz)?$/.test(x) && x !== "deployers.json").sort() : []) {
    const file = join(dir, f);
    let rf: RunFile;
    try { rf = readJson<RunFile>(file); } catch { skipped.push(`${file}: unreadable`); continue; }
    if (rf.version !== 1 || !rf.run || !Array.isArray(rf.coins)) { skipped.push(`${file}: not a v1 run file`); continue; }
    if (discoveryMin(rf.run) < minCollect) { skipped.push(`${file}: test run or stopped early (${discoveryMin(rf.run)} min discovery)`); continue; }
    if (rf.run.endedAt === null) { skipped.push(`${file}: unfinished (still recording, or crashed) — started ${iso(rf.run.startedAt)} UTC, ${rf.coins.length} coins so far`); continue; }
    const twin = seenStart.get(rf.run.startedAt);
    if (twin) { skipped.push(`${file}: same run as ${twin}`); continue; }
    seenStart.set(rf.run.startedAt, file);
    runs.push({ file, rf });
  }
  runs.sort((x, y) => x.rf.run.startedAt - y.rf.run.startedAt);
  return { runs, skipped };
}
