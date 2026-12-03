// Reports are filed by type (owner, 2026-12-02): reports/<kind>/<IST stamp>[suffix].md, one folder per report type, so a file's folder says what it is.
// reports/README.md describes each type (what it answers, whether it is on-chain facts, a simulation or an estimate) in reading order; keep it in sync.
// Every written report gets one line under its title naming its type and basis (stdout, which the regressions compare, is unchanged).
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { istStamp } from "./time";

export const REPORT_KINDS = {
  plan: { label: "Launch plan", basis: "on-chain facts, plus an estimate built from them", cmd: "npm run plan" },
  deployers: { label: "Real devs' wins and losses", basis: "on-chain facts", cmd: "npm run deployers" },
  "launch-rules": { label: "Launch rules", basis: "on-chain facts, chosen on the earlier half and scored on the later", cmd: "npm run launch-rules" },
  "launch-model": { label: "Launch model", basis: "model estimate from on-chain facts", cmd: "npm run launch-model" },
  early: { label: "Early buyers", basis: "on-chain facts", cmd: "npm run early-report" },
  bots: { label: "Early-buying bots", basis: "on-chain facts", cmd: "npm run bots" },
  backtest: { label: "Sell-strategy backtest", basis: "simulation, not facts", cmd: "npm run backtest" },
  shadow: { label: "Shadow mode (our trigger, live)", basis: "facts about our own view of live launches; send times assumed", cmd: "npm run shadow-report" },
} as const;
export type ReportKind = keyof typeof REPORT_KINDS;

/** Writes `lines` to reports/<kind>/<IST stamp><suffix>.md (a second report in the same minute gets -2, -3, …) and returns the path. */
export function writeReport(kind: ReportKind, lines: string[], suffix = ""): string {
  const dir = `reports/${kind}`, k = REPORT_KINDS[kind];
  mkdirSync(dir, { recursive: true });
  const base = `${dir}/${istStamp()}${suffix}`;
  let p = `${base}.md`;
  for (let n = 2; existsSync(p); n++) p = `${base}-${n}.md`;
  const [title = "", ...rest] = lines;
  writeFileSync(p, [title, "", `> **Report type: ${k.label}** (${k.basis}) · \`${k.cmd}\` · all types: [reports/README.md](../README.md)`, ...rest].join("\n") + "\n");
  return p;
}

/** Paths of the reports of one type, oldest first (by file name = IST time). */
export const listReports = (kind: ReportKind) => {
  const dir = `reports/${kind}`;
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => `${dir}/${f}`) : [];
};
