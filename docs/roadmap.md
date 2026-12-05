# Roadmap

Everything planned or proposed but not built yet, and the decisions waiting for the owner. When an item is done, delete it here and record
the result in `FINDINGS.md` (results) or `CLAUDE.md` (how things work). Dates are when the item was raised.

## Game plan (2026-12-02: the current research agenda)
A launch is a game between the dev and the wallets that buy in its first seconds: bots (≈ 90% of 2–5 SOL coins; they buy, hold ~11 s and lose ~3% on
the median), serial operators (their own series, e.g. exact 3.46/3.49 SOL), and snipers in the create slot. The dev's edge is the bots' money. Questions, in order:
1. **The exit race** (who sells first): when do the bots sell relative to the dev's first sell, and does the dev win more when it sells *before* the
   bots' sell wave? → the dev's best response (sell schedule in seconds). Data: bot pairs (`firstSellAt`, `lastSellAt`) + ledger. Facts.
2. **Is the round-amount edge stable?** Bots buy round dev buys more and bigger. If that loses them money they should learn to stop (the edge decays);
   if it pays them, it is an equilibrium and lasts. Measure bots' P&L on round vs other coins, and the round effect per day (drift). Facts.
3. **Crowding:** if more devs pick 3.00 SOL, bots' money spreads over more coins (a congestion game). Measure bots' SOL per round coin against the
   number of round launches in the same hour. Facts. **First look 2026-12-02: no effect on wins (FINDINGS → The game); recheck with more days.**
4. **When bots are richest:** bot SOL per coin by hour and weekday → when to launch. Facts (needs more days of runs; first look 2026-12-02: no clear pattern;
   19:45 IST: 12–14 IST weaker on both days covered; 20:00 IST: explained by the launch-tool mix, Axiom round launches 88–100% in every block).
5. **Simulate the best response** on the fast-lane runs (2 s samples from 2026-12-02): "round 3.00/5.00 SOL, sell in parts into the bot wave".
   Simulation, labelled; compare with the facts above. **First run 2026-12-02 19:05 IST:** 2 s reaction lifts `mkt-all-at +2pt` from 87% to 95% on the same
   162 coins (paired, resampled to 15 s); round alone too few (34). Seconds plans (19:25 IST): fixed-time slices 86–88%, caps 90–93%, uncapped +2pt 95%:
   trigger on others' buying, not the clock. Next: repeat on every fast-lane run (1 s / 5 s lanes from the 19:15 IST run on).
   **Facts, 22:12 IST (`npm run plan` trigger grid):** chosen on the earlier half, +3 pts within 5 s holds on the later half (95.4%); +1…+3 flat, ≥ +4 worse;
   no buyers by 5 s → they didn't come by 10 s either (0 of 10): sell at 5 s. Recheck the grid as each new run's early data arrives.
   **2026-12-03 09:10 IST:** leave-one-IST-day-out in `npm run plan`: the spec's trigger picked on 2 of 3 days, never beaten on a held-out day.
5b. **Our own reaction time, measured (shadow mode, 2026-12-03 09:36 IST):** devnet was considered and set aside (owner): no bots or Axiom traders trade there, so
   it can't show whether the buying comes, and its curves start at 0.3 virtual SOL (a 5 SOL buy takes most of the curve); it could only test sending,
   which needs signing (token-launch's job, not this repo's). Instead `npm run shadow` watches live spec launches read-only and times our trigger.
   First 8-minute smoke test: trigger update arrived ~260 ms after its slot (public RPC), fired at slot +1…+2. Next: sessions during collect runs → joined
   with the facts (`npm run shadow-report`), then replace the "1–2 s reaction" assumption with the measured lag + an assumed send time.
   **First session 2026-12-03 09:40–11:50 IST (44 spec launches, public RPC, processed):** trigger fired on 39 at slot +1 (median), its update seen
   206 ms after the slot (p90 346 ms); the live curve held ≥ +2 pts 2 s after the trigger on 39 of 39. Detection ≈ 0.5 s after the create; the rest is
   send-to-land (unmeasured). Next: the facts join (early-buyers on the session file), a session on the owner's keyed endpoints (Helius websocket lag),
   and sessions until ~100 coins.
