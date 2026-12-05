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
  devAta: string;        // token account of devWallet (creator in files without devWallet)
  name: string;
  symbol: string;
  creatorFeeBps: number;
  devTokens0: number;    // tokens the dev (devWallet) bought in the create tx
  devSol0: number;       // SOL that buy sent to the curve (excl. fees); 0 for coins quoted in another token
  deployer?: string;     // wallet that signed the create (CreateEvent.user); usually = creator, not for holder-reward coins
  devWallet?: string;    // whose buy and balance are tracked as the "dev": creator if it bought in the create tx, else deployer
  // Coin type (from CreateEvent). Missing in files from the plain-only collector (GitHub runs up to runs/20261129-0540): those hold only plain coins.
  mayhem?: boolean;
  quoteMint?: string;     // "11111111111111111111111111111111" (default) or wrapped SOL = SOL-quoted
  holderReward?: boolean;
  cashback?: boolean;
  tokenProgram?: string;
  depth?: number;
  uri?: string;          // metadata URI as given by the deployer
  r0?: number;           // this coin's initial real token reserves: progress = (r0 − real token reserves) ÷ r0
  supply?: number;       // this coin's token total supply (base units)
  devQuote0?: number;    // quote amount (base units of quoteMint) the creator's buy sent to the curve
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
    fastSec?: number; fastMin?: number; // fast lane (from 2026-12-02): coins younger than fastMin minutes polled every fastSec s
    plainSec?: number; plainMin?: number; // plain lane (from 2026-12-02 evening): plain SOL coins younger than plainMin minutes polled every plainSec s
    rpcHost: string; wsGaps: { from: number; to: number }[]; wsReconnects: number; budgetOutAt?: number; // every endpoint over budget from then on (no polls)
    counts: { creates: number; tracked: number; mayhem: number; nonSolQuote: number; holderReward: number; noDevBuy: number };
  };
  params: CurveParamsSnap;
  coins: CoinRecord[];
}
