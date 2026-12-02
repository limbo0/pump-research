# Roadmap

Everything planned or proposed but not built yet, and the decisions waiting for the owner. When an item is done, delete it here and record
the result in `FINDINGS.md` (results) or `CLAUDE.md` (how things work). Dates are when the item was raised.

## Next: who are the early buyers? (2026-11-30, highest priority; narrowed 2026-12-01)
**Known from the ledger now (facts, 2026-12-01):** real plain SOL devs with a 2–5 SOL buy won 81.0% of closed launches; 22% of those launches had other wallets
buying **inside the create tx** (a bundle), concentrated at 3–3.5 SOL (76%). Without them: 76.2%, and the split is sharp: where others had bought < 10 points by
~11 s, real devs won 51.7%; ≥ 10 points, 88–95%. **Still unknown:** who those fast buyers are in the 263 launches with ≥ 10 points and no co-buyers
(bots reacting to the dev buy, or the deployer's wallets in separate txs, e.g. Jito bundles). That decides whether ~76% (or more) is achievable for us.
**Built 2026-12-01:** `npm run early-buyers` + `npm run early-report` + the manual `early-buyers` workflow (CLAUDE.md → Early buyers). **Owner: run it**
(Actions → early-buyers, default args = all 2–5 SOL coins; then a 0.5–2 SOL control with `--sample 300`). What was built, against the plan below:
1. For each sampled coin, `getSignaturesForAddress(bonding curve)` back to the create tx, then `getTransaction` for the trades in the first 30 s.
2. Per early trade, record facts: wallet, seconds and slots after create, position in the block, SOL in/out, fee payer and signers (does the deployer sign or pay?),
   and the wallet's funding source one hop back (`getSignaturesForAddress(wallet)` just before its buy: SOL sent by the deployer or the dev wallet?).
3. Label each early buyer **linked** (paid, signed or funded by the deployer/dev wallets) or **not linked**; unknown stays unknown.
4. Report the share of early buying that is linked, by dev-buy size, and the real devs' win rate counting linked wallets' SOL as the deployer's (a bundle's true result).
Cost: planned 50–80 calls per coin; **measured on the public RPC (8 fixture coins): see FINDINGS / the fixture note** — busy coins need
300–600 because their first seconds carry hundreds of bot txs that succeed without trading (no per-coin account separates them; all are fetched). The 2–5 SOL launches without co-buyers (~480) ≈ 25–40k calls; the 128 with co-buyers (their wallets'
sells, to get the bundle's true result) ≈ 10k; a control of 300 coins at 0.5–2 SOL ≈ 20k. Run by the owner (`npm run local`-style, needs the Helius key) or as a workflow input.

## Open decisions (owner)
- **Usage budgets** (2026-12-02, built): add the secrets `HELIUS_PROJECT_ID` and `ALCHEMY_ADMIN_KEY` and the variable `ALCHEMY_MONTHLY_CU` (GitHub → Settings →
  Secrets and variables → Actions), and the same in your shell for local runs. Until then the jobs run unbudgeted. Check: `npm run rpc-usage`.
- **Helius `getTransactionsForAddress`** (2026-12-02): Helius-only JSON-RPC method returning up to 1,000 *full* transactions of an address, oldest first,
  filtered by block time and status, for **10 credits per 100 transactions** (vs 1 credit per `getTransaction` + signature pages today). For early-buyers
  (up to 600 window txs per busy coin) and the ledger that is roughly a 10× saving on Helius. The pool already routes a method only to endpoints that serve
  it (others answer "method not found" and are dropped for it). **Built 2026-12-02 for early-buyers** (window + linked buyers' outcomes; `--no-gtfa`
  forces the old path); pending a live comparison of both paths on the same coins. Next: the ledger (dev token accounts) and the bots' pairs, where a
  history has ≥ ~10 txs (below that the 10-credit minimum costs more than 1 + n single calls).
- **Extra RPC endpoints** (2026-12-01): the pool is built (`SOLANA_RPC_URL_2`, `_3`, …; CLAUDE.md → RPC endpoints). Add the second endpoint as a shell variable
  and as the Actions secret `SOLANA_RPC_URL_2`: polling, ledger and early-buyers then share the load, and the collector's websocket runs on both.
- **Follow window 240/60 instead of 180/120** (2026-11-29). Nothing happens after 30–60 min (all completions within 30 min; cutting coins to 60 min leaves
  the top 25 strategies and their means unchanged within 0.01), so 240 min discovery + 60 min follow gives ~33% more coins in the same ~5 h job.
  Needs only the workflow defaults and inputs. Catch: "hold to end" then means 60 min.
- **CI job for `npm run check`** on every push to `main` (2026-11-29): catches a broken change that skipped the local check. ~1 min of Actions per push.
  With an `npm ci` step it would have caught the 2026-11-29 lockfile failure (see CLAUDE.md → Stack) on push instead of at the next collector run.
- **Helius budget for the ledger** (2026-11-30; measured 2026-12-01): the first run used **146,111 calls for 13,018 coins (~11 per coin**, not the ~4 planned:
  more token accounts and txs per dev than in the fixture). Bulk failed txs (411,208 on 540 launches) were counted, not fetched. **Daily re-checks:** the 12:00 cron
  re-checks every coin younger than `--since-days 7` (≥ 1 `getSignaturesForAddress` per dev token account, ~28,000 coins at 4,000/day). Facts: once a dev's
  balance reached 0, a later token change came after 6 h in 9 of 9,684 launches and after 1 day in none (≤ 1.6 days observed). **Decided 2026-12-02 (Claude, under the owner's autonomy instruction): `--since-days 2` is now the default.** Recommendation was: `--since-days 2`
  (about 3.5× fewer re-check calls; open/moved coins keep `--settle-days 30`). Owner: compare with the plan's monthly credits.
- **Scheduled local runs** (2026-11-29): a systemd user timer that runs the collector between GitHub runs, then `npm run push-data`. Do a few manual
  long local runs first to see that the laptop keeps them alive (`systemd-inhibit`).

## Model (backtest) — in priority order (from FINDINGS.md → Model checks, 2026-11-29)
1. **Reaction to our sells:** calibrate from the 115+ real dev sells (others' net buying fell ~11 pts in 60 s after a dev sold ≥ half), apply it after
   each of our sells. Also report results by what the original dev did, or only on coins where the original dev held until our exit.
2. ~~Execution delay~~ Done 2026-12-02: `--fill-delay N` and the "filled 1 poll later" column (FINDINGS.md → Bag-relative sell levels). With 15 s polls the
   delay is coarse (one poll = ~15 s); the fast lane (below) is what measures a realistic 1–2 s fill.
3. ~~Match the scenario~~ Done 2026-11-30: `--dev-buy real` (like for like) with `--min-dev-sol`/`--max-dev-sol`.
4. **Validate across runs:** rank strategies on some days, score on others (done by hand for the like-for-like result, 2026-11-30: train 11-29 → test 11-30
   and back). Build it into the backtest as a per-run (leave-one-run-out) table once there are ≥ 5 runs.

## Data collection
- **Record the first minutes properly:** done in part 2026-12-02: the fast lane (2 s polls for the first 2 min) sees the first change at a median ~3 s
  (was 13 s). Still open: exact trades from the websocket. Before: the first change was seen at a median of 13 s and many peaks came before that. Real 2–5 SOL devs make their
  first sell at a median **3–4 s** (ledger, 2026-12-01), before our first poll: where others bought < 10 points, real devs won 52%, the simulation 35%.
  Either poll coins every 1–2 s for their first 2 min, or decode every `TradeEvent` from the websocket (exact prices, times and traders).
- **Ledger phase 2, all trades per coin:** after "early buyers" (above, the first 30 s only), every trader's trades: exact creator fees earned per coin,
  and buyer behaviour. Completed coins have thousands of trades: cost first.
- **Creator fees in the ledger:** claimed fees (`CollectCreatorFeeEvent` in the creator's txs) and the vault balance, per creator. Today results exclude them.
- **Follow moved tokens:** for "moved" launches, follow the receiving wallet one hop to see whether it sold (needs the receivers' token accounts).
- **Metadata:** fetch each coin's metadata JSON (description, socials) from its URI as extra launch features. Off-chain, many fetches: optional.

## Strategies to try
- **Launch filter + sell rule:** "launch only when X, then sell with rule Y", scored on the win rate of the launches it allows. This is the path to the goal
  (sell timing alone tops out at a 46% win rate even with hindsight). Use only features **known at launch** (`tickerBefore`, `deployerBefore`, our own dev buy,
  name/ticker, hour), never the hindsight ones. First candidate (revised 2026-12-01): dev buy 2.5–3 or 4–5 SOL with no bundle, sell fast (real devs: 79% / 85% closed wins without co-buyers);
  3–3.5 SOL dropped (its 90% is bundles). Pending "early buyers".
  **Built 2026-12-02:** `npm run launch-rules` (one- and two-choice rules, chosen on the earlier half, scored on the later half). Held: dev buy > 2 SOL in a
  round amount, 86.8% out of sample. Next: add a sell rule to it (score "launch round 3–5 SOL + sell plan Y" in the like-for-like backtest), and the early
  buyers' identity as a feature (do bots trigger on round amounts?).
- **Early rules:** decide at the first poll (e.g. sell unless market ≥ x by 15 s), momentum (Δ market per poll) and stall (no new buying for n polls).
- **Other coin types:** strategies for Mayhem / other-quote / holder-reward coins need their own curve math first.

## Harness
- **Session-start data status hook** (step 4 of the harness plan): show the newest runs and whether a collector is running at the start of every session.
  `/new-run` already fetches fresh data, so this only matters for sessions that don't start with it.
- **Collector smoke check** (`npm run smoke`): a 2-minute live run that asserts per coin type (e.g. most coins have a dev buy recorded). Would have caught the
  deployer ≠ creator bug without a manual test.
- **Tests for the scripts** (`push-data`, `refresh`): both had bugs that were caught only by manual tests.
- **Guard false positive:** the word `.env` anywhere in a command is blocked, also in message text. Kept strict on purpose; relax only if it gets in the way.
