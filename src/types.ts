import type { CurveParamsSnap } from "./curve";

/** One sample: seconds since create, curve progress 0..1 (1 = complete), original dev's token balance (base units). */
export type Sample = [t: number, progress: number, devBalance: number];

export interface CoinRecord {
  sig: string;
  t0: number;            // create time, unix seconds (CreateEvent.timestamp)
  seenAt: number;        // when the collector saw it, unix seconds
  mint: string;
  creator: string;
  curve: string;
  devAta: string;
  name: string;
  symbol: string;
  creatorFeeBps: number;
  devTokens0: number;    // tokens the creator bought in the create tx
  devSol0: number;       // SOL that buy sent to the curve (excl. fees)
  samples: Sample[];     // recorded on change
  peak: number;
  peakAt: number;
  completeAt: number | null;
  done: boolean;
}

export interface RunFile {
  version: 1;
  run: {
    startedAt: number; endedAt: number | null; collectMin: number; followMin: number; pollSec: number;
    rpcHost: string; wsGaps: { from: number; to: number }[]; wsReconnects: number;
    counts: { creates: number; tracked: number; mayhem: number; nonSolQuote: number; holderReward: number; noDevBuy: number };
  };
  params: CurveParamsSnap;
  coins: CoinRecord[];
}
