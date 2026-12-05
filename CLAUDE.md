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
- Collector (every coin type, deployer-aware), curve math, engine, 344-strategy registry (bag-relative `mkt-*`/`value-*` families and the `seconds` family added 2026-12-02), launch features and backtest: built and tested.
- The all-types collector reached GitHub in `0253cd3` (15:02 UTC): GitHub runs from `runs/20261129-2100` on record every type; earlier ones plain SOL only.
- Harness (hooks, pre-commit, `npm run check`, `npm run refresh`, `/new-run`) committed in `8ab928a`. Plans and open decisions: `docs/roadmap.md`.
- Real-dev ledger (2026-11-30): `npm run ledger` + `npm run deployers` + `.github/workflows/ledger.yml` built and tested on 57 fixture coins (from the two fixture runs) with the public RPC.
  The first ledgers of the full runs come from the workflow (Helius) once it is pushed.
- `src/curve.ts` matches the SDK exactly (`npm run curve`: 5 buys, 196 sells).
- GitHub Actions verified end to end (2026-11-29): a public-RPC run (`runs/20261129-0510`) and a Helius run (`runs/20261129-0526`, host
  `mainnet.helius-rpc.com`, 0 ws reconnects). `SOLANA_RPC_URL` is set as a full URL; the collector accepts https:// or wss:// and derives the other.
- First full run done: `runs/20261129-0540` (5.0 h, 806 kept coins, 0 ws gaps). First backtest written to FINDINGS.md (`reports/backtest/20261129-1345.md`).
- 2026-11-30: 4 full runs (`0540`, `1846`, `20261130-0224`, `-1205`; 4,548 plain SOL coins, 13,468 of every type). Latest reports: `reports/backtest/20261130-1949.md` (1 SOL)
  and `reports/backtest/20261130-1948-real.md` (like for like, 2–5 SOL: ~80% P(profit) out of sample, pending "early buyers" in `docs/roadmap.md`).
  First `ledger` workflow run: 2026-11-30 17:05–22:01 UTC, 146,111 calls, ledgers of all 4 runs on `data` (13,018 launches). Real-dev report: `reports/deployers/20261130-2210.md`
  (plain SOL 2–5 SOL devs won 81.0% of closed launches; 76.2% without co-buyers in the create tx; 3–3.5 SOL's 90% is bundles).
- 2026-12-02: 6 full runs (+ `20261201-0443`, `-2153`: first with the 3-endpoint pool), 7,866 plain SOL coins; reports `reports/backtest/20261202-0413.md`,
  `-0414-real.md`, `deployers/20261202-0443.md` (2–5 SOL real devs 82.1%, 78.3% without co-buyers). Early buyers: full 2–5 SOL run started on GitHub 04:13 UTC.
- 2026-12-02 05:00: 6 ledgers (21,880 launches; `reports/deployers/20261202-0458.md`: 2–5 SOL real devs 81.0%, 77.8% without co-buyers). Bag-relative sell plans:
  `mkt-all-at +2pt` 87.2% like for like at 2–5 SOL (simulation; 71.8% if filled one poll later), `reports/backtest/20261202-0500.md`, `-0501-real.md`, `-0501-real-2.md` (> 5 SOL).
  `--fill-delay N` (2026-12-02) fills sells N polls late; with 1, "sell everything at the first poll (~9 s)" wins 84.1% (`reports/backtest/20261202-0508-real-delay1.md`).
  Scheduled research agent: what each run did is in `docs/log.md`.
- 2026-12-02 08:20: early-buyers 2–5 SOL done (1,183 coins, `reports/early/20261202-0842.md`): early SOL 6% linked, 18% serial operators (3.46/3.49 SOL series),
  ~54% no link; no linked buyer: 75.7% wins, round amounts 85.6% vs 67.2%. Bots hold a median 11 s and lose 3% (`reports/bots/20261202-0842.md`).
- 2026-12-02 07:10: `npm run launch-rules` (`reports/launch-rules/20261202-0708.md`): the only rule that held out of sample: dev buy > 2 SOL in a round amount
  (x.00) 86.8% on the later half (205), 83% for new deployers; round 2–5 SOL launches draw fast buying 72% vs 53%. Simulation (`--amount round`, 1 poll late):
  "sell immediately" 87.5% for round 2–5 SOL vs 82.3% other amounts (`reports/backtest/20261202-0711-real-*-delay1.md`). Collector fast lane (2 s polls, first 2 min).
- 2026-12-02 19:05 IST: 7 full runs (8,752 plain SOL coins, `reports/backtest/20261202-1900.md`). First fast-lane run `runs/20261202-0824`: first change seen at a median 2 s;
  paired simulation (same 162 coins at 2 s vs resampled 15 s): `mkt-all-at +2pt` 95.1% vs 87.0% like for like at 2–5 SOL (`reports/backtest/20261202-1903-real.md`). All bot pairs fetched (`reports/bots/20261202-1702.md`).
- 2026-12-02 22:12 IST: `npm run plan` adds a trigger grid (chosen on the earlier half, scored on the later) and the loss case: +3 pts within 5 s holds (95.4% later half,
  estimate); where it hadn't come by 5 s it didn't come by 10 s (0 of 10): sell at 5 s (`reports/plan/20261202-2212.md`).
- 2026-12-03 02:44 IST: 8 full runs (+ `20261202-1351`, first with 1 s / 5 s lanes), 8 ledgers, 4 early-buyer runs. The spec (Axiom, 5.00 SOL, +3 pts within 5 s,
  sell within ~1 s) holds: later half 96.1% buying, 142 of 142 sellers won; one-off launchers 93.2% → ours ≈ 91–92% (estimate; `reports/plan/20261203-0243.md`).
- 2026-12-03 09:10 IST: 8 runs / 8 ledgers (33,712 launches) / 8 early files (1,907 coins); spec 96.9% on 381 coins (later half 142 of 142 sellers won);
  `npm run plan` adds leave-one-IST-day-out trigger choice (the spec never beaten) and "later half, wallets not seen in the earlier half" (90.9%, 77) (`reports/plan/20261203-0909.md`).
- 2026-12-03 11:57 IST: first shadow session (44 live spec launches, public RPC): trigger fired on 39 at slot +1, seen ~0.5 s after the create; live curve ≥ +2 pts
  2 s after the trigger on 39 of 39 (`reports/shadow/`, FINDINGS "Shadow mode, first session"). Joined with the facts (12:24 IST): live and fact triggers agree on 44 of 44 (`reports/shadow/20261203-1224.md`).
- 2026-12-03 14:17 IST: **risk section** in `npm run plan` (`reports/plan/20261203-1417.md`): replayed on 362 spec coins, landing 3 slots after the trigger
  95.3% wins, mean +29.6% per SOL, worst −4.9% (no buyers: fees + overhead); one-off wallets 89.8% (59); the loss per launch is capped at ~5%.
- 2026-12-03 15:26 IST: shadow session 2 + both joined (`reports/shadow/20261203-1525.md`): 66 live spec launches, live and fact triggers agree on 65 of 66;
  plan with the 09:01 IST run's early facts (`reports/plan/20261203-1525.md`, 412 coins): risk k = 3 94.4%, one-off wallets 86.4%; today's buying 90.0% (50): watch.
- 2026-12-03 22:12 IST: 10 full runs (+ `20261203-0834`, ledger pending), 3 shadow sessions joined (103 spec launches, live and fact triggers agree 101 of 103,
  `reports/shadow/20261203-2213.md`); plan risk now per IST day + later-half new wallets (`reports/plan/20261203-2212.md`): today 90.1%, new wallets 81.6% (87) → ours ≈ 82–88% (estimate; drift to watch).
- 2026-12-04 09:10 IST: 10 ledgers (41,152 launches), 0834 early facts; plan (`reports/plan/20261204-0910.md`) adds hour bands (IST) and "latest day vs the same hours earlier":
  12-03's dip (91.8%) isn't its hours (same bands earlier 98.4%); risk later-half new wallets 83.7% → ours ≈ 84–88% (estimate).
- 2026-12-04 14:24 IST: `npm run plan` adds "One wallet, many launches" (`reports/plan/20261204-1424.md`, facts): no penalty for dumping fast (after a coin whose
  dev sold within ~2 s, the next drew buying 57 of 57); a wallet's coins go as its previous one did (99.0% after buying, 40% after none, 10). 12-03's dip is new
  wallets (79%), not repeat ones (98%). Rule: a fresh wallet per series; retire it after its first coin without buying.
- 2026-12-04 14:31 IST: plan rows by the deployer's funding: funded < 1 h before the create 99.2% buying (125) vs 97.0%; risk (k = 3) for a wallet's first
  spec coin 91.8%, funded and first 93.2% (44) → ours ≈ 84–93% (estimate, `reports/plan/20261204-1431.md`).
- 2026-12-04 15:08 IST: `npm run plan` adds a drift check (latest day: binomial chance, seen vs new wallets), forward-test rows (coins after the spec
  was fixed: 75, risk k = 3 90.7%), risk rows for a series from one wallet (2nd after a win 95.8%, 3rd–5th 99.0% → ≈ 96.8% of launches with a fresh
  wallet after each loss) and a "series" bankroll; overhead per tx (`txOverhead`: router sells ~1.4%, a direct Pump sell skips it; fast sells all went
  through one router, at the same fees as slow ones); `npm run bots` tracks the bots' return on the spec (−4.7% where the dev dumps within 3 slots,
  +0.4% overall). Leans: fund the wallet < 1 h before, ticker ≤ 8 chars. No gain: 2+ buyer trigger, market-heat timing, launch hour (`reports/plan/20261204-1508.md`).
