# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# pump-research

**Goal (owner, 2026-11-29):** record live Pump.fun mainnet token deployments, **learn from the other token deployers** (what they do and
what happens to their coins), and build strategies with an **almost 100% winning probability**. A "win" means the dev gets back more SOL than the dev buy cost.
Strategies are expected to grow over time as we learn; results live in `FINDINGS.md`.
Base scenario so far: a 1 SOL dev buy at launch, with a sell plan that finishes before migration.

**Where the data stands (first full run, 806 coins):** sell timing alone can't get near 100%. Even a perfect-hindsight sell at the best
recorded moment is profitable in only 45.8% of coins, and the best real strategy reaches 37–38% (incl. creator fees). In 62% of coins, other traders never
net-buy more than our own bag. So the rest of the gap has to come from the **launch side**: learning which deployments attract buyers (deployer behaviour,
timing, dev-buy size, …) and when not to launch. Report win rates honestly: never present an in-sample or hindsight number as achievable.

Companion project: `~/Projects/typescript/token-launch` (the launch script; protocol facts in its `pumpfun.md`).
This repo never signs or sends a transaction and has no keypairs. Selling for real is out of scope here.

## Status (2026-11-29)
- Collector, curve math, engine, 281-strategy registry and backtest: built and smoke-tested locally (12-coin, 6-min run).
- `src/curve.ts` matches the SDK exactly (`npm run curve`: 5 buys, 196 sells).
- GitHub Actions verified end to end (2026-11-29): a public-RPC run (`runs/20261129-0510`) and a Helius run (`runs/20261129-0526`, host
  `mainnet.helius-rpc.com`, 0 ws reconnects). `SOLANA_RPC_URL` is set as a full URL; the collector accepts https:// or wss:// and derives the other.
- First full run done: `runs/20261129-0540` (5.0 h, 806 kept coins, 0 ws gaps). First backtest written to FINDINGS.md (`reports/20261129-1345.md`).
- In progress: daily scheduled runs for a week → `npm run fetch-data && npm run backtest` → FINDINGS.md.
- Schedule (UTC): Mon 02:30, Tue 03:30, Wed 07:00, Thu 10:30, Fri 14:00, Sat 17:30, Sun 21:00; each ~5 h.

## Stack
Node 24 + TypeScript via `tsx`. **CommonJS — do NOT add `"type": "module"`** (pump-sdk's ESM build crashes on anchor's BN export).
Pinned: `@pump-fun/pump-sdk@4.3.1` (only the `@pump-fun/` scope, no look-alikes), `@coral-xyz/anchor@0.31.1`, `@solana/kit@8.6.0`, `bn.js`, `bs58`.
Our code uses **`@solana/kit`** for Solana RPC, addresses and PDAs. Don't add `@solana/web3.js` or `@solana/spl-token` back as direct deps. pump-sdk and anchor
still depend on web3.js v1 internally, so it stays in `node_modules`, and values they return (decoded events, `GLOBAL_PDA`, …) are web3.js
`PublicKey`s: convert them with `.toBase58()` / `address(…)`. Where an SDK function needs a `PublicKey`, reuse one the SDK exports (`SOL_LIKE_QUOTE_MINTS`,
`PUMP_PROGRAM_ID`). The SDK decoders only read `.data`, so pass `sdkInfo(base64)` from `src/rpc.ts`.

## Commands
| Command | Does |
|---|---|
| `npm run collect -- --collect-min 180 --follow-min 120 [--poll-sec 15] [--out data/x.json]` | Record new coins (read-only) |
| `npm run fetch-data` | Copy all run files from the `data` branch into `./data` |
| `npm run backtest -- [files/dirs] [--dev-buy 1] [--min-dev-sol 0] [--max-lag 30] [--top 25] [--no-report]` | Backtest → `reports/<ts>.md` |
| `npm run curve` | Check `curve.ts` against the SDK on live params + print the bag-value table |
| `npm run typecheck` | `tsc` (`noEmit`; scripts always run through `tsx`, nothing is built) |

There is no test suite or linter. To check a change: `npm run typecheck`; for curve math, `npm run curve` (makes read-only calls to the live RPC);
for strategies and the engine, `npm run backtest -- data/<one file>.json.gz --no-report` (offline, prints to the terminal only).
The backtest reads `.json` or `.json.gz`. It skips coins first seen more than `--max-lag` s after their create, and coins that didn't complete
and were followed for less than 90% of `followMin`, so short local runs keep few coins.
That check is relative to each run's own `followMin`, so runs with different windows get mixed. The 10-minute test runs `runs/20261129-0510` and `-0526`
(`followMin` 5) and a local `data/smoke.json` pass the filter. For results, pass the full runs explicitly instead of relying on the `./data` default.

