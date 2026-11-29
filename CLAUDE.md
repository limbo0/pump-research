# pump-research

Read-only research on Pump.fun mainnet: record how new coins move on the bonding curve, then backtest **dev sell strategies**.
Question from the owner: *after a 1 SOL dev buy at launch, at what curve progress should the dev sell — in several parts,
finishing before migration?* Strategies are expected to grow over time as we learn; results live in `FINDINGS.md`.

Companion project: `~/Projects/typescript/token-launch` (the launch script; protocol facts in its `pumpfun.md`).
This repo never signs or sends a transaction and has no keypairs. Selling for real is out of scope here.

## Status (2026-11-29)
- Collector, curve math, engine, 281-strategy registry and backtest: built and smoke-tested locally (12-coin, 6-min run).
- `src/curve.ts` matches the SDK exactly (`npm run curve`: 5 buys, 196 sells).
- GitHub Actions verified end to end (2026-11-29): a public-RPC run (`runs/20261129-0510`) and a Helius run (`runs/20261129-0526`, host
  `mainnet.helius-rpc.com`, 0 ws reconnects). `SOLANA_RPC_URL` is set as a full URL; the collector accepts https:// or wss:// and derives the other.
- In progress: first full run (dispatched 2026-11-29 ~05:40 UTC) + daily scheduled runs for a week → `npm run fetch-data && npm run backtest` → FINDINGS.md.
- Schedule (UTC): Mon 02:30, Tue 03:30, Wed 07:00, Thu 10:30, Fri 14:00, Sat 17:30, Sun 21:00; each ~5 h.

## Stack
Node 24 + TypeScript via `tsx`. **CommonJS — do NOT add `"type": "module"`** (pump-sdk's ESM build crashes on anchor's BN export).
Pinned like token-launch: `@pump-fun/pump-sdk@4.3.1` (only the `@pump-fun/` scope, no look-alikes), `@coral-xyz/anchor@0.31.1`,
`@solana/web3.js@1.99.0` (v1), `@solana/spl-token@0.4.15`, `bn.js`, `bs58`.

## Commands
| Command | Does |
|---|---|
| `npm run collect -- --collect-min 180 --follow-min 120 [--poll-sec 15] [--out data/x.json]` | Record new coins (read-only) |
| `npm run fetch-data` | Copy all run files from the `data` branch into `./data` |
| `npm run backtest -- [files/dirs] [--dev-buy 1] [--min-dev-sol 0] [--max-lag 30] [--top 25] [--no-report]` | Backtest → `reports/<ts>.md` |
| `npm run curve` | Check `curve.ts` against the SDK on live params + print the bag-value table |
| `npm run typecheck` | `tsc` |

## How it works
- **Discovery** (`src/collect.ts`): websocket `logsSubscribe {mentions: [TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM]}` (Pump's mint_authority;
  every create mentions it). Decodes `CreateEvent` + the creator's `TradeEvent` from `Program data:` logs with `BorshEventCoder(pumpIdl)`.
  No `getTransaction` (the public RPC can't keep up with ~26 creates/min that way — attempt 1 lost most coins).
- **Kept coins:** SOL-quoted, Mayhem off, no holder reward (the owner's coin type). Others are only counted.
- **Polling:** every 15 s, `getMultipleAccounts` on 50 curves + 50 creator Token-2022 ATAs per call. Samples stored on change.
  Each coin followed `follow-min` after creation. Snapshot saved every 60 s and on SIGINT/SIGTERM.
- **Curve math** (`src/curve.ts`): bigint, mirrors SDK 4.3.1; parameters come from the snapshot stored in each run file.
  `devSellSol` = sell proceeds + the creator fee on the dev's own sell (it goes to the dev's own creator vault).
- **Engine** (`src/engine.ts`): our dev replaces each coin's original dev:
  `market = observed − originalDevBalance/793.1M`, `progress = market + ourHeld/793.1M`. Other traders are assumed NOT to react
  to our sells (optimistic for upside). Must be fully sold before migration (last pre-complete sample) or at the end of the window.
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
- `legacy/` on the `data` branch: attempt-1 file from token-launch (HTTP discovery, mostly late-seen coins; not v1 format — completion stats only).

## Rules
- Never sign or send transactions; never add keypairs.
- `SOLANA_RPC_URL` / `SOLANA_WS_URL` may embed API keys: they are Actions secrets / local env only. Print `hostOf(url)` only, never the URL.
- Keep `FINDINGS.md` and this file updated as learnings come in (owner's standing request), not only at the end.
- Repo is **public**: no secrets, no personal data in commits or reports.