- 2026-12-04 22:14 IST: 11 runs / 11 ledgers (44,992 launches; today's `20261204-0712` added). Spec sellers 342 of 343 (4 Dec 20 of 20); forward test 142:
  buying 93.0%, risk k = 3 92.3% (estimate, `reports/plan/20261204-2200.md`). Bots' spec return 4 Dec −10.2% (−10.0% without the worst coin, a new column in `npm run bots`): first day below −2%, watch.
- 2026-12-05 05:45 IST: 6 shadow sessions (176 spec launches; live and facts disagree on 8 of 170, no false fire). 5 Dec night 74.1% buying (27):
  repeat wallets 14 of 15, new wallets 6 of 12, as 3 Dec. Forward test 189: risk k = 3 89.4%, first coins 72.7% (33) (`reports/plan/20261205-0534.md`). Helius 81% used: jobs run on Alchemy + Chainstack until 29 Dec.
- 2026-12-05 09:25 IST: 12 full runs (+ `20261204-2150`, 5 Dec 03:20–08:20 IST; ledger + early facts pending). The backtest prints "By IST day of create" (drift check, simulation; first coin vs wallets with earlier coins): 5 Dec `mkt-all-at +2pt` 70.3% (229, 2–5 SOL like for like) vs 92–97% on 12-02…12-04, Axiom round 69.6% (46); facts 5 Dec buying 71.9% (32). One night, not the hours: watch (`reports/backtest/20261205-0921-real.md`, FINDINGS "5 Dec night run").
- 2026-12-05 15:25 IST: **win-factor register** (`docs/win-factors.md`: every element that moves a win, status + evidence; `npm run plan` → "Factor register" re-scores each pre-launch factor per run: earlier half, later half, forward test, without the latest day). New: **ticker ≤ 8 characters** 95.9% vs 78.1% buying (holds in every slice and per wallet); deployer wallets with < 1,000 earlier txs 77.8% (27) vs 94.8%; launch hour was 5 Dec; 3 vs 4–5 SOL no difference (`reports/plan/20261205-1524.md`).
- 2026-12-05 17:06 IST: 12 ledgers (52,107 launches; `20261204-2150` added by the second Helius account). Spec sellers 359 of 361 (5 Dec 17 of 18): both losses sold 7 / 16 slots after the trigger, none of 36 within 3 slots lost; on 5 Dec the buying, once it came, held as on other days (plan "by IST day"): weak days lack buying, they don't lose it faster (`reports/plan/20261205-1706.md`).
- 2026-12-05 17:15 IST: wallet history settled for our case: deployer wallets under 3,000 earlier txs drew buying 67.3% (49) vs 96.4%, but one-off launchers (like ours) 88.9% vs 87.8%: no gap (it is light wallets launching on after misses). Name content no effect; bots' day-before P&L no signal yet (5 pairs).
- 2026-12-05 17:25 IST: plan "following every rule" (spec + ticker ≤ 8 + a fresh wallet per series retired at its first miss): buying 97.1% (482), risk replay 95.2%; first coin (our launch) 90.1%, series coins 97.4%, forward-test first coins 75.8% (33): the first launch is the weak point (`reports/plan/20261205-1724.md`).
- 2026-12-05 20:04 IST: shadow session 8 joined (9 of 9 agree; 5 Dec evening 8 of 9 drew the buying vs the night's 44 of 59: the dip was the night). The register is also scored on first spec coins (our launch): only ticker ≤ 8 keeps its sign (93.7% vs 75.0%), the rest flips, so first-coin misses are base risk; topical name words lean on first coins only (`reports/plan/20261205-2004.md`, `reports/shadow/20261205-2004.md`).
- 2026-12-05 22:40 IST: backtest "Market gate" (simulation, every collected coin; the hour's earlier coins' +3 pts within 20 s): on 5 Dec it splits the day (2–5 SOL 78.9% open vs 54.9% closed, spec coins 90.5% vs 45.5%), on the other six days it closed on 30 of 2,109 coins: a lean, one dip event (`reports/backtest/20261205-2223-real.md`, `-2225-real.md`, `-2225-real-axiom-round.md`).
- 2026-12-05 22:41 IST: shadow session 9 (19 of 19 drew the buying; 5 Dec evening 27 of 28 vs the night's 44 of 59). Risk "as we'd run it" (straight to Pump + creator fees claimed): a miss −2.6% vs −4.4%; our launch 92.0% (150), forward test 82.9% (41) (estimate). Code-review fixes (ledger create-tx sweep: 20 of 39,678 wins → losses, spec unchanged; collector budget; engine fill delay; usage sync; LCG) (`reports/plan/20261205-2241.md`).
- 2026-12-05 23:59 IST: sell timing as optimal stopping (plan "Dynamic exit"): selling at the trigger keeps the most wins; holding ~8 s trades ~3 points of wins for ~+15 points of mean (later half 87.3% / +44.4% vs 90.1% / +29.3%, estimate; `reports/plan/20261205-2359.md`).
- In progress: daily scheduled runs for a week → `/new-run` (runs `npm run refresh`, then updates FINDINGS.md).
- Schedule (IST): Mon 08:00, Tue 09:00, Wed 12:30, Thu 16:00, Fri 19:30, Sat 23:00, Mon 02:30 (the Sun 21:00 UTC run); each ~5 h. The crons themselves are UTC (GitHub).

## Stack
Node 24 + TypeScript via `tsx`. **CommonJS — do NOT add `"type": "module"`** (pump-sdk's ESM build crashes on anchor's BN export).
Pinned: `@pump-fun/pump-sdk@4.3.1` (only the `@pump-fun/` scope, no look-alikes), `@coral-xyz/anchor@0.31.1`, `@solana/kit@8.6.0`, `bn.js`, `bs58`.
Our code uses **`@solana/kit`** for Solana RPC, addresses and PDAs. Don't add `@solana/web3.js` or `@solana/spl-token` back as direct deps. pump-sdk and anchor
still depend on web3.js v1 internally, so it stays in `node_modules`, and values they return (decoded events, `GLOBAL_PDA`, …) are web3.js
`PublicKey`s: convert them with `.toBase58()` / `address(…)`. Where an SDK function needs a `PublicKey`, reuse one the SDK exports (`SOL_LIKE_QUOTE_MINTS`,
`PUMP_PROGRAM_ID`). The SDK decoders only read `.data`, so pass `sdkInfo(base64)` from `src/rpc.ts`.
**After any dependency change, test `npm ci` with the newest npm 11** (`npx -y npm@11.21.3 ci` in a copy, or newer): Actions' Node 24 ships a newer, stricter npm
than a local Node 24.10 (npm 11.6.1). On 2026-11-29 the kit migration's lockfile lacked `ws`'s optional `bufferutil`/`utf-8-validate`/`node-gyp-build`;
npm 11.6.1 accepted it, the runner's `npm ci` failed in 20 s.

## Commands
User-facing guide (what each command does, when, in what order): `docs/commands.md`. Keep it in sync when a command or option changes.

| Command | Does |
|---|---|
| `npm run collect -- --collect-min 180 --follow-min 120 [--poll-sec 15] [--fast-sec 1] [--fast-min 2] [--plain-sec 5] [--plain-min 30] [--no-budget] [--out data/x.json]` | Record new coins (read-only) |
| `npm run local -- [all\|collect\|ledger] [--collect-min 180] [--follow-min 120] [--ledger-args="…"] [--no-push]` | The GitHub jobs on the owner's computer, same order: collect → push → fetch → ledger → push. Preflight: RPC host, GitHub runs in progress (`gh`), push access; collector under `systemd-inhibit`; Ctrl-C once ends collecting and continues |
| `npm run refresh [-- --no-fetch]` | After a run: fetch, health-check the full runs, backtest them, build the real-dev report if ledgers exist, name the reports to compare with (`/new-run` builds on it) |
| `npm run fetch-data` | Copy all run files and ledgers from the `data` branch into `./data`, `./data/ledgers` (SSH, falls back to public HTTPS) |
| `npm run push-data -- [--dry-run] [--include-unfinished] [--min-collect 30]` | Upload finished local runs (`data/*.json`) to the `data` branch as `runs/local-YYYYMMDD-HHMM.json.gz`, and local ledgers (merged per coin) as `ledgers/<id>.json.gz` |
| `npm run backtest -- [files/dirs] [--dev-buy 1\|real] [--min-dev-sol 0] [--max-dev-sol X] [--max-lag 30] [--top 25] [--seed 1] [--fill-delay 0] [--tick-until 1800] [--launch-cost 0] [--tool "Axiom (j7m.io)"] [--amount any\|round\|other] [--no-report]` | Backtest (simulation) → `reports/backtest/<ts>.md` (`-real.md` for like for like) |
| `npm run ledger -- [run files] [--since-days 2] [--settle-days 30] [--concurrency N] [--limit N] [--max-minutes M] [--refetch]` | Fetch the real devs' own transactions per coin (RPC with history) → `data/ledgers/<run id>.json` |
| `npm run deployers -- [ledger files/dirs] [--runs data] [--min-launches 3] [--no-report]` | Real devs' wins and losses (on-chain facts, offline) → `reports/deployers/<ts>.md` + `data/deployers.json` |
| `npm run launch-rules -- [ledger files/dirs] [--runs data] [--min-n 40] [--top 20] [--within round-2-5] [--no-report]` | Launch choices (dev buy, round amount, …) scored on real devs' closed outcomes: chosen on the earlier half, scored on the later (facts, offline) → `reports/launch-rules/<ts>.md` |
| `npm run launch-model -- [ledger files/dirs] [--runs data] [--train 0.7] [--l2 1] [--no-report]` | P(win \| launch choices): L2 logistic regression on real devs' closed outcomes, fitted on the earlier 70%, scored on the rest (log-loss, AUC, calibration), P(win) per candidate dev buy (model estimate) → `reports/launch-model/<ts>.md` |
| `npm run early-buyers -- [run files] [--min-dev-sol 2] [--max-dev-sol 5] [--sample N] [--window-sec 15] [--max-txs 600] [--max-buyers 12] [--min-buy-sol 0.05] [--mint X]… [--max-minutes M] [--estimate] [--no-gtfa] [--history-pages 3] [--deployer-history] [--deployer-funding]` | Every trade in each coin's first seconds + the big buyers' funding (RPC with history, heavy) → `data/early/<run id>.json` |
| `npm run early-report -- [early files/dirs] [--ledgers data/ledgers] [--no-report]` | Who the early buyers were (linked to the deployer or not) and the real devs' outcomes by it (facts, offline) → `reports/early/<ts>.md` |
| `npm run bots -- [early files/dirs] [--min-coins 3] [--min-deployers 3] [--max-pairs N] [--max-minutes M] [--report-only]` | Wallets that buy early across unrelated deployers (bots): their trades per coin (RPC) → `data/bots/bots.json`; registry, triggers, exits, P&L → `reports/bots/<ts>.md` |
| `npm run metadata -- [run files] [--min-dev-sol 2] [--max-dev-sol 5] [--concurrency 3] [--limit N]` | Each coin's public metadata JSON (socials, createdOn, image host) via HTTPS, no RPC; IPFS through gateways that answer scripts → `data/meta/metadata.json` (cache, local) |
| `npm run plan -- [early files/dirs] [--ledgers data/ledgers] [--runs data] [--shadow data/shadow] [--meta data/meta/metadata.json\|none] [--tool "Axiom (j7m.io)"\|any] [--pts 3] [--sec 5] [--stake 5] [--tip 0.01] [--no-report]` | The current launch spec scored on facts: does the buying come (unlinked +pts within sec), did devs who sold into it win, the estimate, time split, per IST day (drift; a drift check of the latest day: binomial chance, seen vs new wallets), per 4-hour IST band and the latest day vs the same hours earlier, one wallet over many launches (does the buying fade, does the previous coin predict the next), and **risk** (our launch replayed on each coin's trades: result distribution, execution facts, bankroll) → `reports/plan/<ts>.md` |
| `npm run shadow -- [--min 120] [--commitment processed\|confirmed] [--pts 3] [--sec 5] [--watch-sec 15] [--tool "Axiom (j7m.io)"] [--out data/shadow/x.json]` | Watch live spec launches and run our trigger on them, timing every update (read-only) → `data/shadow/<UTC>.json` |
| `npm run shadow-report -- [shadow files/dirs] [--early data/early] [--no-report]` | Shadow sessions: lags, live trigger, joined with the early-buyers facts → `reports/shadow/<ts>.md` |
| `npm run curve` | Check `curve.ts` against the SDK on live params + print the bag-value table |
| `npm run json -- <file> [jq filter] [jq flags]` | Formatted view of any `.json` / `.json.gz` data file through jq (read-only; stored files stay compact) |
| `npm run rpc-usage` | Helius/Alchemy plan usage (used, left, cycle end) per endpoint → `data/usage/history.json`; bulk jobs read it and keep a budget (`--no-budget` to skip) |
| `npm run rpc-check` | Test every configured RPC endpoint (HTTP, transaction history, websocket) and the pool's load sharing; prints hosts only |
| `npm run typecheck` | `tsc` (`noEmit`; scripts always run through `tsx`, nothing is built) |
| `npm run check [-- --update]` | Verify everything offline (~1 min): typecheck, guard tests, curve vs SDK, backtest regressions, ledger parser, deployers and early-buyers regressions, RPC pool |

**Reports** (2026-12-02, owner): one folder per type, `reports/<kind>/<IST stamp>[suffix].md` (`plan`, `deployers`, `launch-rules`, `launch-model`, `early`, `bots`, `backtest`),
written through `writeReport()` in `src/reports.ts`, which also puts a "Report type" line (facts / simulation / estimate) under each title (files only, not stdout).
`reports/README.md` is the index: what each type answers, what it is based on, reading order. A new report type gets its kind in `REPORT_KINDS` and a row there.

**Before committing, run `npm run check`** (offline, no secrets). It runs (1) `tsc`, (2) the guard hook tests, (3) `curve.ts` vs the SDK on the
accounts snapshot `test/fixtures/pump-accounts.json`, and (4) the full backtest on `test/fixtures/runs/` (259 real coins: every 5th plain coin of
`runs/20261129-0540`, the 77-coin all-types live test, 20 duplicates for the dedupe; 3 offensive names redacted), which must reproduce `test/expected/backtest.md` exactly
(and with `--dev-buy real`, `test/expected/backtest-real.md`),
(5) `parseTx` on 5 real raw transactions (`test/fixtures/txs.json.gz`) against `test/expected/ledger-txs.json`, (6) `npm run deployers` on the real ledgers
of 57 of those fixture coins (`test/fixtures/ledgers/`) against `test/expected/deployers.md` (and `npm run launch-rules --min-n 3` / `npm run launch-model` against `test/expected/launch-rules.md` / `launch-model.md`), (7) `npm run early-report` on 5 real coins' first 15 s (`test/fixtures/early/`: a bundle, a quiet coin, busy ones; fetched 2026-12-01) against
`test/expected/early.md` (and `npm run plan --tool any` against `test/expected/plan.md`: 2 round fixture coins, risk replay included; `test/risk.ts`: the replay reproduces the fixture dev sells within 1,000 lamports, plus synthetic fired / no-buyer / slot / clamp / bankroll cases; `npm run shadow-report` on one real session, `test/fixtures/shadow/` + the early facts of one of its coins `test/fixtures/shadow-early/`, against `test/expected/shadow.md`), (8) `npm run bots --report-only` on that fixture + its 3 fetched bot pairs (`test/fixtures/early/bots/`) against `test/expected/bots.md`, (9) the RPC endpoint pool against local fake servers (`test/rpc-pool.ts`), and (10) `npm run json` on a fixture `.json.gz` (skipped without jq).
A regression failure lists the changed lines. If the change is intended (a new strategy or feature, a fixed bug), review it, run `npm run check -- --update`,
commit the new expected file with the change, and say in FINDINGS.md what moved. `npm run curve` repeats check (3) live on fresh mainnet params.
The backtest's bootstrap is seeded per strategy (`--seed`, default 1), so reports repeat exactly.
The backtest reads `.json` or `.json.gz`. It skips coins first seen more than `--max-lag` s after their create, and coins that didn't complete
and were followed for less than 90% of `followMin`, so short local runs keep few coins.
That check is relative to each run's own `followMin`, so a plain `npm run backtest` on `./data` would mix in the 10-minute test runs (`runs/20261129-0510`, `-0526`)
and smoke files. `npm run refresh` picks only full runs (≥ 30 min discovery, finished); for a manual backtest, pass the full runs explicitly.

## How it works
- **RPC endpoints** (`src/rpc.ts`, 2026-12-01): `SOLANA_RPC_URL` (one URL or several, comma/space-separated) plus `SOLANA_RPC_URL_2`, `_3`, … (GitHub secrets of the
  same names, up to `_4` in the workflows; budgets per endpoint, so two accounts of one provider each keep their own; Helius project ids `HELIUS_PROJECT_ID`, `_2`, …, each key finds its own); unset → the public RPC. Every `rpc()` call goes through one **pool**: the ready endpoint with the lowest
  (in flight + 1) × recent latency gets the request, so faster endpoints take more; one that answers 429/5xx or fails cools down (0.5 s doubling to 30 s,
  a burst counts once) and the retry goes elsewhere; a `getTransaction` that one endpoint returns null for is asked of the others first. Each endpoint learns its rate limit
  (requests in flight: a 429 halves it, successes raise it) and its plan: a "not on your plan" answer (403, archive not available, method not found)
  sends the request elsewhere at once, and after ≥ 50 refusals outnumbering successes that method isn't sent there any more (e.g. Chainstack
  without archive keeps polling and websockets, not ledger history). The collector
  polls its chunks in parallel (4 per endpoint, 2 on the public RPC) and subscribes on **every** endpoint's websocket at once, deduplicated by signature
  (a gap only when all are down). Bulk jobs default to 8 workers per keyed endpoint (`defaultConcurrency()`). Run files store `rpcHost` as the hosts,
  comma-separated. Jobs end with `poolSummary()` (requests per host). **Budgets** (`src/rpc-usage.ts`, 2026-12-02): `ledger`, `early-buyers` and `bots`
  start with `applyBudgets()`: Helius Admin API usage (`HELIUS_PROJECT_ID` + the key in the Helius URL; credits, 1 per standard call) and Alchemy Usage API
  (`ALCHEMY_ADMIN_KEY`; CU: getTransaction/getSignaturesForAddress 40, getMultipleAccounts/getSlot 20; allowance from its cap or `ALCHEMY_MONTHLY_CU`)
  → each endpoint's budget for the job = min(left − 20% of the plan, 2 days at the even pace to the cycle end); the pool stops at it and the job
  saves and stops (`poolExhausted()`). Unknown usage = no budget. Snapshots go to `usage/history.json` on `data`. Tested offline by `test/rpc-pool.ts` (check step 9).
- **Discovery** (`src/collect.ts`): websocket `logsSubscribe {mentions: [TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM]}` (Pump's mint_authority;
  every create mentions it). Decodes `CreateEvent` + the dev's buy (`TradeEvent`) from `Program data:` logs with `BorshEventCoder(pumpIdl)`.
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
- **Polling:** every 15 s, `getMultipleAccounts` on 50 curves + their 50 dev-wallet token accounts (each coin's own token program) per call. Samples stored on change.
  **Fast lane** (2026-12-02, `--fast-sec 2 --fast-min 2`): coins younger than 2 min are polled every 2 s instead (the 15 s loop takes them over after);
  the first change is seen at a median ~2 s (was ~9 s). **Faster sampling (owner, 2026-12-02 19:15 IST):** fast lane **1 s** (all types, first 2 min),
  **plain lane** `--plain-sec 5 --plain-min 30` (plain SOL coins, the only ones scored, every 5 s until 30 min old), 15 s for everything else; each lane
  has its own loop. ~60k requests per 5-hour run (was ~40k); the collector calls `applyBudgets("collect", { reserve: 0 })` (Helius/Alchemy credit share, as the bulk jobs but without holding back the 20% reserve, which is its own; a run whose endpoints all run out records `budgetOutAt` and `refresh` flags it;
  an endpoint over budget gets no more polls, Chainstack has no usage API and so no budget). Run files record `fastSec`/`fastMin`/`plainSec`/`plainMin`;
  runs before 2026-12-02 have 15 s samples only, `runs/20261202-0824` 2 s / 15 s.
  Each coin followed `follow-min` after creation. Snapshot saved every 60 s and on SIGINT/SIGTERM.
- **Curve math** (`src/curve.ts`): bigint, mirrors SDK 4.3.1; parameters come from the snapshot stored in each run file.
  `devSellSol` = sell proceeds + the creator fee on the dev's own sell (it goes to the dev's own creator vault).
- **Engine** (`src/engine.ts`): our dev replaces each coin's original dev:
  `market = observed − originalDevBalance/793.1M`, `progress = market + ourHeld/793.1M`. Other traders are assumed NOT to react
  to our sells (optimistic for upside). Must be fully sold before migration (last pre-complete sample) or at the end of the window.
  **Poll ticks** (`pollTicks`, 2026-12-02): for runs that record their lanes (fast-lane runs), the backtest replays every poll, not only the stored
  changes (a poll without a change = same state), up to `--tick-until 1800` s; so time-based plans and `--fill-delay` act at real poll times (~1–5 s). Older runs: changes only.
- **Deployment features** (`src/features.ts`): rule-based, no API (the owner chose this over an LLM labeler on 2026-11-29). Per coin: dev-buy bucket,
  **known at launch:** ticker used in the previous 60 min (`tickerBefore`), deployer's coins in the previous 60 min (`deployerBefore`; both "history unknown"
  when the data doesn't cover that hour), known-memecoin ticker; **hindsight** (they count later coins, e.g. copycats of a coin that pumped; describe only,
  never use in a launch rule): ticker reuse within ±60 min, trend role (first with the ticker or follower), deployer's coin count and rank. Also:
  spam/test name, ticker derived from name, keyword theme, script, hour (IST, 4-hour bands; `hourIst`), metadata URI, **launch tool** (`tool`, from the URI's
  host: `j7m.io` = Axiom, `ipfs.io` = pump.fun's site, Uxento, …; 2026-12-02: the strongest launch choice after size). The backtest's "By deployment feature" tables compare them on
  every coin type, with "others ≥ bag" (others' net buying ever exceeded our bag, so a win was possible at all). Keyword lists are small on purpose: extend them from the data.
- **Strategies:** catalogue of the 12 families and building blocks, with the best result of each so far: `docs/strategies.md`.
- **Win factors** (`docs/win-factors.md`, 2026-12-05, owner: "keep every small element which will impact our wins"): the register of every element (launch choices, wallet, trigger/timing, costs, outside conditions) with status (rule / holds / lean / no effect / flips / watch / assumed), evidence and source. Keep it current with each finding; a new pre-launch factor gets a row in `npm run plan`'s factor register (`F` in `src/plan.ts`).
- **Playbook** (`docs/playbook.md`): the current answer to "how does a deployer become profitable" (best deployers and what they do, best sell plans,
  open questions), every number labelled fact or simulation; `/new-run` rewrites it.
- **Backtest** (`src/backtest.ts`): a **simulation** (labelled so in the report): population stats, what real devs did (from 15 s samples),
  every strategy's mean/median/P(profit)/90th pct/sells, bootstrap CI for the top 10, the top 10 by **P(profit)** (the goal metric, Wilson 90% CI),
  out-of-sample checks by mean and by P(profit) (rank on earlier half of coins, score on later half) once ≥40 coins, and others' buying at the first poll by
  real dev-buy size (heavy early buying may be a bundle). `--dev-buy real` = **like for like**: our dev buys what each coin's real dev bought (same tokens,
  cost = its SOL + fees via `Curve.firstBuyCost`), results per 1 SOL spent; with `--min-dev-sol`/`--max-dev-sol` it scores one buy-size band.
- **Early buyers (facts only)** (`src/early-core.ts`, `src/early-buyers.ts`, `src/early-report.ts`, 2026-12-01): for plain SOL coins in a dev-buy band, every Pump
  trade in the first `--window-sec` (15) s from `getSignaturesForAddress(bonding curve)` back to the create + `getTransaction` (user, SOL, tokens, slot, payer,
  signers); for the 12 largest other buyers and the deployer, who last sent them SOL (one hop: the newest 3 txs before the buy, sender must sign and pay);
  for linked buyers, all their trades of the coin; the deployer's funding (`deployerFunding`, the same one-hop check; from 2026-12-05 for every coin, before only when a buyer's funding was checked, so coins nobody bought lacked it; `--deployer-funding` fills it in); the deployer wallet's history before the create (`deployerHistory`: transactions counted up to 3,000 and the oldest one's time, i.e. how used and how old the wallet is; 2026-12-02, `--deployer-history` fills it in for coins already fetched; the plan report splits by it, because a launch from a new wallet is what ours would be). **Busy coins carry hundreds of bot txs in their first seconds** (one bot program lists ~10 coins' curves,
  mints and curve token accounts per tx and succeeds without trading): no per-coin account separates them from trades, so every window tx is fetched
  (`--max-txs 600`; `coveredSec` records what a capped coin covers). On Helius (2026-12-02) steps 1–2 are one `getTransactionsForAddress` call per coin (full txs of the
  curve around the window, oldest first; 10 credits per 100 txs, ~10× cheaper and one request instead of hundreds), also the linked buyers' outcomes; other
  endpoints answer "unsupported method" and are dropped for it at once; without Helius or after one failure the two-step fetch runs (`--no-gtfa` forces it). Labels are derived in the report, never stored (`labelBuyers`): linked = in the create
  tx / dev wallet signed or paid / funded by a dev wallet / same funder as the deployer; "shares a funder with another early buyer" is shown apart (exchanges);
  "no link found" is not proof of independence. **Operator pattern** (2026-12-02, also linked): wallets that buy early in ≥ 5 coins, ≥ 80% at one exact
  non-round dev buy and in ≥ 30% of all coins at it, plus wallets with ≥ 90% of their coins in such series (`operatorWallets`; e.g. 84 wallets across the
  3.46 SOL series of 112 deployer wallets, mostly the same as the 3.49 series). Files: `early/<run id>.json.gz` on `data` (merged per coin like ledgers; manual workflow `early-buyers.yml`).
- **Bots (facts only)** (`src/bots.ts`, 2026-12-02): a bot = a wallet that bought in the early window of ≥ 3 coins of ≥ 3 deployers and was never linked to
  a deployer. For each (bot, coin): all transactions of its token account for the mint → `outcomeOf` (SOL in/out, sells, first buy / first and last sell
  times, holds). Stored in `bots/bots.json.gz` on `data` (merged per pair). Report: bots' share of early buying and the real devs' win rate with/without a
  bot entry by dev-buy size (trigger), the registry, trading by entry speed, the game (2026-12-02: the dev's first sell against its bots' sells,
  the bots' payoff on round vs other amounts, the round effect per day as a drift check), operators (shared funder). Runs after `early-buyers` in its workflow.
- **Shadow mode (2026-12-03, owner chose it over a devnet test)** (`src/shadow.ts`, `src/shadow-report.ts`): read-only, live. Discovery as the collector
  (shared decoder `src/create-decode.ts`); the spec as `plan` (shared `src/spec.ts`: round dev buy > 2 and ≤ 5 SOL, launch tool; bundles counted, not watched).
  Per spec coin, for 15 s, one websocket per endpoint (`WsHub`, subscriptions added/removed live): `accountSubscribe` on the curve (the trigger: tokens sold
  − the dev's buy + the dev's sells, in points; linked buyers can't be told apart live) and `logsSubscribe` on the curve (per-trade lag; misses the first slot
  or two, which already hold the buying), plus `slotSubscribe` (when each slot was first seen here: lags are relative to the node's view). Measures our
  reaction lag, the one assumed input of the estimate; the send-to-land time stays an assumption (this repo never sends). Report joins `data/early`.
  `early-buyers` accepts a session file too (`shadowCoins()`: t0 = arrival time) → `early/shadow-<session>.json`, so a session needs no collect run beside it.
- **Risk (2026-12-03, `src/risk.ts`, printed by `npm run plan`; estimate built from facts):** our launch replayed on each spec coin's early trades: our dev
  in the real dev's place (its create-tx buy: tokens and cost from the Pump event), the others' trades unchanged (up to our sell they are what they really
  did after the same create and buy), the whole bag sold k slots after the trigger slot (or at --sec), at the worse of landing first or last in that slot.
  Curve state at the sell = our tokens + others' net tokens (constant product: state depends only on tokens out); `curve.sell` on the run's own params.
  Checked against every real dev sell in the window: 1,430 sells reproduced (error 0.000% per SOL). Overhead = the real spec devs' SOL beyond their Pump
  trades, ≈ 1.2% of buy + sells, ~0 fixed (a platform fee, not rent), charged as a rate; per tx (`txOverhead`, 2026-12-04) the create tx ~0.9%, router sells ~1.4% (a router's fee: a sell straight to Pump skips it; scenario row with `--tip`). Linked buyers' trades left out; others' net below 0 clamped.
- **Real-dev ledger (facts only)** (`src/ledger-core.ts`, `src/ledger.ts`, `src/deployers.ts`): what each coin's own dev wallets (devWallet, deployer, creator)
  actually did, from finalized transactions, with every fetched signature kept. `ledger.ts` calls `getSignaturesForAddress` on each dev wallet's **token account for that mint**
  (only that coin's buys, sells, transfers and closes touch it; cheap even for bots with thousands of txs) plus the create tx, then `getTransaction`
  for each new signature. **Failed signatures:** up to 25 new per coin and check are fetched; more (bots probing the dev's account: thousands on coins that pumped)
  are only counted (`failedSkipped`, shown in the report), since a failed tx costs its payer just the fee. `getTransaction` uses
  `maxSupportedTransactionVersion: 1` (version-1 txs exist since late 2026). `parseTx` keeps per dev wallet: exact lamport change (+ wrapped SOL), token balance
  of the mint before/after, other mints touched (*mixed* tx), outsiders' token changes, top-level non-plain programs, lamports of accounts the tx closed (`closed`, from 2026-12-01: rent back), and Pump events
  (read from Pump's self-CPI event instructions, which are never truncated; "Program data:" logs only as a fallback: Mayhem txs' logs get cut).
  `summarize` derives the launch: **result** = sum of the dev wallets' exact SOL changes (clean txs in full: create cost, buys, sells, fees, tips, rent;
  mixed txs: only this mint's Pump-logged amounts; txs without a dev trade of the mint and without a change of its balance, e.g. wallet sweeps that close
  the empty token account: only the rent they return, minus the fee (2026-12-02 fix, `sweptOut`)). Status: **win/loss** (holds none any more, result > / ≤ 0), **open** (still holds: never valued),
  **moved** (tokens left/arrived by transfer), **no trade**, **unresolved** (facts incomplete), **skipped** (other quote). Creator fees are excluded (vault, claimed separately).
  The one formula (`tradeNet`: buy pays sol + fee + creator fee, sell gets sol − fee − creator fee) is self-checked in every report against exact balance changes
  of txs sent straight to Pump, minus the rent of accounts they closed (router txs can take their own fee or have a sponsor pay gas). A cut log ("Log truncated")
  makes a launch unresolved only if Pump may have run in that tx (wallet sweeps of hundreds of accounts get cut too).
  `deployers.ts` dedupes per mint, adds coin type and launch features from the run files, and reports outcomes, how winners vs losers traded, win rate by feature,
  plain SOL by dev-buy size with and without co-buyers in the create tx (a bundle) and by others' buying at the first poll,
  and per deployer (successful = net positive over ≥ 3 closed launches; addresses shortened in reports). Both reports load through `src/launches.ts`.
- **Launch rules (facts, `src/launch-rules.ts`, 2026-12-02):** every rule of one or two choices known before launching, chosen on the earlier half of closed
  plain SOL launches without co-buyers in the create tx (bundles left out: the co-buyers are the operator's wallets, not in the dev wallet's result), scored
  on the later half and on deployers not seen in the earlier half. Rules allowing the same launches count once. The earlier-half pick overstates by ~11 points.
- **Launch model (estimate, `src/launch-model.ts`, 2026-12-02):** same population and choices as one-hot features (round split at 2 SOL: round 1.00 SOL loses,
  round 3.00 wins), logistic regression with an L2 penalty by Newton's method (no dependency), fitted on the earlier 70% by create time, scored on the rest
  against the base rate and the round rule (log-loss, Brier, AUC, calibration table); then P(win) per candidate dev buy, refitted on all.

## Adding a strategy
1. Write a builder in `src/strategies/basic.ts` (or a new file) returning `Strategy { id, family, target(state) }`.
   `target` returns how many tokens to **hold** after this tick; the engine sells the difference. Keep it stateless — derive
   "already done" from `peak`, `soldSol`, `held`, `t` in `TickState` (`src/strategies/types.ts`).
2. Combine with `allOf(id, family, ...parts)` (holds the minimum any part wants).
3. Register a `Family` with a param grid in `src/strategies/index.ts`. Ids must be unique and stable (duplicates throw).
4. `npm run check` (the regression fails because the tables gain the new strategy: review, then `-- --update`), then `npm run backtest` on real runs
   and record what changed in `FINDINGS.md`.
Use `peakMarket`/`market` (not `progress`) for trailing stops, so our own sells don't trigger them.

## Data
- Run file (`src/types.ts`, `version: 1`): `run` (times, rpc host, ws gaps/reconnects, counts), `params` (Global + fee-tier snapshot),
  `coins[]` (mint, creator, t0, seenAt, dev buy, `samples: [t, progress, devBalance]`, peak, completeAt, plus the type and deployer fields above;
  all optional fields are missing in older files).
- GitHub Actions (`.github/workflows/collect.yml`) runs daily at rotating times (one cron per weekday, written in UTC as GitHub requires; IST in the schedule above), 180 + 120 min,
  and commits `runs/YYYYMMDD-HHMM.json.gz` to the **`data` branch** (+ a 30-day artifact backup). `data/` is gitignored on main.
  Step-by-step walkthrough of a run: `docs/github-actions.md` (keep it in sync when the workflow or collector changes).
- **Local runs** (owner's own terminal, any time, e.g. when Actions isn't running): `npm run local` (collect → push → ledger → push), or by hand `npm run collect` writes `data/<start>.json`, then `npm run push-data` (needs the owner's SSH key)
  adds it to the `data` branch as `runs/local-…`. It skips unfinished runs and runs with < 30 min of discovery (actual: a run stopped early counts
  only the minutes it ran, `discoveryMin` in `src/runs.ts`), and refuses a file whose run info holds a URL or key.
  **Overlapping runs record the same coins:** the backtest keeps one copy per mint (full window first, then seen soonest, then most samples) and reports the duplicates it dropped.
- **Ledgers:** `ledgers/<run id>.json.gz` on the `data` branch (run id = run file name without `local-`), written by `.github/workflows/ledger.yml`
  (after every collect run, daily at 17:30 IST (12:00 UTC) for coins < 2 days old or still open < 30 days, and by hand; needs RPCs with history) or by the owner's
  `npm run ledger` + `npm run push-data`. Incremental: each token account keeps its newest fetched signature. Copies are merged per coin, the most recently checked wins,
  so pushes never replace newer facts. `npm run fetch-data` copies them to `data/ledgers/`. `data/deployers.json` is derived: rebuilt by every `npm run deployers`, never edited.
- **Shadow sessions:** `data/shadow/<UTC start>.json` → `shadow/<name>.json.gz` on `data` (`push-data`, finished sessions only; header checked for URLs).
- **Early-buyer files:** `early/<run id>.json.gz` on the `data` branch, from `npm run early-buyers` + `npm run push-data` or the manual `early-buyers` workflow;
  merged per coin (most recently checked wins); `npm run fetch-data` copies them to `data/early/`.
- `legacy/` on the `data` branch: attempt-1 file from token-launch (HTTP discovery, mostly late-seen coins; not v1 format — completion stats only).

## Harness (hooks)
- `.claude/settings.json` (committed) runs two Claude Code hooks; review or disable them with `/hooks`:
  - **Guard** (`.claude/hooks/guard.cjs`, PreToolUse on Bash and file writes): denies commands that print `SOLANA_RPC_URL…` (every endpoint variable)/`SOLANA_WS_URL`/API keys,
    dump the environment or touch `.env`; denies writing secrets anywhere, keypair/`.env` files, or signing/sending code under `src/`.
    To check whether a secret is set, use `${VAR:+set}`, which the guard allows.
  - **Typecheck** (`.claude/hooks/typecheck.cjs`, PostToolUse): after an edit to `src/**/*.ts`, runs `tsc` (~4 s) and returns errors to Claude.
    Mid-way through a multi-file change the errors are expected; finish the change.
- **Git pre-commit** (`.githooks/pre-commit`): blocks commits that add secrets, keypair/`.env` files or signing code under `src/`.
  Enable once per clone: `git config core.hooksPath .githooks`. Bypass only deliberately: `git commit --no-verify`.
- **Skill `/new-run`** (`.claude/skills/new-run/SKILL.md`): the procedure after each finished run: refresh, health check, compare reports, write FINDINGS.md honestly.
- `npm run check` (see Commands) is the feedback layer: it includes the guard tests and the backtest regression.
- Both hooks share their patterns in `.claude/hooks/patterns.cjs`. Change patterns there, then run `bash .claude/hooks/test.sh` (allow/deny cases + a no-false-positive pass over `src/`).

## Rules
- Never sign or send transactions; never add keypairs.
- `SOLANA_RPC_URL`, `SOLANA_RPC_URL_2`, … / `SOLANA_WS_URL` / `HELIUS_PROJECT_ID` / `ALCHEMY_ADMIN_KEY` may embed or be API keys: they are Actions secrets / local env only. Print `hostOf(url)` / `rpcHosts()` only, never a URL.
- **What the research needs from the owner** lives in `docs/owner-needs.md` (blocking items first): keep it current; don't ask in chat what can wait there.
- Keep `FINDINGS.md`, `docs/roadmap.md` and this file updated as learnings come in (owner's standing request), not only at the end.
- **Facts vs simulation (owner, 2026-11-30):** findings about real devs come only from on-chain facts (the ledger). Never present an estimate as a fact:
  unknowns get their own status (open, moved, unresolved), and anything simulated (the backtest) or estimated is labelled as such.
- Repo is **public**: no secrets, no personal data in commits or reports.
- **Times are India Standard Time (IST, UTC+05:30; owner, 2026-12-02)** in everything people read: reports (titles, file names, hour and day tables), logs, docs,
  `docs/log.md` and `docs/owner-needs.md`. Use `src/time.ts` (`istTime`, `istStamp`, `istDay`, `istHour`, `istClock`). Unchanged on purpose: stored data (unix
  seconds; ISO UTC in machine-read JSON), run ids (`runs/YYYYMMDD-HHMM` = UTC collector start, the key of ledgers and early files on `data`), GitHub cron
  lines (UTC only). Entries written before 2026-12-02 17:00 IST say UTC and stay as written.