## How it works
- **Discovery** (`src/collect.ts`): websocket `logsSubscribe {mentions: [TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM]}` (Pump's mint_authority;
  every create mentions it). Decodes `CreateEvent` + the creator's `TradeEvent` from `Program data:` logs with `BorshEventCoder(pumpIdl)`.
  No `getTransaction` (the public RPC can't keep up with ~26 creates/min that way — attempt 1 lost most coins).
- **Tracked coins: every type** (since 2026-11-29). Mayhem, any quote mint, holder reward and cashback are all tracked, with their type fields
  (`mayhem`, `quoteMint`, `holderReward`, `cashback`, `tokenProgram`, `depth`, `uri`, `r0`, `supply`, `devQuote0`) stored per coin.
  Progress uses each coin's own `r0` from its `CreateEvent`, since Mayhem coins can differ from Global.
  **Deployer ≠ creator:** for holder-reward coins (and some other-quote coins), the wallet that signs and buys (`deployer` = `CreateEvent.user`) is not the `creator`.
  The tracked "dev" is `devWallet`: the creator if it bought in the create tx, else the deployer. `devAta`, `devTokens0` and the sample balances belong to `devWallet`.
  Load: tracking every type means ~3.7× the coins of plain-only (~17 creates/min; ~2,000 followed at once with a 120-min window → ~40 `getMultipleAccounts` per poll). `counts` keeps the old type precedence (Mayhem → other quote → holder reward).
  Earlier run files hold only plain coins and lack these fields; `coinType()` in `src/backtest.ts` treats missing fields as plain.
- **The owner's type is "plain SOL"** (SOL-quoted, Mayhem off, no holder reward). `curve.ts`, the engine and every strategy apply to plain SOL coins only,
  so the backtest scores those and shows other types in an "Every coin type" table. Strategies for other types need their own curve math (other quote decimals, Mayhem params).
- **Polling:** every 15 s, `getMultipleAccounts` on 50 curves + 50 creator Token-2022 ATAs per call. Samples stored on change.
  Each coin followed `follow-min` after creation. Snapshot saved every 60 s and on SIGINT/SIGTERM.
- **Curve math** (`src/curve.ts`): bigint, mirrors SDK 4.3.1; parameters come from the snapshot stored in each run file.
  `devSellSol` = sell proceeds + the creator fee on the dev's own sell (it goes to the dev's own creator vault).
- **Engine** (`src/engine.ts`): our dev replaces each coin's original dev:
  `market = observed − originalDevBalance/793.1M`, `progress = market + ourHeld/793.1M`. Other traders are assumed NOT to react
  to our sells (optimistic for upside). Must be fully sold before migration (last pre-complete sample) or at the end of the window.
- **Deployment features** (`src/features.ts`): rule-based, no API (the owner chose this over an LLM labeler on 2026-11-29). Per coin: dev-buy bucket,
  ticker reuse within ±60 min and trend role (first with the ticker or follower), known-memecoin ticker, deployer's coin count and rank,
  spam/test name, ticker derived from name, keyword theme, script, hour (UTC), metadata URI. The backtest's "By deployment feature" tables compare them on
  every coin type, with "others ≥ bag" (others' net buying ever exceeded our bag, so a win was possible at all). Keyword lists are small on purpose: extend them from the data.
- **Backtest** (`src/backtest.ts`): population stats, what real devs did, every strategy's mean/median/P(profit)/90th pct/sells,
  bootstrap CI for the top 10, out-of-sample check (rank on earlier half of coins, score on later half) once ≥40 coins.

## Adding a strategy
1. Write a builder in `src/strategies/basic.ts` (or a new file) returning `Strategy { id, family, target(state) }`.
   `target` returns how many tokens to **hold** after this tick; the engine sells the difference. Keep it stateless — derive
   "already done" from `peak`, `soldSol`, `held`, `t` in `TickState` (`src/strategies/types.ts`).
2. Combine with `allOf(id, family, ...parts)` (holds the minimum any part wants).
3. Register a `Family` with a param grid in `src/strategies/index.ts`. Ids must be unique and stable (duplicates throw).
4. Run `npm run backtest`, then record what changed in `FINDINGS.md`.
Use `peakMarket`/`market` (not `progress`) for trailing stops, so our own sells don't trigger them.

## Data
- Run file (`src/types.ts`, `version: 1`): `run` (times, rpc host, ws gaps/reconnects, counts), `params` (Global + fee-tier snapshot),
  `coins[]` (mint, creator, t0, seenAt, dev buy, `samples: [t, progress, devBalance]`, peak, completeAt).
- GitHub Actions (`.github/workflows/collect.yml`) runs daily at rotating UTC times (one cron per weekday), 180 + 120 min,
  and commits `runs/YYYYMMDD-HHMM.json.gz` to the **`data` branch** (+ a 30-day artifact backup). `data/` is gitignored on main.
  Step-by-step walkthrough of a run: `docs/github-actions.md` (keep it in sync when the workflow or collector changes).
- `legacy/` on the `data` branch: attempt-1 file from token-launch (HTTP discovery, mostly late-seen coins; not v1 format — completion stats only).

## Rules
- Never sign or send transactions; never add keypairs.
- `SOLANA_RPC_URL` / `SOLANA_WS_URL` may embed API keys: they are Actions secrets / local env only. Print `hostOf(url)` only, never the URL.
- Keep `FINDINGS.md` and this file updated as learnings come in (owner's standing request), not only at the end.
- Repo is **public**: no secrets, no personal data in commits or reports.