5c. **Risk, measured (2026-12-03 14:17 IST, `npm run plan` → "Risk", `src/risk.ts`):** our launch replayed exactly on every spec coin (checked on 1,430 real
   dev sells), the launch overhead measured (≈ 1.2% of SOL traded), execution facts and a bankroll. Loss per launch capped at ~5%; mean +30%. Next: watch
   the edge (per-day rows, daily shadow sessions); the send-to-land time needs a real send (token-launch); a lead to test out of sample: triggers that fire
   in a later slot than the create's (84%, 19 coins) are weaker than create-slot fires (98.8%).
   **2026-12-03 22:12 IST:** the risk table has per-IST-day rows and "later half, wallets not seen in the earlier half" (81.6%, 87; today 90.1%):
   the drift check of the estimate itself. Watch whether 12-03's lower day repeats on 12-04 with the 0834 run's early facts.
   **2026-12-04 09:10 IST:** hour bands + "latest day vs the same hours on earlier days" in `npm run plan`: 12-03's dip is not the hours (98.4% vs 91.8%
   in the same bands). Next: the Friday 19:30 IST run decides whether the lower level persists.
5d. **Drift per IST day in the simulation (2026-12-05 09:25 IST):** `npm run backtest` → "By IST day of create" (top plan and the spec's +3 pt sell,
   wallet's first coin vs wallets with earlier coins) covers every collected coin, ~5× the early-buyer facts. First reading: 5 Dec night 70.3% (229) vs
   92–97% on the three days before. Next: does a second day repeat it (the Sat 23:00 IST collect), and on the run's early facts, are the misses
   repeat dead launchers (retired by the series rule) or first coins (what our launch would be)?
   **2026-12-05 22:40 IST:** backtest "Market gate" (the hour's earlier coins' +3 pts within 20 s, on every collected coin): on 5 Dec it splits the day
   (2–5 SOL open 78.9% vs closed 54.9%; spec coins 90.5% vs 45.5%), on other days it almost never closes. A lean; next: a gate column in `npm run shadow`
   (live, per spec launch) and a second dip day to validate.
6. **Learning method:** keep every choice out of sample (time splits, new deployers), report selection bias. **Built 2026-12-02:** `npm run launch-model`
   (L2 logistic regression; AUC 0.855 out of sample, top decile overconfident by ~10 pts). Next: early-buyer features can't be used at launch, but
   a second-stage model "P(win | launch choices + first 3 s of buying)" would decide hold-or-sell at 3 s; calibrate the top (isotonic) as data grows.

## Engineering decisions (Claude decides under the owner's autonomy instruction; the owner's list: `docs/owner-needs.md`)
- **Helius `getTransactionsForAddress`** (2026-12-02): Helius-only JSON-RPC method returning up to 1,000 *full* transactions of an address, oldest first,
  filtered by block time and status, for **10 credits per 100 transactions** (vs 1 credit per `getTransaction` + signature pages today). For early-buyers
  (up to 600 window txs per busy coin) and the ledger that is roughly a 10× saving on Helius. The pool already routes a method only to endpoints that serve
  it (others answer "method not found" and are dropped for it). **Built 2026-12-02 for early-buyers** (window + linked buyers' outcomes; `--no-gtfa`
  forces the old path); verified live (identical trades on 4 coins; 29 requests per coin instead of 305). Next: the ledger (dev token accounts) and the bots' pairs, where a
  history has ≥ ~10 txs (below that the 10-credit minimum costs more than 1 + n single calls).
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
- **24/7 local collecting (ON HOLD, owner 2026-12-02 23:28 IST; their decisions: `docs/owner-needs.md` item 4).**
  - **GitHub's share:** it collects 35 h a week (7 runs of 3 h discovering + 2 h following, IST starts Mon 08:00, Tue 09:00, Wed 12:30, Thu 16:00,
    Fri 19:30, Sat 23:00, Mon 02:30). The gaps are 20–22.5 h, plus 0.5 h on Monday morning.
  - **The live check:** GitHub sometimes skips crons (Tue and Wed 2026-12-02) and starts late (52 min), so the scheduler checks `gh` live.
  - **Design:**
    - a systemd user timer every 5 min starts `npm run local collect` runs of 3 h + 2 h, back to back;
    - handover with GitHub, overlapping a few minutes rather than leaving a gap;
    - focus mode, with each coin's sampling speed recorded and focus runs scored separately;
    - no start on battery or with < 2 GB of disk free;
    - pause, rather than fall back to the public RPC, when the credit budget is used up;
    - crashed runs pushed as partial;
    - `systemd-inhibit` also covering lid close;
    - the ledger of local runs on plain SOL only (`--types`), since the ledger, not the collector, is the bigger credit cost at 4–5× the coins.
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
