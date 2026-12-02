// Shared loader for the offline real-dev reports (deployers.ts, launch-rules.ts): ledgers + run files → one launch per mint with its
// coin type and launch features. Facts only: outcomes come from ledger-core.ts `summarize`; nothing is estimated here.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { type Features, computeFeatures } from "./features";
import { type Launch, type LedgerFile, summarize } from "./ledger-core";
import { readJson } from "./runs";
import type { CoinRecord, RunFile } from "./types";

export type LedgerCoin = LedgerFile["coins"][number];
export type FullLaunch = Launch & { type: string; f?: Features; completed: boolean | null };

export const walk = (p: string): string[] => !existsSync(p) ? [] : statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.json(\.gz)?$/.test(p) ? [p] : [];
const SOL_QUOTES = new Set(["11111111111111111111111111111111", "So11111111111111111111111111111111111111112"]);
export const coinType = (c?: CoinRecord) => !c ? "unknown" : c.mayhem ? "mayhem" : c.quoteMint && !SOL_QUOTES.has(c.quoteMint) ? "other quote"
  : c.holderReward ? "holder reward" : "plain SOL";
export const closed = (l: Launch) => l.status === "win" || l.status === "loss";

/** Ledgers (one entry per mint: the most recently checked), run records (the copy with most samples, with its own r0), features over every recorded coin. */
export function loadLaunches(ledgerPaths: string[], runPaths: string[]) {
  const ledgerFiles = ledgerPaths.flatMap(walk).sort();
  const coins = new Map<string, LedgerCoin>();
  for (const f of ledgerFiles) {
    const lf = readJson<LedgerFile>(f);
    if (lf.version !== 1 || !Array.isArray(lf.coins)) continue;
    for (const c of lf.coins) { const o = coins.get(c.mint); if (!o || c.checkedAt > o.checkedAt) coins.set(c.mint, c); }
  }
  const records = new Map<string, CoinRecord>();
  for (const f of runPaths.flatMap((p) => statSync(p, { throwIfNoEntry: false })?.isDirectory() ? readdirSync(p).filter((x) => /\.json(\.gz)?$/.test(x)).map((x) => join(p, x)) : [p]).sort()) {
    let rf: RunFile; try { rf = readJson<RunFile>(f); } catch { continue; }
    if (rf.version !== 1 || !Array.isArray(rf.coins) || !rf.run) continue;
    for (const c of rf.coins) if (!records.has(c.mint) || (c.samples.length > records.get(c.mint)!.samples.length))
      records.set(c.mint, { ...c, r0: c.r0 ?? Number(rf.params.initialRealTokenReserves) });
  }
  const features = computeFeatures([...records.values()]);
  const launches: FullLaunch[] = [...coins.values()]
    .map((c) => { const r = records.get(c.mint); return { ...summarize(c), type: coinType(r), f: features.get(c.mint), completed: r ? r.completeAt !== null : null }; })
    .sort((x, y) => x.t0 - y.t0 || (x.mint < y.mint ? -1 : 1));
  return { ledgerFiles, coins, records, launches };
}

/** 90% Wilson interval of k wins in n. */
export function wilson(k: number, n: number, z = 1.645): [number, number] {
  if (!n) return [NaN, NaN];
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [c - h, c + h];
}
