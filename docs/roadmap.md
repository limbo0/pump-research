# Roadmap

Everything planned or proposed but not built yet, and the decisions waiting for the owner. When an item is done, delete it here and record
the result in `FINDINGS.md` (results) or `CLAUDE.md` (how things work). Dates are when the item was raised.

## Open decisions (owner)
- **Follow window 240/60 instead of 180/120** (2026-11-29). Nothing happens after 30–60 min (all completions within 30 min; cutting coins to 60 min leaves
  the top 25 strategies and their means unchanged within 0.01), so 240 min discovery + 60 min follow gives ~33% more coins in the same ~5 h job.
  Needs only the workflow defaults and inputs. Catch: "hold to end" then means 60 min.
- **CI job for `npm run check`** on every push to `main` (2026-11-29): catches a broken change that skipped the local check. ~1 min of Actions per push.
  With an `npm ci` step it would have caught the 2026-11-29 lockfile failure (see CLAUDE.md → Stack) on push instead of at the next collector run.
- **Helius budget for the ledger** (2026-11-30): ~4 RPC calls per new coin (~12,000 per 3,000-coin run) plus daily re-checks of open coins.
  Bulk failed txs (bots, thousands per pumping coin) are counted, not fetched; without that, 8 such coins in the fixture build needed 12,793 extra `getTransaction` calls.
  Check the first ledger run's call count (printed at the end) against the plan's monthly credits; lower `--settle-days` if re-checks cost too much.
- **Scheduled local runs** (2026-11-29): a systemd user timer that runs the collector between GitHub runs, then `npm run push-data`. Do a few manual
  long local runs first to see that the laptop keeps them alive (`systemd-inhibit`).

## Model (backtest) — in priority order (from FINDINGS.md → Model checks, 2026-11-29)
1. **Reaction to our sells:** calibrate from the 115+ real dev sells (others' net buying fell ~11 pts in 60 s after a dev sold ≥ half), apply it after
   each of our sells. Also report results by what the original dev did, or only on coins where the original dev held until our exit.
2. **Execution delay:** fill a sell at the next sample's price instead of the current one.
3. **Match the scenario:** by default, score coins whose creator bought ~0.5–2 SOL; leave out coins with no creator buy.
4. **Validate across runs:** rank strategies on some days, score on others, once the week of runs is in. Strategy ranking waits until then.

## Data collection
- **Record the first minutes properly:** the first change is seen at a median of 13 s and many peaks come before that.
  Either poll coins every 1–2 s for their first 2 min, or decode every `TradeEvent` from the websocket (exact prices, times and traders).
- **Ledger phase 2, all trades per coin:** the ledger (2026-11-30) has each coin's *dev* transactions. `getSignaturesForAddress(bonding curve)` would add every
  trader's: exact creator fees earned per coin, wallets buying in the create slot (facts toward telling bundles from organic buyers; the dev-buy-size
  signal is partly circular without it), and buyer behaviour. Completed coins have thousands of trades: cost first.
- **Creator fees in the ledger:** claimed fees (`CollectCreatorFeeEvent` in the creator's txs) and the vault balance, per creator. Today results exclude them.
- **Follow moved tokens:** for "moved" launches, follow the receiving wallet one hop to see whether it sold (needs the receivers' token accounts).
- **Metadata:** fetch each coin's metadata JSON (description, socials) from its URI as extra launch features. Off-chain, many fetches: optional.

## Strategies to try
- **Launch filter + sell rule:** "launch only when X, then sell with rule Y", scored on the win rate of the launches it allows. This is the path to the goal
  (sell timing alone tops out at a 45.8% win rate even with hindsight).
- **Early rules:** decide at the first poll (e.g. sell unless market ≥ x by 15 s), momentum (Δ market per poll) and stall (no new buying for n polls).
- **Other coin types:** strategies for Mayhem / other-quote / holder-reward coins need their own curve math first.

## Harness
- **Session-start data status hook** (step 4 of the harness plan): show the newest runs and whether a collector is running at the start of every session.
  `/new-run` already fetches fresh data, so this only matters for sessions that don't start with it.
- **Collector smoke check** (`npm run smoke`): a 2-minute live run that asserts per coin type (e.g. most coins have a dev buy recorded). Would have caught the
  deployer ≠ creator bug without a manual test.
- **Tests for the scripts** (`push-data`, `refresh`): both had bugs that were caught only by manual tests.
- **Guard false positive:** the word `.env` anywhere in a command is blocked, also in message text. Kept strict on purpose; relax only if it gets in the way.
