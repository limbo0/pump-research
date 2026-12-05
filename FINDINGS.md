# Findings: learning from Pump.fun deployers

Goal (owner, 2026-11-29): record live Pump.fun deployments, learn from other deployers, and build strategies with an **almost 100% win rate**
(win = more SOL back than the dev buy cost). So far the strategies are sell plans after a **1 SOL dev buy at launch**, finishing before migration.

## How close we are to the goal
All numbers here are **simulation** (`backtest`), except where marked. "Incl. creator fees" adds the *estimated* creator fees from others' volume (lower bound).

| 1 SOL dev buy on every plain SOL coin | 2026-12-02: 7,866 coins, 6 runs | 2026-11-30: 4,548 coins, 4 runs | 2026-11-29: 806 coins, 1 run (superseded) |
|---|---|---|---|
| Sell immediately (incl. creator fees) | – | 29.1% | 30.9% |
| Best sell strategy (`all-at 10%`), without creator fees | 31.4% (31–32%) | 31.0% (36.0% incl. fees) | 38.2% incl. fees |
| Same, out of sample (picked on the earlier half of coins, scored on the later half) | 31.3% (30–33%) | 28.4% (27–30%) | – |
| **Ceiling for any sell strategy:** perfect-hindsight single sell (incl. creator fees; not achievable) | (not recomputed) | **46.3%** | 45.8% |
| Others' net buying ever beat our bag (a win was possible at all) | 34.2% | 34.2% | 39.2% |

**Sell timing alone can't reach the goal** (confirmed on 5.6× the data). The launch side decides it. The strongest lead so far is *what size of dev buy* to make
(next section), now checked against **on-chain facts** ("Real devs: wins and losses"). 2026-12-02 05:00 UTC: 6 runs, **6 ledgers (21,880 launches**,
`reports/deployers/20261202-0458.md`); 2026-12-02 04:43 (5 ledgers, 17,003) in brackets, superseded:

| plain SOL, real dev buy 2–5 SOL (closed launches) | simulation (ladder 15%/20%/25%) | simulation (bag-relative `mkt-all-at +2pt`, new) | real devs (facts) |
|---|---|---|---|
| all launches | 77.8% (76–80%), 1,243 coins | **87.2% (86–89%)**, 1,243 coins | **81.0% (79–83%)**, 941 closed [82.1%] |
| out of sample (rank on earlier coins, score on later) | 76.2% (73–79%) | 87.8% (85–90%), #1 | – |
| same, sell filled one poll (~15 s) later | – | 71.8% | – |
| without co-buyers in the create tx (no bundle in that tx) | – | – | **77.8% (75–80%)**, 796 [78.3%] |
| same, deployer launched nothing in the previous 60 min (known at launch) | – | – | 70.4% (65–75%), 206 [72.8%] |
| others bought < 10 points of the curve by ~11 s (no co-buyers) | [35%] | – | 52.7% (48–57%), 319 [54.7%] |
| others bought 10–30 / ≥ 30 points by ~11 s (no co-buyers) | – | – | 96.0% / 92.2% [95.5% / 90.8%] |

So a 2–5 SOL dev buy wins about **2 in 3 to 3 in 4** for devs like us: real, but not near 100%, and the remainder depends on fast buyers we can't yet identify.

## Round dev buys, like for like (simulation, 2026-12-02 07:15) `backtest`
`npm run backtest -- --dev-buy real --min-dev-sol 2 --max-dev-sol 5 --amount round|other [--fill-delay 1]` on the 6 full runs (the launch-rules finding, in the
simulation). Reports: `reports/backtest/20261202-0711-real-round-delay0.md`, `-delay1.md`, `-real-other-delay0.md`, `-delay1.md`.

| 2–5 SOL like for like (P(profit), simulation) | round (x.00 SOL), 424 coins | other amounts, 819 coins |
|---|---|---|
| best plan, filled at the poll that decided it | `mkt-all-at +2pt` **89.4%** (87–92%) | `mkt-all-at +2pt` 86.1% (84–88%) |
| best plan, every sell filled one poll (~15 s) later | `sell-immediately` **87.5%** (85–90%) | `sell-immediately` 82.3% (80–84%) |
| that plan out of sample (ranked on the earlier half, scored on the later) | 92.0% (88–95%) | 80.7% (77–84%) |
| real devs, same split (facts, `reports/launch-rules/20261202-0708.md`) | 86.5% | 72.8% |

The simulation agrees in direction (round better by ~3–5 points); the facts show a larger gap (14 points), likely because the real devs of odd amounts sold
worse than our plan. Same biases as before: 15 s polls in these runs (the fast lane starts with the 2026-12-02 07:00 run), no reaction to our sells.

## Bag-relative sell levels (simulation, 2026-12-02) `backtest`
New families (`src/strategies/basic.ts`): **`mkt-single` / `mkt-ladder`** sell (parts of) the bag when *others'* net buying (`peakMarket`, our bag and the
original dev's excluded) reaches +x curve points; **`value-ladder`** sells when the whole bag would fetch k× its cost. Unlike the absolute ladders they don't
depend on the bag size (a > 5 SOL bag starts above 20% progress, where "all-at 15%" fires at the first tick). 43 new plans, 324 in all; old plans' numbers unchanged.
Reports: `reports/backtest/20261202-0500.md` (1 SOL), `-0501-real.md` (2–5 SOL like for like), `-0501-real-2.md` (> 5 SOL like for like). 6 runs, same coins as `-0413`.

| scenario (P(profit), simulation) | previous best | new best | out of sample (rank on earlier half, score on later) |
|---|---|---|---|
| 1 SOL on every plain coin (7,866) | all-at 10%: 31.4% | **mkt-all-at +2pt: 39.5% (39–40%)** | 39.9% → 39.2%, #1 |
| copy a 2–5 SOL dev buy (1,243) | ladder 15%/20%/25%: 77.8% | **mkt-all-at +2pt: 87.2% (86–89%)** | 86.6% → 87.8% (85–90%), #1 |
| copy a > 5 SOL dev buy (715) | deadline 1 min: ~45% (4 runs) | **mkt-all-at +2pt: 73.4% (71–76%)** | 65.8% → 81.0% (77–84%), #1 |

- **What it does:** sell everything at the first poll where other wallets hold ≥ 2 curve points net (median trigger ~10 s after create, 2–5 SOL). Lower
  levels do as well (+0.5 / +1 pt: 86.2% / 86.8%), higher ones worse (+5 pt: 78.3%): waiting for more buying loses coins whose buyers leave.
  Ladders that keep a part for higher levels trade P(profit) for mean (all near 1.61 SOL back per SOL); the mean leaders stay the absolute 50–70% ladders.
- **Why it is not yet achievable (honest caveats):** (1) the margin is thin: 12% of its 2–5 SOL wins make < 5% profit, 19% < 10%. (2) It relies on selling at
  the price seen at the poll: **filled one poll (~15 s) later, 87.2% → 71.8%** (2–5 SOL), 78.7% → 67.3% (> 5 SOL, coins with samples). A real sell takes ~1–2 s,
  so the truth is in between, and the fast lane (2 s polling, roadmap) is what can measure it. (3) Other traders don't react to our sell in the model.
  (4) The early buyers may be the deployer's bundle wallets (early-buyers run pending): selling into them is not available to us.
- **Timing, not the condition, does most of the work** (`--fill-delay 1`, `reports/backtest/20261202-0508-real-delay1.md`, 2–5 SOL): with every sell one poll late,
  the best plan is "sell everything at the first poll" (median **9 s** after create; `sell-immediately` delayed by one poll): **84.1% (82–86%)**, out of sample
  84.4%. Sold at the second poll (~24 s): 72.0%. So the simulated edge is "be out within ~10 s", which is what the top real deployers do (first sell 3 s).
  The +2pt condition adds ~3 points on top when the price seen can be hit.
- **Facts agree in direction:** real 2–5 SOL devs who sold fast won 81% (77.8% without co-buyers). The simulated 87% is above what real devs got, which is
  the expected size of the model's optimism, not a proven edge.

## Like for like: copy the real dev's buy size (simulation, 2026-11-30) `backtest`
Our dev buys exactly what each coin's real dev bought in the create tx (same tokens, same SOL + fees), so the bag we replace is identical and other traders'
recorded trading stays consistent with the bag they saw (`npm run backtest -- <runs> --dev-buy real [--min-dev-sol 2 --max-dev-sol 5]`).
Report: `reports/backtest/20261130-1948-real.md` (2–5 SOL, 690 coins).

| real dev buy (plain SOL, 4 runs) | coins | best plan by P(profit) | P(profit) | out of sample (train → test, both directions) |
|---|---|---|---|---|
| 0.5–2 SOL | 962 | all-at 10% | 44.9% | 54% → 39%, 39% → 54% (day-dependent) |
| **2–5 SOL** | 660 | **ladder 15%/20%/25%** | **79.4%** | **78% → 80% (77–84%), 80% → 78% (74–82%)**, #1 of 281 both ways |
| > 5 SOL | 366 | deadline 1 min | 45.1% | 38% → 55%, 56% → 33% (unstable) |

- **By run** (ladder 15%/20%/25%, 2–5 SOL): 81% / 75% / 85% / 77%. Stable across days and hours so far. Mean 1.59 SOL back per SOL; a losing coin loses about the fees (median −2 to −3% of the buy).
- **It depends on the exact size:** win rate 44% at 1.5–2 SOL, 54% at 2–2.5, 79% at 2.5–3, **92% at 3–3.5** (205 coins), 71% at 3.5–4, 77–90% at 4–5, then falls
  (the ladder's levels are absolute progress, so a bag above 15% sells at once). Single sells robust to others reacting (all-at 15–20%) do as well.
- **Answered in part by the ledger (2026-12-01):** the 3–3.5 SOL peak is bundles (76% have co-buyers in the create tx; without them 65%), and the real devs'
  outcomes match the simulation overall (81% vs 79%). See "Real devs: wins and losses". The rest of this bullet is the question as asked on 2026-11-30.
- **The open question: who are the early buyers?** In 2–5 SOL coins, other wallets had bought a median **20.6% of the curve by the first poll (~11 s)**,
  ≥ 30 points in 39% of coins (0.5–2 SOL: 2.0%; > 5 SOL: 2.5%). The exact amounts repeat across many fresh deployers (3.457 SOL × 86 coins, 3.486 × 68, 2.963 × 55,
  most of them the Pump UI's "N SOL incl. fees"). That fast buying is either **the deployer's own extra wallets (a bundle)**, which we would not have,
  or **bots that buy after a dev buy of this size**, which would also buy ours. Our 15 s samples can't tell them apart. Until trade-level facts do
  (roadmap: early buyers), this ~80% is **not** an achievable win rate: if the early buyers are bundles, the simulation sells our bag into the deployer's own wallets.
- Model caveats as always: other traders don't react to our sells (single-sell plans do as well here, so this matters less), 15 s polling.

## Learning from deployers: launch features
### Known at launch vs hindsight (2026-11-30, 4,548 plain SOL coins) `backtest`
**Correction:** four features in the table below (ticker reuse ±60 min, trend role, deployer's coins in the data, deployer rank) count coins created *after* the
launch, e.g. copycats of a coin that pumped. They describe what happened but **a launch rule can't use them**: "first with a ticker that others reuse" is partly
an *effect* of pumping. New launch-time versions look only at the 60 min before (`tickerBefore`, `deployerBefore`; a run's first hour is "history unknown").
With them the edges shrink but stay (all-at 10%, P(profit) incl. creator-fee estimate):

| known at launch | coins | others ≥ bag | P(profit) |
|---|---|---|---|
| Deployer launched nothing in the previous 60 min | 1,797 | 38.5% | 40.3% |
| Deployer launched 1–3 coins in the previous 60 min | 603 | 30.2% | 30.5% |
| Deployer launched 4+ coins in the previous 60 min | 602 | 19.3% | 19.8% |
| Ticker used by 1–4 coins in the previous 60 min | 641 | 42.0% | 42.9% |
| New ticker | 1,499 | 34.2% | 34.6% |
| Ticker used by 5+ coins in the previous 60 min (crowded) | 862 | 24.0% | 27.0% |

Dev buy size (1 SOL bag on every coin) stays the strongest: no buy 18.6%, < 0.5 SOL 12.9%, 0.5–2 SOL 44.1%, 2–5 SOL 78.9%, > 5 SOL 86.9% (the last two mostly from the
creator-fee estimate and big early buying: see "Like for like" above).

### First look (2026-11-29, 806 coins, `src/features.ts`) `data`
Rule-based features, no API. "Others ≥ bag" = other traders' net buying ever exceeded our 1 SOL bag (4.3 points of progress),
the share of launches where any sell plan could win at all. Baseline: **39.2%**.

| What the deployer did | coins | others ≥ bag | peak ≥ 50% | completed |
|---|---|---|---|---|
| Dev buy > 5 SOL | 43 | **86.0%** | 65.1% | 20.9% |
| Dev buy 2–5 SOL | 190 | 82.1% | 39.5% | 8.4% |
| Dev buy 0.5–2 SOL (≈ our 1 SOL) | 118 | 55.1% | 16.1% | 0.8% |
| Dev buy < 0.5 SOL | 331 | 11.8% | 3.0% | 0.3% |
| No dev buy | 124 | 15.3% | 4.0% | 2.4% |
| First coin with a ticker that 1+ others reuse within ±60 min (starts a trend) | 80 | 63.7% | 33.8% | 6.3% |
| Follower of such a ticker | 254 | 45.7% | 24.0% | 7.9% |
| Unique ticker | 472 | 31.6% | 10.4% | 1.1% |
| Ticker shared with 1–4 others (a small trend) | 205 | 62.4% | 31.2% | 10.2% |
| Ticker shared with 5+ others (a crowded trend) | 129 | 30.2% | 18.6% | 3.1% |
| Ticker derived from the name | 571 | 47.6% | 20.8% | 4.6% |
| Ticker unrelated to the name | 235 | 18.7% | 7.7% | 1.7% |
| Deployer's only coin in the data | 361 | 44.3% | 24.1% | 6.6% |
| Deployer launched 5+ coins in the 3 hours | 169 | 43.2% | 10.1% | **0.6%** |

- **Dev buy size is the strongest signal, but it's partly circular.** Big buys move the price up, and big deployers often buy through extra wallets in the same block (bundles).
  Our "others" includes any such wallets, so part of the 82–86% may be the deployer itself. Separating them needs trade-level data (planned change 2).
- **A small trend helps, a crowded one doesn't.** A ticker that 1–4 other coins also use within an hour does twice as well as a unique one.
  With 5+ copies the edge is gone. Starting a trend beats following it on reach (64% vs 46%), but not on completion.
- **Signs of low effort hurt:** a ticker unrelated to the name, spam or test names, and serial deployers (1 completion in 169 coins from deployers with 5+ launches).
- **Themes from keywords say little yet.** "Celebrity" (31 coins, 0%) is almost all one wave: 17 deployers launched "HELLO ELON JUST GAVE THEM TRENDI [CEO]".
- **Caveats:** one 3-hour morning run, the groups overlap (serial deployers also use unrelated tickers), and these are correlations from other people's coins.
  Even the best groups reach 64–86% "win possible", not ~100%, and that's before choosing when to sell.

Tags: `calc` (computed from chain params), `chain` (account data), `data` (our recorded runs), `backtest`.
Pump can change `Global` and the fee config at any time; each number is a snapshot from its date.

## Curve facts (mainnet, 2026-11-28/29)
- **Fees:** one fee tier, 95 bps protocol + 30 bps creator on every curve trade at any market cap. `chain`
- **The bag:** 1 SOL buys 34,199,203 tokens = 3.42% of supply = **4.31% curve progress**. `calc`
- **Value of selling the whole bag at progress p:** the dev's figure includes the 30 bps creator fee on the dev's own sell, which goes to the dev's creator vault. `calc`

| p | Market cap (SOL) | Seller gets | Dev gets |
|---|---|---|---|
| 4.3% (launch) | 29.8 | 0.975 | 0.978 |
| 10% | 32.6 | 1.064 | 1.068 |
| 20% | 38.5 | 1.253 | 1.257 |
| 30% | 46.2 | 1.498 | 1.502 |
| 50% | 70.3 | 2.261 | 2.268 |
| 70% | 120.0 | 3.803 | 3.815 |
| 90% | 249.5 | 7.693 | 7.716 |
| 99.9% | 408.6 | 12.299 | 12.337 |

- **Splitting a sale at one moment gains nothing.** On a constant-product curve, one sell and back-to-back parts return the same. Parts only help if other buyers refill the curve between them. `calc`
- **Each sell moves the curve down by `tokens ÷ 793.1M`.** The whole bag is 4.3 points. `calc`
- **The dev's downside is capped at the fees.** The dev buys first, at the lowest price on the curve, and other traders can't end up holding fewer than zero tokens. So the bag can always be sold for ≥ ~0.975 SOL, however other traders behave and in whatever order the dev sells. The strategy question is purely how much upside to capture. `calc`
- **SDK quirk:** `getSellSolAmountFromTokenAmount` skips the creator fee when the curve's `creator` is the default key, which is the case for a synthetic `newBondingCurve`. Real coins always pay it. `npm run curve` sets a creator before comparing. `calc`

## Real dev behaviour (from 15 s balance samples: a balance drop may be a sell or a transfer; exact outcomes: the section below)
- **First full run** (`runs/20261129-0540`: discovery 05:40–08:40 UTC, each coin followed 120 min, Helius, 0 ws gaps/reconnects): `data`
  - **Coin mix:** 3,016 creates. 1,560 Mayhem (52%), 332 other quote, 318 holder-reward, leaving **806 plain SOL coins** (~4.5 per minute).
  - **Most coins go nowhere:** with the original dev's bag removed, only 38% of coins ever get other traders' net buying past 5% progress, 13% past 50%, and 3.7% complete (30 of 806).
    Median time to complete 5.4 min (range 6 s–30 min). Peaks come early: median peak at **12 s** after create, 90th percentile 5.9 min.
  - **Devs sell fast:** of 682 creators who bought, 40% had sold within 30 s, 72% within 5 min, 89% within the 2-hour window.
  - **Coins whose dev never sold completed far more often:** 20.3% (15 of 74) vs 2.0% (12 of 608) when the dev sold. This is correlation: devs also sell because a coin is dying.
  - **Creator fees** from other traders' volume: ≥ 0.057 SOL per coin on average (lower bound, 30 bps on net curve moves between polls).

## Real devs: wins and losses (on-chain facts) `ledger`
What each coin's own dev wallets actually won and lost, from their finalized transactions (method: CLAUDE.md → Real-dev ledger; report: `npm run deployers`).
Facts only: a launch is a **win/loss** only once the dev holds none of the coin; still holding is **open** (never valued), transfers are **moved**.
Results exclude creator fees (vault, claimed separately). A **successful deployer** is net positive over ≥ 3 closed launches.

### Six ledgers (2026-12-02 05:00 UTC, `reports/deployers/20261202-0458.md`): 21,880 launches (+ run `20261201-2153`)
The new run's ledger is ~3 h after its last coins, so many of its launches are still **open** (plain SOL: 951 open of 6,953, vs 626 of 5,341 before).
Data quality: formula check 0 above 0 where closes are recorded (8,260 txs); 53 unresolved. Nothing changed direction:

| | 5 ledgers (04:43, superseded) | 6 ledgers |
|---|---|---|
| plain SOL closed win rate | 37.4% (4,029) | 36.3% (5,068) |
| plain SOL 2–5 SOL, all / without co-buyers | 82.1% / 78.3% | **81.0% (79–83%) / 77.8% (75–80%)** (941 / 796) |
| 2–5 SOL no co-buyers: others < 10 pts / 10–30 / ≥ 30 by ~11 s | 54.7% / 95.5% / 90.8% | 52.7% / 96.0% / 92.2% (319 / 297 / 180) |
| first coins 2–5 SOL with / without fast buying | 88.4% / 50.0% | 90.3% / 45.9% (154 / 133) |
| successful deployers (≥ 3 closed) | 272 of 719 | 340 of 911 (37.3%) |
| top 10% by net SOL: win rate, first sell, one-sell exits | 82.4%, 3 s, 31% | 80.5%, 3 s, 33% |

### Launch rules scored out of sample (2026-12-02 07:08 UTC, `reports/launch-rules/20261202-0708.md`, 6 ledgers) `ledger`
`npm run launch-rules`: rules of one or two choices made **before** launching (dev buy size bands, a round amount, launching again within an hour, a ticker
used in the last hour, hour, name features), chosen on the earlier half of closed plain SOL launches without co-buyers in the create tx (2,448, up to
2026-11-30 12:52 UTC) and scored on the later half (2,448). Outcomes are the real devs' own (their selling, not ours). 1,905 distinct rules tried.

| | earlier half (chosen on it) | later half (honest) | later, deployers not seen in the earlier half |
|---|---|---|---|
| top 10 rules, mean win rate | 91.0% | **80.3%** | – |
| dev buy > 2 SOL + round amount (x.00) | 87.8% (147) | **86.8% (82–90%)** (205) | 83.3% (108) |
| dev buy 4–5 SOL | 88.2% (102) | 78.4% (125) | 70.1% (77) |
| dev buy 2.5–5 SOL + theme "animal" (#1 on the earlier half) | 96.3% (54) | 83.6% (55) | 87.5% (24) |

- **Selection bias is ~11 points:** the best rules of the earlier half lose 11 points on the later half on average. Any in-sample "90%+" launch rule is noise until it holds out of sample.
- **The round amount held:** 2–5 SOL dev buys of exactly 3.00/4.00/5.00 SOL won **86.5%** (289 launches, 122 deployers, top deployer 14 launches) vs
  72.8% for other amounts (507); on each deployer's first such launch 79.5% vs 66.9%. 3.00 SOL alone: 135 of 154. *(facts; correlation)*
- **Why, as far as the facts go:** round 2–5 SOL launches drew others' fast buying (≥ 10 pts by ~11 s) **72%** of the time vs 53% for other amounts, and with
  it won 98.1% vs 91.8%; without it both ~52–56%. So the round amount mostly raises the chance of the fast buyers coming. A guess, not a fact yet: snipers
  filter on round dev buys, or round amounts mark UI launches that bots follow. The early-buyers data (bots registry) can test it.
- Bundled launches (172) are left out: their co-buyers signed the create, so the dev wallet's result leaves out the operator's other wallets.
- **A second condition on top of round 2–5 SOL** (`--within round-2-5`, `reports/launch-rules/20261202-0845.md`, 289 launches, base 86.5%): nothing clearly better out of sample. Best
  later-half candidates: ticker derived from the name 88.3% (120), dev buy 2.5–4 SOL (i.e. 3.00 or 4.00) with a metadata URI 91.2% (91; new deployers 92.6%
  of 54). Within noise of the base; recheck as ledgers grow. The top 10 picked on the earlier half averaged 92.9% there and 89.3% later.

### Launch model: P(win | launch choices) (2026-12-02 10:28 UTC, `reports/launch-model/20261202-1028.md`) `ledger` *estimate*
Logistic regression (L2) on 4,896 closed plain SOL launches without co-buyers; fitted on the earlier 70% (to 2026-12-01 05:30 UTC), scored on the later 1,469:

| predictor, later launches | log-loss | Brier | AUC |
|---|---|---|---|
| base rate (33.8%) | 0.652 | 0.230 | 0.500 |
| round dev buy > 2 SOL or not (the rule) | 0.603 | 0.207 | 0.594 |
| **the model** | **0.458** | **0.147** | **0.855** |

- Calibration on the later launches: predicted 60–80% → 73.8% won; 80–90% → 77.7%; **90–100% → 82.4%** (91). The top is overconfident by ~10 points,
  so read its P(win) for the best plans as ~80–88%, not 92%.
- Strongest effects (log-odds vs the baseline): dev buy < 0.5 SOL −1.89; 4–5 SOL +1.67; 2.5–3 +1.47; spam/test name −1.25; **round amount > 2 SOL +1.05**;
  round ≤ 2 SOL −0.70; deployer launched nothing in the previous hour +0.64; ticker taken from the name +0.58. Hour blocks +0.5–1.1 against 00–04 UTC:
  partly which day each run covered (runs sit at different hours on different days), so not a timing rule yet.
- Model estimate for a typical launch (new deployer, new ticker from the name, metadata URI): 3.00 SOL 91.9% (real, similar: 88.2% of 153), 5.00 SOL
  92.2% (83.0% of 106), 4.00 SOL 90.1% (96.3% of 27), 2.96 SOL 83.1% (74.8% of 163), 1.00 SOL 38.0% (18.5% of 211).

### A newcomer's first coin: fast buying follows the dev buy size (2026-12-02, real-dev report "first coin in our data")
Each deployer's first coin in our data only (plain SOL, no co-buyers in the create tx), so no repeat operator or its copy-traders weighs in. Facts; small groups.

| real dev buy | first coins | others bought ≥ 10 pts by ~11 s | real win rate (closed) |
|---|---|---|---|
| 0.5–2 SOL | 855 | 35% | 44.9% (787) |
| 2–2.5 SOL | 55 | 33% | 57.4% (47) |
| 2.5–3 SOL | 65 | 58% | 81.0% (58) |
| 3–3.5 SOL | 35 | 77% | 69.2% (26) |
| 4–4.5 / 4.5–5 SOL | 12 / 47 | 75% / 53% | 81.8% / 76.2% |
| 2–5 SOL with / without fast buying | 134 / 109 | – | **88.4% / 50.0%** |
| 2–5 SOL, round amount (x.00) / not | 53 / 190 | 64% / 53% | 76.5% / 68.3% |

- Fast buying is far more likely from ~2.5–3 SOL up, for deployers we've never seen before: a size **trigger**, not reputation. Exactly 3.00 SOL comes from 75
  deployers (none above 7% of those coins), so it isn't one operator either.
- Who buys (bots that would buy ours, or hidden bundles) is the early-buyers question; the next step after it: a bot registry with their entries, exits and P&L.

### What successful deployers do (2026-12-02, `reports/deployers/20261202-0443.md`, 5 ledgers)
Deployers with ≥ 3 closed launches (all coin types), compared as groups (facts; correlations, not causes). The distilled version lives in `docs/playbook.md`.

| | successful (net > 0) | not successful (net ≤ 0) | top 10% by net SOL |
|---|---|---|---|
| deployers / closed launches | 272 / 2,989 | 447 / 6,574 | 72 / 1,030 |
| win rate | 68.5% | 31.9% | 82.4% |
| median dev buy / share 2–5 SOL | 1.00 SOL / 36% | 0.15 SOL / 3% | 3.24 SOL / 70% |
| median first sell | 8 s | 23 s | 3 s |
| sold everything in one sell | 54% | 81% | 31% |
| bundle in the create tx | 1.2% | 0% | 3.1% |
| median result per SOL spent | +0.20 | −0.16 | +0.26 |

- Profitable deployers **buy big, sell within seconds and sell in parts**; bundling in the create tx is rare among them. This matches the best simulated plan
  (a 3-step ladder after a copied 2–5 SOL buy).
- **Instant migration** (one deployer, 3 launches: a lead, not a finding): `FcSC…4G58` bought the whole curve (793.1M tokens, ~85 SOL) in the create tx, so each coin
  migrated to the PumpSwap AMM at once, then sold there in 25–71 pieces: +615, +1,380, +1,434 SOL. Exact balances of clean txs; outside our
  sell-before-migration scenario, and it needs ~85 SOL per launch.

### First full ledgers (2026-12-01, `reports/deployers/20261130-2210.md`): 13,018 launches of the 4 full runs
Ledger workflow run of 2026-11-30 17:05–22:01 UTC (Helius, 146,111 RPC calls, ~11 per coin): 9,411 closed launches (3,838 wins, 5,573 losses), 766 open, 209 moved,
611 no trade, 33 unresolved, 1,988 skipped (other quote). Win rate of closed launches: plain SOL **36.7%**, Mayhem 40.4%, holder reward 52.9%.
Winners bought more (median 0.76 vs 0.15 SOL) and sold sooner (first sell 9 s vs 36 s; flat by 13 s vs 43 s).

**Plain SOL by the real dev's buy** (closed launches; 90% Wilson interval; "co-buyers" = other wallets that bought inside the create tx, i.e. signed it with
the deployer: a bundle by definition):

| real dev buy | closed | win rate | with co-buyers | no co-buyers: win rate | median result per SOL spent (no co-buyers) |
|---|---|---|---|---|---|
| < 0.5 SOL | 1,379 | 7.5% | 1% | 7.1% | −0.111 |
| 0.5–2 SOL | 837 | 42.4% | 0% | 42.3% (39–45%) | −0.021 |
| 2–2.5 SOL | 54 | 55.6% | 0% | 55.6% (44–66%) | +0.090 |
| 2.5–3 SOL | 188 | 79.3% | 0% | 79.3% (74–84%) | +0.245 |
| **3–3.5 SOL** | 163 | **90.2%** | **76%** | **65.0% (52–76%)**, 40 closed | +0.229 |
| 3.5–4 SOL | 37 | 73.0% | 0% | 73.0% (60–83%) | +0.120 |
| 4–5 SOL | 122 | 85.2% | 0% | 85.2% (79–90%) | +0.283 |
| > 5 SOL | 263 | 79.1% | 0% | 79.1% (75–83%) | +0.046 |
| **2–5 SOL** | 564 | **81.0% (78–84%)** | 22% | **76.2% (73–79%)** | +0.238 |

- **Real 2–5 SOL devs did win ~80%, as the simulation said** (81.0% real vs 79.4% simulated; on the same 564 coins the ladder simulation and the real dev agree on 82%).
  By run (no co-buyers): 79% on the 11-29 runs, 72% on the 11-30 runs. If every open, moved or unresolved 2–5 SOL launch ended a loss, the real rate would be 74.7% (69.4% without co-buyers).
- **The 3–3.5 SOL peak (simulated 92%, real 90%) is bundles:** 76% of those launches had other wallets buying in the create tx itself (the Pump UI's fixed "N SOL" amounts,
  repeated across many fresh deployers). Without co-buyers, 3–3.5 SOL wins 65%. A dev wallet's win in a bundle leaves out its co-buyers' SOL (deployer-funded),
  so it isn't a win we could copy.
- **Others' buying by ~11 s decides it** (2–5 SOL, no co-buyers): < 10 points → real devs win **51.7%** (median result +1%); 10–30 points → **95.3%**; ≥ 30 points → 88.2%.
  That buying comes in separate txs, so it is still either bots reacting to the dev buy or the deployer's wallets in separate txs (Jito bundles); only the
  early-buyers data (roadmap) can tell. It is seen after launch, so it can't choose launches.
- **What's closest to our own case** (one-off deployer, no bundle): deployers with a single 2–5 SOL launch in the data and no co-buyers won **66.9% (60–73%)**, 157 closed
  (hindsight grouping); deployers with no coin in the previous 60 min (known at launch) won 71.9% (65–78%). Deployers with 2+ such launches win more (84%, bundles incl.): some run many
  launches at fixed sizes (e.g. 30 of 30 wins at 4.94 SOL by one deployer).
- **Losses are small, wins moderate:** losing 2–5 SOL devs (no co-buyers) lost a median 2.7% of what they spent (10th pct −39%); the median closed launch made +24%.
- **Real devs sell faster than our model can:** median first sell 3–4 s after create in 2–5 SOL coins, before our first poll (~11 s). Where others bought < 10 points,
  real devs won 52% but the simulation 35%: speed matters, and the 15 s samples understate it. At > 5 SOL real devs win 79% while the absolute-level ladder
  simulates 8% (the bag starts above the ladder's levels): sell levels must be relative to the bag (roadmap).

Facts established while building it (not results), with what the full ledgers added (2026-12-01):
- **The event formula matches exact balances.** In 93 clean single-trade txs (and 69 sent straight to Pump in the 57-coin test ledgers), the dev wallet's exact SOL change was never above the Pump-logged net
  (buy pays sol + fee + creator fee; sell gets sol − fee − creator fee); one sell matched to the lamport. The rest are costs paid elsewhere in the same tx:
  round bot fees/tips (0.02, 0.003 SOL) and account rent. Every report repeats this check.
- **Newer coins log a `buyback_fee`** (late 2026). It is not charged to the trader on top (the matching sell above logged 0.0126 SOL of it).
- **Version-1 transactions exist** (RPC needs `maxSupportedTransactionVersion: 1`), and **Mayhem txs' logs get truncated**; Pump also emits its events
  as self-CPI instructions, which are complete. Both sources agreed on 25 of 25 txs.
- **Router sells differ:** a dev sell through Jupiter, with the tx fee paid by a gas sponsor, got 0.00116 SOL *more* than Pump's net (most likely the dev's token
  account closed in the same tx, rent back). The ledger counts such a clean tx by its exact balance change, so the result stays a fact.
- **Bots flood the dev token accounts of coins that pump with failed txs:** in the 57-coin test ledgers, 12,793 failed txs (from other wallets) touched
  the dev accounts of 8 launches, all 8 wins; 11 failed txs in all were the devs' own (fees 0.000006–0.005 SOL). Small sample: a pointer, not a finding.
  The ledger now fetches failed signatures only when a check finds ≤ 25 (else counts them): one `getTransaction` call saved per skipped tx (12,793 in that sample).
- **Wallet tools sweep many token accounts in one tx** (e.g. 14 empty accounts closed at once). The ledger counts such *mixed* txs only by this coin's Pump amounts.
  Sweeps of hundreds of accounts get their log cut ("Log truncated") although Pump isn't in them: 931 launches were wrongly unresolved for that until
  2026-12-01 (unresolved 964 → 33; a cut log now counts only when Pump may have run).
- **Sells that close accounts give rent back** (full ledgers, 2026-12-01): of 12,178 clean direct-Pump single-trade txs, 318 got more than the Pump-logged net, all sells,
  317 of them emptying the dev's balance: the dev's token account closed in the same tx (1,513,840 lamports, Token-2022), plus Pump's `CloseUserVolumeAccumulator`
  (1,346,200) or an empty wrapped-SOL account (1,488,440); checked on 3 raw txs. Real SOL back to the dev, so it stays in the result; the ledger records
  `closed` (lamports of emptied accounts) per tx from now on, and the check subtracts it. The rent-exempt minimum is now **5,080 lamports per byte** (incl. the 128-byte overhead; it was 6,960).
- **Bot traffic at scale:** 411,208 failed txs on 540 launches were counted, not fetched (446 of those launches are wins).

## Early buyers: who bought in the first seconds (on-chain facts) `early`
Method: CLAUDE.md → Early buyers; report: `npm run early-report`. **Status (2026-12-01):** built and tested on 5 real coins (`test/fixtures/early/`);
the full 2–5 SOL run is next (cost estimate first). Facts established while building it (method facts and one worked example, not results):
- **Busy coins' first seconds are mostly bot noise:** 344–490 *successful* transactions touched the curve in the first 15 s of each busy test coin, of which
  only 1 in 4 to 1 in 12 was a trade (39 trades in 344 txs, 32 in 383, 130 in 490). One bot program lists ~46 accounts (curves, mints and curve token accounts
  of ~10 coins) per tx and succeeds without trading. No per-coin account separates trades from these, so every window tx must be fetched:
  ~30 requests for a quiet coin, ~300–650 for a busy one.
- **What a bundle looks like** (coin FtjT…pump, 3.46 SOL dev buy; one example): besides the 3 co-buyers inside the create tx, ten wallets bought in the create's
  own slot in separate transactions signed by 5–6 wallets each; the dev wallet had sent them 20 SOL each 46 s before. The dev wallet ended up ahead,
  the bundle wallets lost (e.g. −1.50, −0.47, −0.13 SOL on this coin). In the 2 bundled test coins: dev wallets +4.47 SOL in total (2 wins), the whole
  bundle +2.70 SOL (1 win, 1 loss). This is why a bundled dev's "win" can't be copied, and why the report also counts the bundle's own wallets.

### Full 2–5 SOL run (2026-12-02 08:20 UTC, `reports/early/20261202-0842.md`): 1,183 coins, 935 closed launches
GitHub run 46808057895 (04:11–08:10 UTC, 361,004 requests over Helius, Alchemy and Chainstack; 10 coins skipped: > 20,000 curve txs; 105 capped at 600
txs, covered a median 9 s). **Who the fast buyers are, answered:**

| | share of others' early SOL (15 s) |
|---|---|
| linked to the deployer by a per-coin fact (in the create tx, dev signed/paid/funded, same funder) | 6.1% |
| **operator pattern** (new label: the same wallets in the coins of one operator's exact non-round dev buys) | **18.1%** (42.2% at 3–4 SOL) |
| no link found | 54.0% |
| not checked (smaller buyers) | 20.8% |

- **Hidden bundles exist and are serial:** 84 wallets bought early in 113 of the 128 coins with a dev buy of exactly **3.46 SOL**, from 112 different
  deployer wallets (6 of them in the create's own slot of every coin they were seen in); 62 wallets in all 68 coins at **3.49 SOL**; largely the same
  wallets in both series (one operator, two amounts; they buy small, sell all at once ~1 min later and lose 40–60%: paid volume). Their funding is more
  than one hop back, so no per-coin check links them; the cross-coin pattern does. Real dev wallets "won" 97–100% of those launches: an operator's
  machine, not something a newcomer can copy. Earlier "3–3.5 SOL wins 90%" was this. In the create slot, 48% of early SOL is linked once they count.
- **With every linked buyer (incl. the operator pattern) left out**, 2–5 SOL real devs won **75.7%** (584 closed). By others' unlinked buying in 15 s:
  < 10 pts **59.2%** (321), 10–30 pts 93.3% (135), ≥ 30 pts **98.4%** (128).
- **Round amounts, again:** no linked buyer, 2–5 SOL: round (x.00) **85.6%** (270) vs other amounts **67.2%** (314). Round launches drew ≥ 10 pts of unlinked
  fast buying 56% of the time vs 36%; with it both win ~95%. The round effect works through the fast buyers.
- **Bots buy almost everything, and mostly lose:** wallets that buy early across ≥ 3 coins of ≥ 3 deployers (operators left out) entered 90% of these
  coins, round or not; on 2,567 settled (bot, coin) pairs (`reports/bots/20261202-0842.md`, 4,292 of 14,514 pairs fetched so far) they won 35.7%,
  median return −3%, median hold **11 s**, one sell. They are the dev's exit liquidity in the first seconds. So it is not *whether*
  bots come but how much they buy that differs. Bundles, whole result (dev + linked wallets, 210 settled): 85.2% vs dev wallets alone 88.1%.
- Next: the rest of the bot pairs and the 0.5–2 SOL control sample (do these bots also enter smaller dev buys? the trigger threshold).

### Control sample and the trigger (2026-12-02 09:20 UTC, `reports/early/20261202-0918.md`, `reports/bots/20261202-0918.md`) `early`
300 coins at 0.5–2 SOL (Helius path: 29 requests per coin, was 305) + 7,527 more bot pairs (5,330 settled). Facts, no linked early buyer:

| real dev buy | coins | others' unlinked buying in 15 s, median | ≥ 10 pts | real win (closed) |
|---|---|---|---|---|
| 0.5–2 SOL (control) | 274 | 0.4–8 pts | 14–48% | **46.9%** (226) |
| 2–2.9 SOL | 113 | 2.2 pts | 29–30% | 53–56% (88) |
| 2.90–2.99 SOL | 75 | 3.5 pts | 41% | 70% (63) |
| **exactly 3.00** | 176 | **14.1 pts** | 57% | **87%** (146) |
| 3.01–3.5 SOL | 63 | 3.9 pts | 44% | 65% (52) |
| **exactly 4.00** | 36 | 11.3 pts | 50% | 96% (24) |
| 4.50–4.99 SOL | 76 | 2.7 pts | 33% | 69% (48) |
| **exactly 5.00** | 124 | **15.0 pts** | 57% | 82% (98) |

- **The trigger is the exact round amount, not a size threshold:** 2.96 SOL or 3.2 SOL draw a quarter of the buying 3.00 SOL draws. Bots enter 77% of
  0.5–2 SOL coins too (89–95% at 2–5 SOL), but buy far less there.
- **How:** in round 2–5 SOL coins bots make **11.8 entries per coin vs 8.1**, with a median entry of **0.48 SOL vs 0.30**. Bots that buy *only* round
  amounts (69 wallets) add ~1 of the ~4 extra SOL per round coin: mostly the same general bots buy more often and bigger after a round dev buy.
  (Our guess at why, not a fact: their filters treat an exact UI-style amount as a human dev; a scripted odd amount as a farm.)
- Bots overall (5,330 settled pairs): win 36.8% of coins, median return −2.9%, hold a median 11 s (5 s when they enter in the create slot).
- **How round-amount devs sold** (ledger, 2–5 SOL, no co-buyers in the create tx; 221 of 289 with a Pump sell time): first sell ≤ 2 s **88%** wins (120),
  3–5 s **95%** (58), 6–10 s 82% (17), 11–30 s 90% (10), 31–120 s 33% (12), > 120 s 0% (4). Other amounts: ≤ 2 s 74%, 3–10 s 91%, > 10 s 40–50%.
  By number of sells: one sell 58%, 2–3 sells 91%, 4+ 98% (a consequence as much as a choice: more sells happen when buyers keep coming).
  Read: be out, at least in part, within ~5–10 s, while the bots (median hold 11 s) are still buying.

### Which trigger, and the loss case (2026-12-02 22:12 IST, `reports/plan/20261202-2212.md`, same data as 20:50) `early` `ledger`
Every trigger (+1…+10 pts of unlinked buying × within 2…15 s) scored on the same 324 Axiom round 2–5 SOL coins, chosen on the earlier half, scored on the
later half (estimates from two facts each). **The spec's +3 pts within 5 s stays:** 95.4% on the later half; the earlier-half pick (+3 within 15 s, 97.5%)
scored 95.0% later (selection bias 2.5 pts). +1 to +3 pts are flat (94–95% later, overlapping), +4 and up lose 2–3 pts, +10 loses ~10.
Time beyond 5 s adds nothing. **The loss case (10 of 307 coins, noise but one-sided):** where +3 pts hadn't come within 5 s, it came within 10 s on 0 of 10
and within 15 s on 1 of 10; the real devs of those coins won 0 of 10, mean **−13.2%** per SOL (they held on). So: if the trigger hasn't fired by 5 s,
sell then; waiting doesn't bring the buyers. The playbook's "~−3%" is the loss when selling at once (fees and costs), not what holding cost these devs.
Note: the "deployer's first coin" row moved 90.2% (35) → 92.1% (42) between 20:50 and 22:12 on the same early files and ledgers: it counts a deployer's
earlier coins in the local run files, and the owner's local `data/` held extra files (a smoke run) that a fresh checkout doesn't.
**Fixed 2026-12-02 23:41 IST:** the extra files were two finished 10-minute test runs from 2026-11-29 that `push-data` never uploads (< 30 min of discovery).
`plan` now reads only the full runs (`pickFullRuns`, as `refresh`), so every copy gives the same row: **92.1% (42 first coins)** is the number.





### Run `20261202-1351` added; leave-one-day-out and unseen wallets (2026-12-03 09:10 IST, `reports/plan/20261203-0909.md`, data as `reports/*/20261203-0243.md`) `early` `ledger` facts
8 runs, 8 ledgers (33,712 launches), 8 early files (1,907 coins); the spec (Axiom, round 2–5 SOL, no bundle, +3 pts within 5 s) on 381 coins (was 324):

| spec row (facts; estimate = product) | the buying comes | devs who did it: won | estimate |
|---|---|---|---|
| all | 97.2% (352 of 362) | 99.6% (278 of 279) | 96.9% [00:09 IST: 96.3%] |
| later half by create time | 96.1% (174 of 181) | **100% (142 of 142)** | 96.1% [95.4%] |
| **later half, wallets not seen in the earlier half (new)** | **90.9% (70 of 77; 90% CI 84–95%)** | 100% (54 of 54) | **90.9%** |
| wallet with one launch of the spec (one-off) | 93.2% (55 of 59) | 100% (42 of 42) | 93.2% [91.2%] |
| deployer's first coin in our data | 95.3% (41 of 43) | 96.8% (30 of 31) | 92.3% [92.1%] |
| each wallet counted once (129 wallets) | 95.8% | 99.5% | 95.3%; wallet-resampled 90% interval 94.8–99.0% |

- **Leave one IST day out (new in `npm run plan`):** the trigger picked on the other days was the spec's own +3 pts within 5 s on 2 of 3 days; the
  third pick (+3 within 15 s) scored 96.1% on 2026-12-02 vs the spec's 96.4%. The spec was never beaten on a held-out day: keep it.
- **Wallets not seen before** are the closest stand-in for a launch of ours: the buying came on 90.9% (77), consistent with the one-off row. Our
  realistic estimate stays **≈ 90–92%** (before the ~1 s reaction cost, about −1 to −2 pts): the gap to 96% is repeat wallets.
- **Drift check (bots report, facts):** round vs other 2–5 SOL, no linked buyer, by IST day: 90.7% vs 65.3% (11-30), 80.6% vs 75.0% (12-01),
  **91.7% vs 72.0% (12-02, 205 vs 293 launches)**: the round edge holds on the newest day. Bots' payoff on round coins: median −4.1%, total +0.6%
  (other amounts +0.2%): they roughly break even, so nothing pushes them to stop.
- **Simulation, all 8 runs like for like 2–5 SOL** (`reports/backtest/20261203-0908-real.md`, 1,689 coins, 15 s and fast-lane runs mixed):
  `mkt-all-at +2pt` 88.7% (87–90%), 77.0% one poll late; out of sample 89.9% (88–92%), #1 on both halves. Fast-lane-only numbers: section below.

### 5.00 (or 4.00) SOL over 3.00: ahead in every split, a lean (2026-12-03 00:37 IST, plan rows, Axiom round, no linked buyer) `early` facts
"The buying comes" (+3 pts of unlinked buying within 5 s):

| dev buy | earlier half | later half | one-off launchers |
|---|---|---|---|
| 3.00 SOL | 96.7% (92; 43 wallets) | **93.6%** (78; 42) | 88% (32) |
| 4.00 SOL | 100% (15; 7) | 100% (18; 8) | 96% (25, 4–5 SOL) |
| 5.00 SOL | 100% (49; 25) | **96.4%** (55; 28) | |

Devs who sold into it won at every size (3.00: 128 of 129; 4–5: all). The bigger round amounts are ahead in every split by ~3–4 pts, but the intervals
overlap: a lean, not a proven rule. Cheap to follow (the miss case costs ~3–5% of the stake). The spec's default moves from 3.00 to 5.00 SOL.
Among one-off launchers the wallet's history made no clear difference (> 3,000 transactions 93% of 41, fewer 88% of 16).

### Simulation on both fast-sampled runs: the spec 96–97% (2026-12-03 00:28 IST, `reports/backtest/20261203-0027-real-axiom-round.md`, `-0027-real.md`) simulation
Runs `20261202-0824` (2 s lane) and `20261202-1351` (first 1 s / 5 s run), like for like at 2–5 SOL, 0.02 SOL launch cost per coin, poll ticks.
| coins | `mkt-all-at +2pt` | `+3pt` | filled 1 poll later (+2pt) |
|---|---|---|---|
| Axiom round 2–5 SOL (98) | **96.9%** (90% CI 93–99%) | 95.9% | 96.9% |
| all 2–5 SOL (446) | 92.8% (91–95%) | 90.4% | 91.0% |

Agrees with the facts (Axiom round devs who sold into the buying: 99.5%; spec estimate 96%); one poll late (~1 s) costs nothing here, unlike the
trade-level facts (~1.5 pts per second, Reaction time below): the samples see the curve once a second, the facts every trade. These coins mix
one-off and repeat wallets; for a one-off launch the facts say ≈ 91%.

### Who the spec's deployers are: repeat, automated wallets; a one-off launch ≈ 91% (2026-12-03 00:09 IST, `npm run plan`) `early` facts
The deployer wallet's history before each create (new `deployerHistory`, backfilled for all 1,632 early coins; ~3,100 Helius credits):
- The 324 Axiom round 2–5 SOL launches came from **117 wallets**; 23 launched the spec 5+ times (the most 23).
- **294 launches (94 wallets) came from wallets with more than 3,000 earlier transactions**, whose newest 3,000 span a median of only ~114 h (~26 an
  hour) and are about half failed: automated trading wallets. Not capped: 30 launches (median 619 transactions, 21 days old). Under 20 transactions: 2.
  A brand-new wallet like ours is almost absent from the data: **no evidence either way** on fresh wallets.
- **Launches aren't independent.** Each wallet counted once: the buying comes 94.8% (112 wallets), devs who did it won 99.4%, estimate **94.2%**.
  Resampling wallets, the 96.3% "all" estimate has a 90% interval of **94.0–98.6%**. The misses cluster: one wallet missed on 4 of its 5 launches.

| deployer wallet | the buying comes | devs who did it won | estimate |
|---|---|---|---|
| one launch of the spec in our data (one-off, like ours) | 91.2% (57) → **93.2% (59)** | 100% (38) → 100% (42) | 91.2% → **93.2%** |
| 2+ launches of the spec | 98.0% (250) → 98.0% (303) | 99.5% (193) → 99.6% (237) | 97.5% → 97.6% |

(→ 2026-12-03 02:44 IST, `reports/plan/20261203-0243.md`: + run `20261202-1351`, 381 launches from 129 wallets.)

**For our launch:** ≈ 91% from the one-off row, less ~1.5 pts for a 1–2 s reaction (Reaction time, below) ≈ **89–90%** (estimate; 2026-12-03 02:44 IST: one-off 93.2% → **≈ 91–92%**). Whether a wallet's
trading history *causes* more buying (bots watching active wallets) or only marks experienced launchers isn't known; launching from an aged, active
wallet costs little and matches the winners, but is not a tested rule.

### The 0834 run's ledger and early facts; the 12-03 dip is not the hour mix (2026-12-04 09:10 IST, `reports/plan/20261204-0910.md`, `reports/deployers/20261204-0906.md`, `reports/bots/20261204-0906.md`) facts + estimate
Data: 10 full runs (no new collect), **10 ledgers** (new: `20261203-0834`; 41,152 launches), early facts of the 0834 run (2,277 early coins, 460 spec coins;
most of that run's spec coins were already in via shadow session 3). Backtests unchanged (same runs: not re-reported).
- **Plan (facts):** the buying comes 96.3% (419 of 435); later half 94.9%; later-half wallets not seen earlier 85.9% (67 of 78); devs who sold into it
  won **322 of 323** (12-03: 44 of 44). 12-03 IST: 91.8% (67 of 73).
- **Risk (estimate, k = 3):** 94.7% overall; later-half new wallets **83.7%** (72 of 86; was 81.6%); one-off 87.5% (56); 12-03 90.4% (73). Ours ≈ **84–88%** (estimate; was 82–88%).
- **New: hour bands (IST) in `npm run plan`** (buying table and risk table). Every 4-hour band 93–100% (risk 92–100%); **the 12-03 dip is not the hours
  it covered:** the same bands (08–20 IST) on earlier days 98.4% (127 of 129; 90% CI 95–99%) vs 12-03 91.8% (85–96%); risk 96.1% vs 90.4%. The intervals
  barely overlap: a day effect (or that day's wallet mix), not a time-of-day rule. Friday's 19:30 IST collect is the next day to check.
- **Round edge per day (facts, bots report):** 12-03 round 86.3% (73) vs other amounts 59.8% (112): holds. Bots' payoff round vs other: total return
  +1.0% vs +0.8% (bots neither lose nor gain from round coins: no pressure on them to stop, the edge looks stable).
- **Real devs (facts):** plain SOL 2–5 SOL closed 81.5% (1,747), without co-buyers 78.3%; top launch rule (earlier half) dev buy 3.5–5 SOL + Axiom: later half
  93.8% (145), new deployers 89.3% (56). Launch model AUC 0.835 out of sample, top bin 92.5% predicted vs 92.6% observed.

### Run `20261203-0834` and shadow session 3 added; risk per IST day (2026-12-03 22:12 IST, `reports/plan/20261203-2212.md`, `reports/shadow/20261203-2213.md`, `reports/backtest/20261203-2210-real.md`, `-2211-real.md`) facts + estimate + simulation
Data: 10 full runs (new: `20261203-0834`, 16:00 IST collect; its ledger was still running, its early buyers dispatched), 9 ledgers, early facts of the 09:01 IST run and all 3 shadow sessions.
- **Shadow, 3 sessions joined (facts about our own view, 103 spec launches, public RPC):** live trigger fired on 93 (90.3%) at +0.3 s (slot +2); live and
  fact triggers agree on **101 of 103** (93 both, 8 neither; 2 where only the facts fired). At the live trigger + 0.4 / 1 / 2 s the facts' unlinked buying
  was still ≥ +2 pts on 93 / 93 / 90 of 93. Creates seen 203 ms after their slot (p90 399), curve updates 190 ms (p90 348).
- **Plan (facts, 456 spec coins):** the buying comes 96.3% (417 of 433 without a linked buyer); later half 94.9%; wallets not seen in the earlier half
  86.7% (72 of 83); devs who sold into it won 305 of 306. **Today (2026-12-03 IST) 91.5% (65 of 71; 90% CI 84–96%)** vs 96–100% on earlier days: still
  inside the intervals, still the lowest day.
- **New: risk per IST day and for later-half new wallets** (estimate built from facts, k = 3 slots): 11-30 94.1% (118), 12-01 100% (48), 12-02 94.9% (196),
  **12-03 90.1% (71; 83–95%)**; earlier half 96.3% vs later half 92.6%; **later-half wallets not seen in the earlier half 81.6% (71 of 87; 90% CI 74–87%)**;
  one-off wallets 87.5% (56). The last two are the closest to a launch of ours: **≈ 82–88% (estimate), lower than the 86–92% of 15:25 IST.**
  The loss stays capped (worst −4.8%, mean when losing −4.0%). Overlapping intervals: a downward drift to watch, not yet a proven change.
- **Round edge per day (facts, bots report, real devs 2–5 SOL, no linked buyer):** 12-03 round 86.0% (50) vs other amounts 49.3% (71): the edge holds.
- **Simulation (like for like 2–5 SOL):** all 10 runs `mkt-all-at +2pt` 89.3% (2,033 coins), out of sample 91.0%; the 4 fast-sampled runs (790 coins,
  0.02 SOL launch cost) 92.5% (91–94%), out of sample 91.9%.

### Today's run's ledger: 4 Dec sellers won 20 of 20; the bots lost −10% on 4 Dec spec coins (2026-12-04 22:14 IST, `reports/plan/20261204-2200.md`, `reports/deployers/20261204-2200.md`, `reports/bots/20261204-2214.md`, `reports/launch-rules/20261204-2211.md`) facts + estimate
- **Data:** ledger of `20261204-0712` added → 11 ledgers, 44,992 launches (no new collect or early data since 18:33 IST).
- **The spec (facts):** devs who sold into the buying won 342 of 343 (99.7%); 4 Dec 20 of 20; forward test (coins after the spec was fixed) 66 of 66.
  The buying comes: 96.0% (482 of 502), forward test 93.0% (132 of 142); risk k = 3 forward 92.3% (estimate), wallets' first coins there 14 of 19 (73.7%).
  Drift check 4 Dec unchanged: all ok, seen wallets ok, new wallets' first coins 2 of 3 (ok; the "each one's coins" low is the spam wallet).
- **Real devs (facts):** plain SOL 2–5 SOL 81.2% of 1,875 closed (was 81.5%), no co-buyers 78.0% (1,567). Launch rules: Axiom 3.5–5 SOL 93.5% later half
  (153), 88.3% for deployers not seen earlier (60); same picture as 18:00 IST.
- **Round edge (facts, bots report):** 4 Dec round 85.2% (27) vs other amounts 72.7% (44): holds (groups small).
- **The bots on the spec (facts, `npm run bots`):** 4 Dec total return **−10.2%** (24 launches, 253 settled pairs, bots' win rate 26.5%, median −7.3%),
  the first day below −2% (12-03 +3.7%, all days +0.1%). New column (22:14 IST): **without the worst coin −10.0%**, so it is not one crash: the bots
  lost broadly on 4 Dec's spec coins (whose devs also made less: mean +38.6% per SOL vs +64.3% on 12-03). One part-day (12:42–17:42 IST); the alarm
  is two days below −2% in a row (SKILL step 4d). If 5 Dec's run repeats it, bots have a reason to cut their buying of round Axiom launches.

### 5 Dec night run: the weakest day on record, in the simulation too (2026-12-05 09:25 IST, `reports/backtest/20261205-0918-real.md`, `-0921-real.md`, `reports/plan/20261205-0909.md`, `reports/shadow/20261205-0909.md`) simulation + facts
- **Data:** run `20261204-2150` (5 Dec 03:20–08:20 IST, 7,115 coins, health ok) → 12 full runs. Its ledger and early-buyers jobs were still running
  at 09:25 IST, so the real-dev (ledger) numbers don't include it yet; the plan's 5 Dec rows come from shadow sessions 6–7 and the early-facts re-run.
- **New (code):** the backtest prints **"By IST day of create (drift check, simulation)"**: P(profit) of the top plan and of the spec's +3 pt sell per
  IST day, split into a wallet's first coin in our data vs wallets with earlier coins. It covers every coin the collector followed, far more than the
  early-buyer facts.
- **Simulation, like for like 2–5 SOL, fast-sampled runs (0.02 SOL launch cost), `mkt-all-at +2pt` by IST day:** 12-02 92.8% (446), 12-03 92.2% (344),
  12-04 96.5% (143), **12-05 70.3% (229; 90% CI 65–75%)**. Wallets' first coins on 5 Dec 61.7% (107), wallets with earlier coins 77.9% (122).
  Axiom round only: 12-02 96.9% (98), 12-03 97.8% (89), 12-04 97.1% (34), **12-05 69.6% (46)**. No earlier day was below 84.8% (11-30, at 15 s polls,
  which score lower). All 6 fast-sampled runs pooled: 88.6% (1,162; was 92.5% of 790 on 2026-12-03), out of sample 85.7% (was 91.9%): the later half
  now holds 5 Dec.
- **Not the hours:** the same 00–08 IST hours on earlier days: buying 95.4% (plan facts); the 2 Dec night run (03:23 IST, 15 s polls) simulated 85.6%.
- **Facts (plan, early data):** 5 Dec buying 71.9% (23 of 32) vs 96.2% earlier; drift check: wallets seen on earlier days 16 of 18 (ok), wallets
  new that day 7 of 14 and first coins 5 of 9 (**low**, chance 0.001). The collector view adds: many 5 Dec misses are repeat dead launchers (round Axiom
  2–5 SOL coins of any type: one wallet launched 8 with no buying on any, another 9 in 15 minutes), which our series rule would have retired after the first miss.
- **Shadow session 7** (05:52–08:22 IST, 14 spec launches, public RPC) is in `reports/shadow/20261205-0909.md`: across 7 sessions live and facts agree
  167 of 175 (no false fire); the session's own early facts are still being fetched.
- **What it means:** 4 Dec looked normal (96.5%), so this is one bad night, not yet a trend. But it is the first time the simulation, the facts and
  the drift check all say the same thing on one day. The default stays "wait"; the next runs' day rows decide.

### Launch tool inside the spec band: Axiom 94.1% vs the pump.fun site 69.7%, and the bots buy both (2026-12-06 00:06 IST, `npm run plan -- --tool any`) `early` facts
Round 2–5 SOL launches without a linked buyer, the early buying (+3 pts within 5 s) by launch tool (from the metadata host):

| tool | coins | the buying came | buyers in the first 5 s (mean) | a known bot bought within 2 s | known bots per coin |
|---|---|---|---|---|---|
| Axiom (j7m.io) | 609 | 94.1% | 13.5 | 84.3% | 4.5 |
| pump.fun site (ipfs.io) | 33 | 69.7% | 9.8 | 77.8% | 3.5 |
| other hosts (e.g. Pinata) | 1–3 | – | – | – | – |

- The register (with `--tool any`) marks Axiom vs the rest "holds" (94.1% vs 70.6%), but the gap sits mostly in the earlier half (+32.8 points;
  later half +2.9 on only 9 non-Axiom coins): few round 2–5 SOL launches come from other tools.
- **The bots don't filter on the metadata host:** they bought 78% of the pump.fun-site launches within 2 s (Axiom 84%). The gap is about one bot and
  ~4 buyers per coin: who launches there, or Axiom's own traders, not a hard filter. (The bot list was built from mostly Axiom coins, which flatters Axiom.)
- **For token-launch:** a launch from the script with Pinata metadata is an "other host" launch, a group with 1–3 coins in the band: its rate is
  unknown, not 71%. Launching through Axiom stays the measured path.

### Market gate as a model: a Bayesian gate adds nothing over the simple one; when the gate is closed, a launch still pays on average (2026-12-06 00:02 IST, `reports/plan/20261206-0002.md`) facts + estimate
- **Bayesian gate** (beta-binomial, the recent spec coins weighted exp(−age/τ), a prior worth 10 coins at the earlier half's rate; parameters fixed
  before looking: τ 1 h / 3 h, gate 0.85): τ 3 h closes on 28 coins, buying 82.1% vs 94.6% open; the simple gate (≥ 80% of the hour's ≥ 3) closes
  on 36, 81.1% vs 95.0%. Both close almost only in the 5 Dec dip (one event); on first coins neither helps (6–7 coins closed). Facts.
- **In money** (as we'd run it, estimate): gate open 93.9% wins, mean +32.1% (523); **gate closed, launching anyway 83.8%, mean +18.0% (37)**. A miss
  costs ~−2.6%, so even a dip hour pays on average: the gate is a win-rate tool (wait ~1 h), not a money one.

### Sell timing as optimal stopping: selling at the trigger wins most; holding ~3 s costs ~nothing on newer data and adds ~5 points (2026-12-05 23:59 IST, `reports/plan/20261205-2359.md`) estimate from facts
Does holding after the trigger pay? A stopping rule: hold while the others' net buying rises, sell when it falls d points below its peak or C slots
after the trigger (the sell lands 3 slots after the decision; costs as we'd run it). 567 coins whose early window covers 20 slots after the trigger;
(d, C) chosen on the earlier half (most wins, then the highest mean), scored on the later half and the forward test.

| hold after the trigger | earlier half (wins / mean) | later half | forward test |
|---|---|---|---|
| none (today's rule) | 95.4% / +29.2% | 90.1% / +29.3% | 88.2% / +27.6% |
| 8 slots (~3 s) | 92.6% / +34.2% | 89.8% / +34.3% | 88.2% / +32.0% |
| 13 slots (~5 s) | 92.2% / +41.7% | 89.1% / +39.2% | 87.3% / +36.3% |
| 20 slots (~8 s) | 92.6% / +47.9% | 87.3% / +44.4% | 85.7% / +40.6% |

- **For the win-rate goal, the rule stays: sell at the trigger.** It was chosen on the earlier half; no peak-drop rule (0.5–5 points) beat it.
- **A trade-off for the bankroll:** holding ~8 s lowers wins ~3 points but raises the mean by ~15 points (a 5 SOL launch returns 2.55 vs 1.69 SOL
  on the later half); the worst case doesn't change (−4.1%: the dev bought first). On the newer halves a ~3 s hold costs ≤ 0.3 points of wins.
- **Bias check:** the replay keeps the others' real trades; where the real dev sold before our later sell, those trades reacted to a dump a holding
  launch wouldn't make. On the 115 coins whose real dev was still holding: fixed 73.9% / +19.5%, hold 20 slots 70.4% / +29.3%: same direction.

### Shadow session 9 and code-review fixes (2026-12-05 22:41 IST, `reports/shadow/20261205-2240.md`, `reports/plan/20261205-2241.md`) `early` facts
- **Session 9 (20:10–22:10 IST, live, public RPC):** 19 spec launches (9.5 an hour, a normal evening); the facts' buying came on **19 of 19**; the live
  trigger fired on 18 (one live miss, no false fire; all sessions 206 of 216 agree). 5 Dec evening (sessions 8 + 9) 27 of 28 vs the night's 44 of 59:
  the 5 Dec dip was the night only. 5 Dec now 81.6% (87).
- Our launch as we'd run it (every rule, first coin, straight to Pump, creator fees claimed; estimate): 92.0% (150), mean +28.1% per SOL; forward test
  82.9% (41), mean +19.5%.
- **Code review (5 fixes, 1 older bug, 2 minor):** the ledger counted a create tx without a dev buy as a "sweep" (rent only), dropping the create cost:
  20 of 39,678 closed launches move from win to loss (plain SOL 36.8% → 36.7%; 2–5 SOL and the spec unchanged: their devs buy in the create tx;
  `reports/deployers/20261205-2240.md`). Also fixed: the collector's credit budget kept back its own 20% reserve (0 polls on a plan > 80% used) and
  never flagged a run whose endpoints all ran out of budget (now `budgetOutAt`, flagged by `refresh`); `recover-cost` re-ordered pending sells with a
  fill delay ≥ 2 polls; usage snapshots stopped reaching `data` at 2,000; `fetch-data` overwrote local usage snapshots; the backtest's "first coin"
  split missed filtered-out earlier coins; the bankroll / interval random generator lost precision (now exact 32-bit).

### Market gate on every collected coin: a dip detector, it splits 5 Dec and almost never closes otherwise (2026-12-05 22:40 IST, `reports/backtest/20261205-2223-real.md`, `-2225-real.md`, `-2225-real-axiom-round.md`) simulation
The facts' market gate (`npm run plan`: the buying came on ≥ 80% of the hour's earlier spec launches) rested on 36 closed-gate coins, 35 of them 5 Dec.
The backtest now scores the same idea on every coin the collector followed (like for like, 2–5 SOL): before each create, the share of the hour's earlier
coins of the population whose others' buying reached +3 pts within 20 s (observable live then); gate open = share ≥ a cut chosen on the earlier half.
Outcome: the top plan's P(profit) (`mkt-all-at +2pt`, simulation).

| population (cut chosen on the earlier half) | gate open | gate closed | without 5 Dec: open / closed | 5 Dec: open / closed |
|---|---|---|---|---|
| all 12 runs, 2–5 SOL (cut 0.7) | 89.0% (2,251) | 64.3% (112) | 89.7% / 90.0% (30) | **78.9% (142) / 54.9% (82)** |
| fast-sampled runs, 2–5 SOL (cut 0.9) | 94.5% (546) | 83.1% (596) | 94.5% / 90.9% (372) | – / 70.1% (224) |
| fast-sampled runs, Axiom round (the spec; cut 0.9) | 96.9% (194) | 74.5% (55) | 97.7% / 93.9% (33) | **90.5% (21) / 45.5% (22)** |

- **What held:** on 5 Dec the gate separates *within* the day (78.9% vs 54.9% on 224 coins; on the spec 90.5% vs 45.5%, groups of ~20): the dip came
  and went by the hour, and the hour before told. On the other six days the gate (cut 0.7) closed on 30 of 2,109 coins and those did as well (90.0%):
  on a normal day it costs almost nothing.
- **What didn't:** the earlier half (where the cut is chosen) has no dip, so the cut choice is nearly arbitrary (open − closed +3 pts at 0.9, 5 closed coins at 0.7);
  the whole gap comes from one night. It is one dip event seen from three angles, not three confirmations.
- **Status:** lean (was "untested"): "don't launch when fewer than ~70–80% of the hour's earlier spec-like launches drew +3 pts" is free to follow
  and shadow mode can compute it live. It becomes a rule after a second dip day splits the same way. `docs/win-factors.md` updated.

### The launch as we'd run it: a miss costs −2.6%, not −4.4% (2026-12-05 21:38 IST, `npm run plan` risk) estimate from facts
Two cost levers are ours: we are the creator (the creator fee on our own buy and sell, and on the others' trades before our sell, lands in our vault),
and we send our own sell (straight to Pump, skipping the router fee real devs pay, ~1.4% of each sell). Both together, replayed on the 590 spec coins
(sell 3 slots after the trigger, 0.01 SOL tip assumed):

| | wins | mean per SOL | mean when losing | worst |
|---|---|---|---|---|
| through a router, fees unclaimed (as before) | 92.4% | +28.1% | −4.2% | −5.8% |
| straight to Pump + creator fees claimed | 93.2% | +30.9% | −2.7% | −4.1% |
| … misses only (the trigger didn't fire, 36) | – | −2.6% | – | −4.1% |
| … every rule, the wallet's first spec coin (our launch, 144) | 91.7% | +28.1% | −2.5% | −3.1% |
| … the same, forward test (35) | 80.0% | +18.0% | −2.5% | −3.1% |

The first launch stays the weak point by count, but a miss now costs ~1/10 of a typical win. Unmeasured: whether a direct sell with a 0.01 SOL tip
lands within 3 slots as reliably as the routers' (the real devs' fast sells all went through one router).

### The first launch: no factor beyond the ticker explains its misses (2026-12-05 19:20 IST, `npm run plan` register, first coins) `early` facts
Our launch is always a wallet's first spec coin, the weak point (risk replay 90.1%, estimate). The factor register now also scores every pre-launch factor on
the 162 first spec coins without a linked buyer (the buying came on ~92%):

| factor | earlier / later half / forward / without 5 Dec (Δ pts) | A vs rest | status |
|---|---|---|---|
| ticker ≤ 8 characters | +8.3 / +26.4 / +42.0 / +7.1 | 93.7% (142) vs 75.0% (20) | lean (the longer side has 9 coins in the earlier half) |
| wallet ≥ 3,000 earlier txs | +4.8 / +11.4 / +6.7 / +9.5 | 93.7% (126) vs 83.3% (36) | lean; flips among one-off launchers (87.2% vs 88.9%) |
| quiet market, hour 12–24 IST, funded < 1 h, 4–5 SOL, name, metadata | mixed signs | – | flips / no clear difference |

Added 19:20 IST: **topical name** (a word of ≥ 4 letters in the name used by ≥ 3 coins of other deployers in the hour before; e.g. quantum, Buffett,
Fortnite): no clear difference on all coins (95.0% vs 92.6%), a lean on first coins (95.8% of 48 vs 88.4% of 43, same sign in every slice, chance 0.18). Watch.

So beyond the ticker rule we already follow, a first coin's miss can't be foreseen from these facts: it stays a base risk of ~6–8%, each miss capped at
about −4.8% of the dev buy (estimate). Correlations from other deployers' coins, not causes.

**Shadow session 8 (5 Dec 17:08–19:08 IST, live, public RPC):** 9 spec launches in 2 h (4.5 an hour, the fewest of 8 sessions; 17.7 creates a minute, also
the fewest); the live trigger fired on 8 of 9, back to the usual ~90% after the 5 Dec night (18 of 29, 11 of 14). **Facts (20:04 IST):** live and fact
triggers agree on all 9 (8 fired, 1 neither, no false fire; all sessions 188 of 197, `reports/shadow/20261205-2004.md`). 5 Dec evening 8 of 9 drew the buying
vs 44 of 59 in the night: the dip was the night, not the whole day. 5 Dec now 76.5% (68); forward test 88.7% (230); following every rule 97.1% (486),
risk replay 95.3%, first coins 90.3% (144), forward-test first coins 77.1% (35, estimate; `reports/plan/20261205-2004.md`).

### Following every rule: 97.1% buying, our first launch 93.7%; risk replay 95.2% / 90.1% (2026-12-05 17:25 IST, `reports/plan/20261205-1724.md`) `early` facts + estimate
New rows in `npm run plan`: the spec plus every rule we'd follow: a ticker of ≤ 8 characters, and the wallet's first spec coin or all its earlier
ones drew the buying (a fresh wallet per series, retired at its first miss). The ticker rule was found on these coins (in-sample).

| following every rule | the buying comes (facts) | sellers won (facts) | risk replay, k = 3 (estimate) |
|---|---|---|---|
| all | 97.1% (468 of 482) | 99.7% (315 of 316) | **95.2%** (482), mean +30.2% per SOL, losing −3.8% |
| the wallet's first spec coin (a launch of ours) | 93.7% (133 of 142) | 100.0% (89) | 90.1% (142) |
| a later coin of the series | 98.5% (335 of 340) | 99.6% (227) | **97.4%** (340) |
| forward test (after the spec was fixed) | 95.4% (165 of 173) | 98.5% (67) | 93.6% (173) |
| forward test, first coins | – | – | **75.8% (33)** |
| launched 12–24 IST (a lean) | 99.1% (226 of 228) | 100.0% (144) | – |

- **What it means:** "almost 100%" holds for a series once its first coin has drawn the buying (97–98%). The first launch from a fresh wallet is
  the weak point: 90% over all data, 76% in the forward test (33 coins, 5 Dec included). A miss costs ~4.8% of the dev buy, a win makes ~+30% on average.
- The 14 remaining misses: 9 are first coins, 10 of 14 were launched 01–06 IST (5 on 5 Dec), "rope"/"ROPE" twice. Launching 12–24 IST: 226 of 228,
  but the night hours were covered on 3 days only (one is 5 Dec): a lean, free to follow.

### Wallet history: no gap for one-off launchers like ours (2026-12-05 17:15 IST, `reports/plan/20261205-1715.md` factor register) `early` facts
The register's "≥ 1,000 earlier transactions" row (94.8% vs 77.8%) hid a non-monotonic split: by the deployer wallet's earlier transactions
(counted up to 3,000), < 20: 66.7% (6), 20–99: 66.7% (6), 100–999: 86.7% (15), **1,000–2,999: 54.5% (22)**, at the cap (≥ 3,000): 96.4% (532).

| the buying comes | < 3,000 earlier txs | ≥ 3,000 |
|---|---|---|
| all spec coins | 67.3% (49 coins, 36 wallets) | 96.4% (532, 130 wallets) |
| without 5 Dec | 73.7% (38) | 97.9% (484) |
| each wallet's first coin | 83.3% (36) | 93.8% (129) |
| **one-off launchers (one spec coin in our data: like ours)** | **88.9% (27)** | **87.8% (41)** |
| with a ticker ≤ 8 / longer | 90.5% (21) / 33.3% (6) | 96.2% (496) / 82.8% (58) |

- The gap is light wallets that keep launching after misses: one missed 5 of 6 (2–3 Dec), another 3 of 3 (5 Dec). The retire rule (a fresh wallet
  per series, retired at its first miss) already stops that. For a single launch, the wallet's history makes no difference: a fresh wallet is fine.
- The ticker effect holds inside the heavy wallets (96.2% vs 82.8%): the two aren't the same coins.
- The 3,000 cut was chosen after seeing the data; the register prints it with that label, and the one-off row (flips: no effect) re-checks it each run.

### 5 Dec ledger: devs who sold into the buying still won 17 of 18; the buying doesn't fade faster on a weak day (2026-12-05 17:06 IST, `reports/plan/20261205-1706.md`, `reports/deployers/20261205-1703.md`) `ledger` + `early` facts
The ledger of run `20261204-2150` (5 Dec 03:20–08:20 IST; 7,115 coins, job 47505111057, the second Helius account's first job: 51,178 requests within
its budget) is in: 12 ledgers, 52,107 launches.

| spec, devs who sold into the buying (won) | before (15:24 IST) | now |
|---|---|---|
| all | 99.7% (342 of 343) | **99.4% (359 of 361)** |
| forward test (after the spec was fixed) | 100.0% (66 of 66) | 98.8% (83 of 84) |
| 5 Dec | – | 94.4% (17 of 18) |

- **The 5 Dec loss sold late:** its dev (36 earlier spec coins) sold 16 slots (~6 s) after the trigger, when the others' net buying had fallen from ~7 pts
  back to ~2: result −0.8% per SOL. The only other loss in the data (30 Nov) sold 7 slots after, into 1.5 pts. Both were later than our plan's 1–3 slots;
  no dev whose sell landed within 3 slots of the trigger lost (36 of 36).
- **New table, "by IST day":** the share of coins still ≥ +2 pts k slots after the trigger. 5 Dec: 100.0% at 1 slot, 97.7% at 3, 95.5% at 5, 97.7% at 13
  (44 coins), like the other days (96.5–100% at 3 slots). So **a weak day's problem is that the buying doesn't come (74.6%), not that it fades sooner**
  once it has come: the reaction rule (1–3 slots) needs no change for weak days, and the market gate (wait when the hour's launches don't draw buying) stays the lever.
- Risk replay 5 Dec 71.2% (was 69.5%: the new ledger adds outcomes, not buying; estimate). Forward test 87.3% (221).

### Win-factor register: the ticker's length holds, the wallet's history matters (2026-12-05 15:25 IST, `reports/plan/20261205-1524.md`, `docs/win-factors.md`) `early` facts
Every element that moves a win now has one place: `docs/win-factors.md` (launch choices, wallet, trigger and timing, costs, outside conditions; status,
evidence, source). `npm run plan` adds a **factor register** that re-scores each pre-launch factor every run, as a split A vs the rest on "the buying comes"
(devs who sold into it won 99.7%, so this is what moves the win rate), in the earlier half, the later half, the forward test and without the latest day.
581 spec coins without a linked buyer:

| factor (A vs the rest) | Δ earlier half | Δ later half | Δ forward test | Δ without 5 Dec | all | status |
|---|---|---|---|---|---|---|
| **ticker ≤ 8 characters** | +4.7 | +26.9 | +31.9 | +10.4 | 95.9% (517) vs 78.1% (64; incl. shadow sessions' coins, 15:40 IST) | **holds** |
| **deployer wallet ≥ 1,000 earlier txs** (condition) | +4.2 | +30.9 | +32.1 | +15.0 | 94.8% (554) vs 77.8% (27) | **holds** (small) |
| launch hour 12–24 IST | +2.5 | +15.1 | +13.9 | +2.3 | 97.3% vs 91.3% | lean (mostly 5 Dec) |
| ticker all capitals | −0.3 | +11.1 | +17.7 | +3.1 | 96.2% vs 91.6% | flips |
| dev buy 4–5 SOL vs 3 | +2.8 | +0.4 | −0.6 | +1.9 | 94.6% vs 93.4% | no clear difference |
| deployer funded < 1 h before | −0.4 | +1.3 | +1.1 | +0.6 | 94.5% vs 93.8% | flips |
| quiet market (creates in the 10 min before < median 293) | +2.3 | −0.7 | +9.5 | −1.1 | 94.1% vs 94.5% | flips |
| no other spec-like launch in the 60 s before | −0.1 | −2.1 | −3.8 | −0.4 | 93.8% vs 94.4% | no clear difference |
| market gate: ≥ 80% of the hour's earlier spec launches drew buying | – | +12.8 | +11.2 | – | 94.8% vs 80.0% (35) | untested (only 5 Dec closes it) |
| deployer's first coin (like ours) | −2.3 | −8.1 | −14.2 | −2.7 | 92.2% vs 94.2% | no clear difference |

**The ticker** (checked for confounds by hand): each wallet counted once 95.3% (138 wallets) vs 82.4% (37); by length 1–4 95.5% (200), 5–6 97.6% (127),
7–8 97.3% (112), 9–10 82.1% (39), 11+ 68.8% (16), a dose-response; without 5 Dec 97.1% vs 85.7%; first coins 95.2% (126) vs 76.5% (17). Long tickers look
like words or phrases (CHRISTMAS, CRYPTOCALYPSE, "coinat30k btw"); a guess: fast buyers skip names that don't read as a ticker. A correlation, but
consistent everywhere and free to follow: **the spec gains "ticker ≤ 8 characters"** as a lean until the forward test keeps it (the register re-checks it).
**The wallet's history:** < 1,000 earlier txs 77.8% (27 coins from 22 wallets), lower each day (100% on 11-30/12-01, 50–67% on 12-03…12-05). Ours would
be a fresh wallet: our estimate may be a little high. Too few to change the plan; collected as more come in.
**Launch hour** was a 5 Dec artefact (the dip was 03–08 IST): without that day 97.3% vs 95.0%. With all three good (ticker ≤ 8, wallet ≥ 1,000 txs, 12–24 IST):
98.3% (178), in-sample, a description, not an estimate.

### 5 Dec: the dip reaches repeat launchers (2026-12-05 11:13 IST, `reports/plan/20261205-1113.md`, `reports/shadow/20261205-1112.md`) `early` facts + estimate
- **The full early facts of `20261204-2150` (03:20–08:20 IST) plus shadow sessions 6–7 give 59 spec launches on 5 Dec: the buying came on 74.6% (44)**.
  The same hour bands on earlier days ran 95.0% (262), so the hours don't explain it.
- **Drift check:**

  | wallets | the buying came | chance |
  |---|---|---|
  | seen on earlier days | 85.7% (30 of 35) | 0.010, low |
  | new that day, first coin only | 68.8% (11 of 16) | 0.002 |

  At 05:34 IST the seen wallets were still 14 of 15. Unlike 3 Dec, it isn't only new launchers: the buyers came less for everyone.
- **Risk k = 3 on 5 Dec (estimate):** 69.5% wins (59), mean +15.5% per SOL; the worst −5.8%, a new low (was −4.9%).
- **Forward test, now 221 coins:**
  - buying 88.7%;
  - a wallet's coin after a win 159 of 164 (97.0%; was 130 of 131);
  - first coins 29 of 41 (70.7%).
- **Bots:** they lost −10.2% on 4 Dec's spec coins, and the buying fell the next day. That fits a game-theory reading: bots that lose on a pattern
  buy it less. A hypothesis only: the bots' 5 Dec return isn't in the table yet, and one day is one day.
- **Live vs facts, 7 sessions (190 spec launches):** they agree except where the live trigger missed buying the facts show (9 of 188). No false fire.

### Correction: the deployer's funding makes no clear difference (2026-12-05 05:50 IST, `reports/plan/20261205-0551.md`) `early` facts + estimate
- **The bug:** early-buyers looked up the deployer's funding only when it had checked some big buyer's funding. Coins with no big buyer had no record
  (209 of 2,467 coins), so most coins nobody bought fell out of every funding row. Their own group, "funding not checked", drew the buying 0 of 10.
- **Fixed:**
  - `early-buyers` now always records the deployer's funding;
  - the new `--deployer-funding` option filled in the 209 (678 public-RPC requests).
- **With every coin's funding checked (buying within 5 s, facts):**

  | spec coins | the buying came |
  |---|---|
  | funded < 1 h before the create | 95.6% (151 of 158) |
  | no SOL in within the hour | 94.9% (371 of 391) |
  | first coins: SOL came in among the last 3 txs | 94.7% (54 of 57) |
  | first coins: no SOL in among the last 3 txs | 90.7% (88 of 97) |

  The 4 Dec figures (99.2% vs 97.0%; first coins 97.7% vs 93.3%) are replaced.
- **Risk k = 3, first coins (estimate):**

  | | wins |
  |---|---|
  | funded among the last 3 txs | 90.0% (60) |
  | not | 87.6% (97) |
  | funded < 1 h before | 89.6% (48; was 93.2% of 44) |
  | **forward test, funded first coins** | **9 of 13**, no better than first coins overall (24 of 33) |

- **Verdict:** at most a small lean with overlapping CIs; no launch rule. Funding the wallet just before launching is harmless but not an edge. The first
  launch stays at ≈ 73% (forward) to ≈ 88–90% (all data).
- **Lesson:** a field that is filled only under some condition is a selection filter. Check how often each split's field is missing, and why.

### Shadow session 6: a weak night (2026-12-05 01:43–04:13 IST; written 05:40 IST, `reports/shadow/20261205-0533.md`, `reports/plan/20261205-0534.md`) facts + estimate
- **The live trigger fired on 18 of 29 spec launches (62%; earlier sessions ~90%).** The 11 misses, checked against the early-buyers facts:
  - **Buying came; the live trigger missed it (3):**
    - CI: the first curve update arrived 3.2 s after the create, together with the dev's sell (slow subscription on the public RPC).
    - FIFI: the dev sold at 0.4 s, and the live trigger stops counting once the dev sells.
    - TUNA: +5.1 pts in the facts but +2.4 live, because linked sellers can't be told apart live.

    None of these would hit our launch (we don't sell before the trigger), except a slow first update like CI's.
  - **No buying (8):**
    - Cancercoin three times from one wallet in 11 minutes, all dead;
    - TUNATESTTOKEN, the same wallet's coin after TUNA;
    - Artex, rope;
    - AI and DINGER (no early facts; live net buying peaked at +1.1 and +2.5 pts). AI had 127 trades in 15 s but no net buying.
- **5 Dec so far (27 coins with facts, all from 00–08 IST): buying 74.1% (20 of 27); risk k = 3 66.7%, mean +14.0% per SOL (estimate).**
  - **The hours don't explain it:** the same bands on earlier days ran 95.4% (174).
  - **Drift check, the same split as 3 Dec's dip:**

    | wallets | the buying came | chance |
    |---|---|---|
    | seen on earlier days | 14 of 15 | 0.44, ok |
    | new that day, all their coins | 6 of 12 | 0.000 |
    | new that day, first coin only | 5 of 8 | 0.010 |

  - Half of the new wallets' misses are repeat dead launches (Cancercoin ×3, TUNATESTTOKEN). The rest (Artex, rope) are single coins that drew nothing.
- **Forward test (coins after the spec was fixed), now 189:**
  - buying 91.0%;
  - risk k = 3 89.4% (estimate);
  - after a win 142 of 144;
  - **wallets' first coins 24 of 33 (72.7%; was 21 of 27).**
  - The series holds. The first launch keeps slipping as new wallets are added, and a launch of ours is a first launch. Honest first-launch number,
    forward: ≈ 73% (CI 59–83%), not the 88–93% of the full sample.
  - A loss still costs at most ~4.9%. Even on this night the mean per launch stayed positive (estimate).
- **Bots' spec return:** no 5 Dec row yet. The bots table counts coins from run files only, and 5 Dec's coins are from the shadow session.
- **Early facts missing for 5 of 29 session coins:** early-buyers saved 24. The 5 without are AI, CLANKER, DINGER, KFC and the third FIFI.

### Shadow session 5 (2026-12-04 22:05 – 12-05 00:35 IST; written 2026-12-05 01:42 IST, `reports/shadow/20261205-0142.md`, `reports/plan/20261205-0142.md`) facts + estimate
- 24 spec launches watched (evening hours), live trigger fired on 21. All 5 sessions: 147 spec launches, live fired 132 (89.8%); live and facts
  disagree on 5 (live missed buying the facts show), never a false fire.
- **4 Dec complete in our data: the buying came on 94.3% (50 of 53); spec devs who sold into it won 20 of 20.** Risk replay k = 3 94.3% (estimate).
- **Forward test (after the spec was fixed), 165 coins: buying 93.3%, risk k = 3 92.7% wins, mean +30.0% per SOL (estimate); a wallet's coin after
  its previous one won: 130 of 131.**

### 4 Dec with today's run (2026-12-04 18:33 IST, `reports/plan/20261204-1831.md`, `reports/early/20261204-1831.md`, `reports/bots/20261204-1831.md`) facts + estimate
- **4 Dec so far: buying 90.9% (30 of 33); drift check: all ok (0.116), seen wallets 27 of 28, new wallets 3 of 5 (chance 0.029, "low: watch").**
  The two misses on new wallets are one wallet: created 2 minutes before its first create (2 txs), it launched 17 coins in an hour (schroDOGE three
  times, JENSENAURA twice, Nabi twice, …), all dead. A spam launcher, not a shift in the market: the other new wallets' coins drew buying 3 of 3.
- **Is a fresh wallet penalised? No, once matched (facts, each wallet's first 2–5 SOL coin):** raw, fresh wallets (< 10 txs before) look worse
  (Axiom 84.0% of 25 vs 93.4% of 136 for 100+ txs). But among wallets with 1–2 coins in our runs (one-off launchers, like ours): **Axiom fresh 87.5%
  (21 of 24) = used 87.5% (21 of 24)**; all tools 70.0% vs 73.1%. The used wallets' edge is the serial launchers' track record (94.6% of 112), i.e.
  the series effect, not the wallet's age. A fresh wallet is fine; what a first launch lacks is a record.
- Forward test (coins after the spec was fixed), now 142: buying 93.0%, risk k = 3 92.3% (estimate); after a win 116 of 117; wallets' first coins 14 of 19.
- Bots' spec return by day has no 4 Dec row yet (the bot pairs come with the next bots fetch).
- **With today's ledger (22:00 IST, `reports/deployers/20261204-2200.md`, `reports/plan/20261204-2200.md`, facts):** 11 ledgers; plain SOL 2–5 SOL real devs
  won 81.2% of 1,875 closed launches (78.0% without co-buyers; was 81.0% / 77.8%): stable. Spec devs who sold into the buying won 342 of 343;
  on 4 Dec 20 of 20.

### Shadow session 4 + the plan reads shadow sessions (2026-12-04 17:19 IST, `reports/shadow/20261204-1717.md`, `reports/plan/20261204-1719.md`) facts + estimate
- **Session 4 (14:20–16:50 IST, public RPC):** 20 spec launches watched, the live trigger fired on 18. All 4 sessions joined with the facts: 123 spec
  launches, live trigger 111 fired, facts agree on 120 of 123 (live missed 3 the facts fired on; 0 false fires).
- **`npm run plan` now reads `data/shadow/` too:** session coins had early facts but were in no run file, so they were left out (no launch tool, no
  curve params). Now the session gives the URI and the nearest earlier run gives the params. 489 spec coins (was 435).
- **4 Dec (first day in the data, 20 coins from session 4): buying 95.0% (19 of 20); drift check ok** (seen wallets 16 of 17, new wallets 3 of 3).
  3 Dec's dip stays a 3 Dec thing so far (with the session coins added: 93.5% of 107).
- **Forward test (coins after the spec was fixed), now 129: buying 93.8%, risk k = 3 93.0% wins (estimate), mean +31.5% per SOL; a wallet's coin after
  its previous one won 99.1% (105 of 106); a wallet's first coin 14 of 18 (77.8%).** The first launch of a wallet stays the weak point out of sample.

### A series from one wallet: ≈ 97% of launches won if the wallet is retired after its first loss (2026-12-04 15:04 IST, `npm run plan` → Risk groups, `reports/plan/20261204-1504.md`) estimate built from facts
The risk replay (k = 3) by a wallet's place in its own series, conditioned the way our policy would be (keep the wallet only while it wins here):

| launch | wins | mean per SOL |
|---|---|---|
| the wallet's 1st spec coin in our data | 91.8% (123 of 134) | +27.0% |
| its 2nd, after the 1st won | **95.8% (68 of 71)** | +35.3% |
| its 3rd–5th, after every earlier one won | **99.0% (96 of 97)** | +35.0% |
| any coin after the previous one won / lost | 98.3% (288) / 46.2% (13) | +32.0% / +7.0% |

- **Policy: one wallet launches up to 5 times, retired at its first loss, then a fresh wallet.** Expected per wallet: 4.53 launches, 4.38 wins →
  **≈ 96.8% of launches won** (estimate, from the rows above). A loss stays capped at ~5%.
- **Caveats:** in-sample; the real deployers chose to continue (maybe because they saw strong buying, not only a win), which our policy can't copy
  exactly; their wallets are repeat launchers. The forward rows (after the spec was fixed) only hold 10 first coins (7 won) so far.
- **The selection caveat, tested (15:05 IST, scratch replay):** of 119 wallets whose first coin won (≥ 6 h of data after it), 69 launched again (their first
  win median +28.6%) and 50 didn't (+18.8%): continuers had bigger first wins. But the 2nd coin won regardless of the first win's size: < +15% → 12 of 12,
  +15–30% → 23 of 24, ≥ +30% → 32 of 33. So "continue after any win" doesn't lean on big first wins. Unknown: how the 50 that stopped would have done.
  The 2nd launch came a median 22 minutes after the first (10th–90th pct 1 min – 2 days).
- **Out of sample (15:15 IST, `reports/plan/20261204-1515.md`, estimate): on coins created after the spec was fixed, a wallet's coin after its previous spec coin won
  won 98.4% (60 of 61; in-sample 98.3%).** The series effect holds forward; the first launch (7 of 10 forward) is the open part.
- **A fresh wallet like ours is rare in the data (15:17 IST, facts):** spec launches come almost only from used wallets: 430 of 435 had ≥ 100
  transactions before the create (most ≥ 1,000; Axiom users trade from the same wallet). The 5 from wallets with < 100 txs drew the buying 5 of 5;
  wallets < 24 h old 32 of 32; Axiom non-round launches: < 100 txs 85.7% (21) vs 79.2% (53). No sign on Axiom that bots penalise a fresh wallet, but
  the evidence for exactly our case is thin (5 coins). On other tools it's mixed (pump.fun site, round: < 100 txs 6 of 13 vs 12 of 14; other hosts
  < 100 txs worse, IPFS hosts better). The first-coin misses (7 of 134) were all from old, heavy wallets (112 h – 2 years, 600–3,000+ txs).
  To watch: our own first launches are the test; a fresh wallet that also trades a little before launching would look like the data's wallets.
- **How long a series (15:12 IST, scratch replay, estimate):** a wallet's n-th spec coin when all earlier ones won: 1st 91.0% (134), 2nd 95.8% (71),
  3rd–5th 99.0% (97), 6th–10th 98.5% (66), 11th–20th 20 of 20. Share of launches won with a cap per wallet (a fresh wallet after a loss): cap 1 91.0%,
  3 95.1%, 5 96.6%, **10 97.5%** (8.6 launches per wallet), 20 98.7% (thin beyond 10). The first launch is the risky one; a longer series spreads it.
- **Bankroll with the series policy (15:08 IST; cap 10 from 15:13 IST: 20 launches median +30.7, 5th pct +22.5 SOL, `reports/plan/20261204-1508.md`, estimate):** 20 launches of 5 SOL: median +30.2 SOL, 5th pct +22.2 SOL (independent
  launches: +29.6 / +20.7); 50 launches: +76.2 / +63.1 SOL; ending below the start ~0% either way.
- **Creator fees counted (15:11 IST, `reports/plan/20261204-1511.md`, estimate):** ours to claim (our buy and sell, the others' trades before our sell; ~0.047 SOL per
  launch): k = 3 94.9% wins (was 94.7%), mean +30.9% per SOL (+29.7%), worst −4.2% (−4.8%). Small; the tables keep them out unless labelled.

### Forward test: coins created after the spec was fixed (2026-12-04 15:01 IST, `npm run plan` rows "forward test", `reports/plan/20261204-1501.md`) facts + estimate
The spec (Axiom, round 2–5 SOL, +3 pts within 5 s, else sell at 5 s) was fixed at 2026-12-02 22:12 IST; coins created after it are out of sample for
every choice in it. So far 75 coins (all on 2026-12-03):
- **The buying came 92.0% (69 of 75); devs who sold into it won 46 of 46** (facts). **Risk replay, k = 3: 90.7% wins (68 of 75), mean +30.2% per SOL,
  worst −4.8%** (estimate). In-sample it was 94–95%: the forward number is lower, within the drift seen on 3 Dec (new wallets).
- **The wallet's first spec coin: 7 of 10 (70%)** (estimate; too few to read much into, but it is the row closest to ours). The forward rows grow with
  every run: they are the number to quote once they hold ~100 coins.

### Tested, no gain: a trigger that needs several buyers (2026-12-04 14:58 IST, scratch replay, estimate)
Fired triggers carried by one net buyer won 85.7% in the replay (18 of 21) vs 98.9% with 2+ (393 of 398), and a top buyer holding ≥ 80% of the net 88.9%
(27). But replaying "+3 pts **and** ≥ 2 net-buying wallets within 5 s" on all 435 coins gives the same 94.5% (411; earlier half 95.9%, later 93.1%) as
the plain trigger: the one-buyer losers just move to a later trigger or the 5 s sell with about the same loss. ≥ 3 buyers: 94.0%. The trigger stays.
Losses at k = 3 are 1.5–5% of the dev buy whether the trigger fired or not.
- **No "market heat" timing rule either (14:59 IST, facts):** after another wallet's spec launch drew no buying, the next one drew it 16 of 16; with all other
  wallets' launches in the last hour drawing it 97.4% (229) vs some missing 94.9% (196); < 3 / 3–7 / 8+ spec launches in the last hour 100% / 96.8% /
  95.9%. A miss belongs to the wallet, not to the moment (as in "One wallet, many launches"); no reason to wait for a "good" moment.
- **Metadata choices (14:59 IST, facts, 360 spec coins with metadata):** nearly all link a tweet (344; Axiom's launch-from-tweet flow): 96.2%. **A lean:
  tickers of 9+ characters drew the buying 86.1% (31 of 36) vs 98.3% (5–8) and 95.8% (≤ 4)**, in both halves (earlier 94.4% vs 97.5%, later 77.8% vs
  96.9%); the 5 misses are 4 wallets. Small, but free: keep the ticker ≤ 8 characters. A description < 40 characters 97.8% vs empty 91.7% (84; mostly
  one wallet). Website, name = ticker: no difference.

### The game: bots lose on launches like ours, but break even on the spec as a whole (2026-12-04 14:53 IST; tracked in `npm run bots` from 14:57 IST, `reports/bots/20261204-1457.md`) facts + estimate
Settled bot positions (the bot bought and sold everything) on spec coins without a linked buyer: 415 coins, 5,429 positions.
- **Bots' total return on the spec: +0.7%** (win rate 36%: many small losses, a few large wins). By IST day: 30 Nov −0.1%, 1 Dec −4.9%, 2 Dec +1.2%, 3 Dec +3.5%.
- **Where the dev sold within 3 slots of the trigger (our plan): bots −4.7%** (345 positions); dev's first sell 6–12 slots after the create −1.4%,
  13–25 slots +3.3%, later +1.8%. Our plan is the bots' worst case, as expected: we sell into them before they sell.
- **How much of it the bots can absorb (estimate, a mix calculation):** fast dumps hold ~6% of the bots' positions now; at −4.7% there vs ~+1.1% elsewhere,
  the bots' return on the spec would reach 0 at roughly 19%. Below that, buying round Axiom launches still pays them on average, and they can't tell a
  fast dumper apart beforehand (no reputation effect: "One wallet, many launches"). So a few launches of ours don't threaten the edge; the plan
  spreading widely would. The drift check and the bots' return by day are the signals to watch.
- **The buying isn't concentrated (15:09 IST, facts, 419 fired spec coins):** 542 wallets bought up to the trigger; the largest supplied 3.0% of that SOL,
  the top 10 16.2%, the top 50 43.1%; no wallet was in even 20% of the fired coins; grouped by last funder the top 5 hold 11.1%. Removing the top 1 / 5 /
  10 wallets altogether, the trigger still fires on 96.3% / 96.1% / 93.8% (from 96.3%). No single bot or operator carries the edge; it would take
  a broad change in how bots treat these launches.

### The sell's overhead is a router fee, not the price of speed: sell straight to Pump (2026-12-04 14:41 IST, `npm run plan` → Risk, `reports/plan/20261204-1441.md`) facts + estimate
- **Where the ~1.2% overhead is paid (facts, 91 clean closed spec launches' transactions):** the create + buy tx 0.9% of its SOL (create rent included),
  each sell **1.4%** of its SOL (396 sells; only 5 sent straight to Pump, the rest through router programs). Over all spec dev txs (scratch, 5,809 sells):
  1.44% via the most used router, 1.14% via the second.
- **What it is (3 sample sells fetched):** a router sell paid one wallet 1.28% (or 0.66%) of the sell beyond Pump's own fees, plus tips of 0.002–0.025
  SOL; the direct Pump sell paid Pump's fees and a 0.00002 SOL tx fee, nothing else. So most of it is the trading tool's fee; the tip is the small part.
- **Scenario (estimate; the tip is assumed 0.01 SOL, `--tip`):** our sell straight to Pump, k = 3: wins 94.9% (was 94.7%), **mean +31.3% per SOL (was
  +29.7%)**, **worst −3.7% (was −4.8%)**, +0.08 SOL per 5 SOL launch. Launch from Axiom (the buyers come there), sell with your own direct Pump sell
  (`token-launch`) and a tip. Whether a direct sell lands within ~3 slots as reliably is not measured here.
- **Caveat ({T} IST, facts): the fast sells all went through the fee-taking router.** Real devs' first sells after the trigger, by how they were sent:
  the most used router 231 (median 8 slots after the trigger, 16% within 3), the second 175 (median 15, none within 3), straight to Pump 2 (5 slots).
  Of the 79 sells that landed within 5 slots, 76 used the first router. So "~1 s is achievable" is shown only through it; a direct sell's landing speed
  is unproven. Trade-off (estimate): the router at k = 3 is 94.7% / +29.7%; a direct sell that lands at k = 5 instead would be ~93.8% wins with the
  higher mean and the smaller worst case. **Recommendation: the first live launches sell through the fast router; test a direct sell with a tip separately
  (e.g. on the loss case, where speed doesn't matter).**
- **Speed wasn't bought with fees (14:52 IST, facts):** within the most used router, sells that landed ≤ 3 slots after the trigger (37) paid the same as
  those landing 4–7 (69), 8–15 (75) or 16+ slots (50): tx fee median 0.00011 SOL (≈ 0.0001 priority) in every group, router fee + tips 1.32–1.42% of the
  sell (median 0.020–0.025 SOL). So landing fast came from when the sell was sent, not from paying more; our measured detection (~0.3 s after the
  create) is the part that decides it. The second router never landed within 3 slots (0 of 175) at a lower tx fee (0.00002 SOL).

### How the deployer wallet got its SOL: topped up just before launching leans better (**superseded 2026-12-05 05:50 IST: a selection artefact, see "Correction: the deployer's funding"**) (2026-12-04 14:29 IST, `npm run plan` group rows, `reports/plan/20261204-1429.md`) `early` facts
early-buyers looks at each deployer's newest 3 transactions before its buy for an incoming SOL transfer (the sender signed and paid it).
- **Funded < 1 h before the create: buying 99.2% (124 of 125), devs who sold into it 94 of 94**; no SOL in within the hour (none of its last transactions,
  or older): 97.0% (295 of 304). Every coin nobody bought (16) came from a wallet with no SOL in within the hour; 15 of them from wallets whose last
  transactions were their own (active trading wallets, 2,300–3,000+ transactions).
- **Per wallet it shrinks to a lean:** first coins 97.7% (43 of 44) vs 93.3% (84 of 90); each wallet counted once 98.5% (66) vs 94.2% (115); CIs overlap.
  Both groups are mostly heavily used wallets (90% vs 94% with 3,000+ transactions): "topped up for the launch", not "a brand-new wallet".
- One funder topped up 15 of these deployer wallets (24 coins, all drew the buying): a shared funding source, not a link to the buyers.
- **For our launch (a fresh wallet funded right before it):** closest to the "funded < 1 h before" row. It costs nothing, so fund the launch wallet just
  before launching. Not proof of cause: wallets funded per launch may simply be launch-dedicated wallets of better launchers.
- **Risk replay by these groups (14:31 IST, `reports/plan/20261204-1431.md`, estimate, k = 3):** the wallet's first spec coin in our data 91.8% (134),
  funded < 1 h before 97.6% (125), both 93.2% (44; mean +30.7% per SOL); vs later-half new wallets 83.7% (86), one-off 87.5% (56).
  So **ours ≈ 84–93%** depending on the comparison group (estimate); the worst launch stays −4.8%.

### One wallet, many launches: the buyers don't learn; a wallet's coins go as its first did (2026-12-04 14:24 IST, `npm run plan` → "One wallet, many launches", `reports/plan/20261204-1424.md`) `early` facts
Each wallet's spec coins in create order (435 coins without a linked buyer, 139 wallets):

| the coin is the wallet's … | the buying comes |
|---|---|
| 1st spec coin in our data (like ours) | 94.7% (124 of 131) |
| 2nd / 3rd–5th / 6th or later | 95.9% / 96.4% / 98.3% |
| previous coin: the buying came | **99.0% (291 of 294)** |
| previous coin: it didn't | **40.0% (4 of 10)** |
| previous coin: its dev sold within ~2 s | **100.0% (57 of 57)** |
| previous coin: its dev sold later | 96.4% (238 of 247) |

- **No penalty for dumping fast:** wallets whose devs sold within ~2 s, coin after coin (up to every coin of one wallet), kept drawing the buying. The
  buyers don't learn to avoid a fast seller, so our plan doesn't wear out a wallet by itself (later coins are survivors, so this is no proof it never will).
- **A wallet's coins go as its previous one did:** a miss is mostly a "dead" wallet (one missed 5 of 6, another 3 of 3), not bad luck. **Rule (from facts):
  one fresh wallet per series; keep it while its coins draw the buying, retire it after its first miss.** A miss costs ~4.8% (the risk table).
- **3 Dec's dip is the wallets, not the market:** wallets seen on earlier days drew the buying on 98.0% (48 of 49) of their 3 Dec coins (95.9% before);
  wallets new that day 79.2% (19 of 24), 3 of the 5 misses one wallet. Each wallet's first coin by day: 96.3%, 100%, 94.2%, 80.0% (8 of 10: noise so far).
- **Metadata doesn't explain the dead coins** (333 more coins' metadata fetched): with/without twitter 96.0% / 100% (11), website 96.5% / 95.6%, a
  description 97.5% / 91.7% (84; 5 of its 7 misses are one wallet), image host Axiom's CDN 96.6%. What makes a wallet dead is still unknown.
- **For our estimate:** the first launch ≈ the first-coin row (94.7% buying; risk for new wallets 83.7–87.5%); later launches from a wallet whose first
  drew the buying ≈ 99% (estimate from these facts).

### Shadow session 2, both sessions joined, and the 09:01 IST run added (2026-12-03 15:25 IST, `reports/shadow/20261203-1525.md`, `reports/plan/20261203-1525.md`) facts + estimate
- **Shadow, 2 sessions (facts about our own view; 66 spec launches, 280 minutes, public RPC):** trigger fired on 59 (89.4%; 90% CI 82–94%) at slot +2
  (+0.4 s), its update seen 202 ms after its slot (p90 335, max 428). The live curve held ≥ +2 pts at the trigger + 0.4 / 1 / 2 s on **59 of 59** (lowest +2.4 pts).
- **Joined with the facts (66 of 66 covered):** live and fact triggers agree on **65 of 66** (59 both, 6 neither). The one difference is by design: the
  real dev sold at slot +7 before anyone bought, and the live trigger stops counting once the real dev has sold (the world has diverged from ours); the
  facts, with the dev replaced, saw +3.8 pts at 3 s. The facts' unlinked buying at the live trigger + 0.4 / 1 / 2 s: ≥ +2 pts on 59 / 59 / 58 of 59.
- **Session 2 had half the spec launches per hour** (22 in 150 min vs 44 in 130 min in the morning).
- **Plan with the 09:01 IST collect run's early facts and both sessions' coins** (433 spec coins, 412 without a linked buyer; its ledger was still running,
  so 2026-12-03 has no "devs who did it" yet): the buying comes 96.4% (397 of 412); later half 94.7%; wallets not seen in the earlier half 85.7% (77).
- **Today (2026-12-03 IST) the buying came on 90.0% (45 of 50; 90% CI 81–95%)** vs 96–100% on earlier days. The 5 misses come from 3 wallets, 3 of them from
  one wallet whose 5.00 SOL coins nobody bought (0 of 3, all in session 1). Within the CI of the earlier days; a drift to watch, not a change yet.
- **Risk (estimate from facts, 412 coins):** landing 3 slots after the trigger: **94.4% wins** (389 of 412; was 95.3% of 362), mean +29.7% per SOL, worst −4.9%;
  fired on buys in the create's own slot 98.7% (374) vs later slot 87.0% (23); later half 92.7%; **one-off wallets 86.4% (51 of 59; was 89.8%)**: the set
  of one-off wallets changed as the new data saw some of them again. The replay still reproduces every real dev sell (1,614 sells, error 0.000%).
  Bankroll, 20 × 5 SOL: median +29.3 SOL, stressed (buying at the one-off lower bound 83.6%) +24.3 SOL; ending below the start ~0% in both.
- **So ours ≈ 86–92%** (one-off wallets, the closest to us; estimate). The loss per launch stays capped at ~5%.
- **17:14 IST, with the 09:01 IST run's ledger** (`reports/plan/20261203-1714.md`): devs who sold into the buying won 305 of 306 (99.7%); today's
  27 of 27 (mean +74.8% per SOL). So today's lower rate is the buying coming less often, not sellers losing. Risk unchanged (k = 3 94.4%, worst −4.8%).

### Risk: a launch of ours loses at most ~5%, wins a mean ~+30% (2026-12-03 14:17 IST, `npm run plan` → "Risk", `reports/plan/20261203-1417.md`) estimate built from `early` + `ledger` facts
Our launch replayed on each of the 362 spec coins without a linked buyer: our dev takes the real dev's place (its create-tx buy, same tokens and cost),
the other wallets' trades stay as they were (up to our sell these are the trades they really made after the same create and buy), and we sell the
whole bag k slots after the trigger slot, or at 5 s if it didn't fire, at the worse of landing first or last in that slot. Exact curve math.
- **The replay is exact:** every real dev sell in the window (1,430 sells, 363 coins), priced from the curve state rebuilt from all earlier trades,
  matches what it returned (error 0.000% per SOL). So the only modelling assumption left is the landing slot.
- **Launch overhead (facts, 108 clean closed spec launches):** median 0.10 SOL per launch beyond the Pump trades. It scales with the SOL traded: **≈ 1.2% of
  buy + sells**, ~0 fixed (rent and transaction fees are ~0.02 and ~0.0004 SOL). That's a platform fee, most likely the launch tool's (inferred, not
  confirmed). Charged at the median rate. The creator fees we could claim (~0.047 SOL per launch) are not counted.

| sell lands after the trigger slot | wins | mean per SOL | median | 5th pct | worst | mean when losing |
|---|---|---|---|---|---|---|
| 1 slot (~0.4 s) | 96.1% (348 of 362) | +27.6% | +22.3% | +0.5% | −4.9% | −3.8% |
| 3 slots (~1.2 s) | 95.3% (345 of 362) | +29.6% | +23.0% | +0.1% | −4.9% | −3.8% |
| 5 slots (~2.0 s) | 94.2% | +30.3% | +23.3% | −1.1% | −4.9% | −3.7% |
| 8 slots (~3.2 s) | 92.8% | +32.8% | +23.0% | −2.9% | −4.9% | −3.6% |

- **The loss is capped:** as the first buyer we hold every token; others can only sell what they bought, so with nobody buying we get our SOL back minus
  fees. Worst replayed launch −4.9% of the dev buy; mean loss −3.8%. A 5.00 SOL launch makes a mean +1.61 SOL (k = 3).
- **By group (k = 3):** trigger fired 98.0% (352); **fired on buys in the create's own slot 98.8% (333) vs in a later slot 84.2% (19)**; didn't fire 0 of 10
  (−4.3% each); later half 94.5%; **one-off wallets 89.8% (53 of 59; mean +21%)**, the closest to us and in line with the ≈ 89–92% estimate.
- **The 7 fired-but-lost:** 4 fired on 3–4 wallets buying in the create's slot that sold it all 1–3 slots later (sniper flips; 5 of the 7 are repeat
  launchers, possibly their own unlinked wallets); 3 fired at barely +3 pts and the buying stalled (−0.1% to −2%).
- **Execution (facts, real devs):** another wallet's sell landed ahead of the dev's first sell in the same slot 8.7% (13.5% for sells within 5 slots of the
  trigger; included in the replay through the worse-of-slot rule); sandwiches 0 of 334; a failed dev-paid tx before the first sell 2.0% (7 of 346), and
  the sell still landed within ~1 s of it.
- **Bankroll (estimate, launches independent):** 20 launches of 5 SOL: median +29 SOL, 5th pct +21 SOL, chance of ending below the start ~0%; **stressed**
  (buying comes at the one-off wallets' lower bound 85.7%, every sell 5 slots late, overhead at its 90th pct): median +25 SOL, 5th pct +16 SOL,
  worst drawdown (95th pct) 0.6 SOL.
- **The real risk is the edge going away, not one launch:** if the buying stopped coming altogether, each launch costs ~4.3%, i.e. 20 launches of 5 SOL
  lose ~4.3 SOL. The per-IST-day rows and daily shadow sessions are the alarm. Still assumed: send-to-land time (k), and that our launch draws the same
  buyers as the sample (one-off row: 89.8%).

### Shadow mode, first session: our trigger fires ~0.5 s after the create and matches the facts 44 of 44 (2026-12-03 11:57 IST, joined 12:24 IST, session `shadow/20261203-0410`, `reports/shadow/20261203-1158.md`) facts about our own view
130 minutes live (09:40–11:50 IST), read-only, public RPC (`api.mainnet-beta.solana.com`), `processed`, 0 websocket gaps: 2,758 creates, **44 spec launches**
(Axiom, round 2–5 SOL, no bundle) watched for 15 s each. Lags are measured from when this machine first saw each slot (the node's view):

| what | median / 90th pct / max after its slot |
|---|---|
| the create | 214 / 393 / 600 ms |
| each curve-account update | 181 / 382 / 1,100 ms (1,050 updates) |
| each trade's logs | 192 / 400 / 1,124 ms (2,612 trades) |
| the update that fired the trigger | 206 / 346 / 428 ms (39) |

- **The trigger fired on 39 of 44 (88.6%; 90% CI 78–94%)** at slot +1 after the create (median; +0.3 s), at +21.9 pts: the buying comes in the
  first slot or two, far above +3 pts. So **we see the trigger ~0.5 s after the create**; what's left of the reaction is the sell's send-to-land time
  (not measured: this repo never sends; ~1–3 slots is what the 11% of real devs who land within 3 slots achieve).
- **The live curve after the trigger** (the session's own account updates; the real dev's sells added back, since ours replaces it; linked buyers
  included): others' net buying still ≥ +2 pts at the trigger + 0.4 s, 1 s and 2 s on **39 of 39** (median +22 pts; lowest +6.8 / +4.6 / +2.4).
- The 5 that didn't fire: 3 are one deployer wallet's 5.00 SOL coins nobody bought (≤ +0.3 pts at 15 s); the sell-at-5 s rule covers them.
- **The sample is repeat launchers:** 17 deployer wallets, 6 of them launched 3 or more (31 of 44 coins; two wallets 8 each). Not the one-off launch we'd be.
- Real devs' first sell arrived +2.7 s after the create (median; 10th–90th pct 1.7–6.5 s); 43 of 44 sold within 15 s.
- **For the estimate:** the "1–2 s reaction" was ~0.5 s detection (measured) + send-to-land (assumed). With 1–3 slots to land, the "3 slots: 98.6%"
  row below applies (~1 pt below an instant sell), so **ours ≈ 90–92% stands** (estimate). The fire rate here (88.6%) is under the facts' 96.9%; 44 coins
  is a small sample (CIs overlap).
- **Joined with the facts (12:24 IST, `reports/shadow/20261203-1224.md`; early-buyers on the session file, linked buyers labelled):** live and fact
  triggers **agree on 44 of 44** (39 fired on both, 5 on neither; no live fire carried by linked buyers). The facts' unlinked net buying at the live
  trigger + 0.4 / 1 / 2 s: still ≥ +2 pts on **39 / 39 / 38 of 39** (median +17.6 / +17.3 / +21.5 pts). So the live trigger, read from the curve
  account alone, is a faithful stand-in for the fact-based one on this sample.

### Reaction in slots, and how fast real devs' sells land (2026-12-03 09:54 IST, `npm run plan` → "Reaction in slots", `reports/plan/20261203-0954.md`) `early` + `ledger` facts
Block times are whole seconds; each trade's slot (~0.4 s) times the first second properly. Axiom round 2–5 SOL coins where the trigger fired (352):

| sell lands after the trigger slot | still ≥ +2 pts | below +0.5 pts |
|---|---|---|
| 1 slot (~0.4 s) | 99.4% | 0.6% |
| 3 (~1.2 s) | 98.6% | 1.1% |
| 5 (~2.0 s) | 98.0% | 1.4% |
| 13 (~5 s) | 95.9% | 3.2% |
| 25 (~10 s) | 94.5% | 4.5% |

Real devs (closed, one buy, no co-buyers, no linked buyer) by when their first sell landed after the trigger slot, counting only sells after the
buying in trade order: 0–3 slots won 31 of 31 (median +25% per SOL), 4–7 slots 65 of 66 (+28%), 8–12 slots 83 of 83 (+36%), 13–25 slots 100 of 100 (+42%).
- **~1 s is achievable:** 11% of these devs' sells landed within 3 slots of the trigger, 23% within 5. Other people already do it live.
- **Sell only after seeing the buying:** 11 sells landed in the trigger's slot *before* the buys that crossed it (trade order); they won 1. A sell sent on
  seeing the trigger lands in a later slot, so this can't happen to ours; a pre-sent or timed sell could.
- **Speed vs size:** selling at ~5 s instead of ~1 s gains median result (+42% vs +25% per SOL, devs who chose to wait) but the buying is gone
  more often by then (95.9% vs 98.6% still ≥ +2 pts). For the win-rate goal: sell at the first slot after seeing the trigger.
- The earlier per-second table (1 s: 97.7%) was pessimistic by up to ~1 pt; with a ~1 s reaction the "less ~1.5 pts" in our estimate is ~1 pt,
  so **ours ≈ 90–92%** (estimate; the reaction itself is being measured, shadow mode).

### Fourth run of early buyers: the spec holds (2026-12-03 02:44 IST, `reports/plan/20261203-0243.md`) `early` + `ledger` facts
Run `20261202-1351` (19:21 IST, 1 s / 5 s lanes) added 57 spec launches (381 from 129 wallets) and its ledger 48 devs who sold into the buying: all 48 won.

| | before (00:09 IST) | now |
|---|---|---|
| the buying comes (all) | 96.4% | 97.2% (352 of 362) |
| later half: buying / devs who did it won | 95.4% / 100% | 96.1% / **100% (142 of 142)** |
| each wallet counted once (estimate) | 94.2% | 95.3%; wallets resampled 90%: 94.8–99.0% |
| one-off launchers (like ours) | 91.2% (57) | 93.2% (59) |
| deployer's first coin in our data | 92.1% (42) | 92.3% (43) |
| dev buy 3.00 / 4.00 / 5.00 SOL: buying comes | — | 95.9% (195) / 100% (43) / 98.4% (124) |
| reaction: still ≥ +2 pts 1 s / 2 s after the trigger | 97.3% / 96.0% | 97.7% / 96.6% |
| trigger didn't come by 5 s: came by 10 s | 0 of 10 | 0 of 10 (real devs: mean −8.2% per SOL) |

- The out-of-sample trigger grid again keeps +3 pts within 5 s (later half 96.1%; the earlier-half pick +3 within 15 s scores 95.7%).
- `launch-rules` (real devs' own selling, chosen on the earlier half): the top rule is now **dev buy 3.5–5 SOL + Axiom**, 93.9% on the later half (131),
  90.6% for new deployers: the same direction as the 5.00 SOL default, from a different measure.
- Wallet-age rows stay small (65 launches with an age): "30 days or older" 88.0% (50) is the lowest row, under 20 for the others: noise for now.
- **For our launch: ≈ 91–92%** (one-off 93.2%, less ~1.5 pts for a 1–2 s reaction; estimate). The scheduled agent's write-up of the same run (above,
  09:10 IST) adds a stricter proxy, later-half wallets never seen in the earlier half: 90.9% (77), so **≈ 89–92%** across the two. The 1–2 s reaction is
  itself an assumption, now being measured (shadow mode, `reports/shadow/`). Not 100%: the misses are launches the buyers ignore.

### Reaction time: the sell must land within ~1 s of the trigger (2026-12-02 23:44 IST, `npm run plan` → "Reaction time") `early` facts
Axiom round 2–5 SOL coins where unlinked net buying reached +3 pts within 5 s (297): the others' net buying 0–10 s after the trigger, i.e. what a sell
landing that late would sell into. The buying overshoots (median **+15.6 pts** at the trigger's second), but a few coins collapse within seconds.

| sell lands after the trigger | 0 s | 1 s | 2 s | 3 s | 5 s | 10 s |
|---|---|---|---|---|---|---|
| others' net still ≥ +2 pts | 99.0% | 97.3% | 96.0% | 95.6% | 94.9% | 92.6% (272) |
| below +0.5 pts (a loss) | 1.0% | 2.0% | 3.4% | 3.4% | 4.4% | 5.1% |

Each second costs ~1 point of win rate. Combined with "the buying comes" (96.7%), a 1–2 s reaction gives ≈ **93–94%** (estimate), not the 96% that
assumes an instant sell. The real devs who followed the plan (99.6%) already include their own reaction time. **For `token-launch`:** detect the trigger
from the websocket (trades in logs) and send a pre-built sell at once; every second matters more than the exact trigger level.

**Can the trigger filter out the fast collapses?** (23:47 IST, trade-level test; facts, then a rule picked on the earlier half and scored on the later half;
282 coins covering 10 s). The collapses are concentrated: when 1–2 wallets made the buying, 13% fall below +2 pts within 2 s, vs 2.7% with ≥ 3. But
**waiting for more buyers costs more than it saves:** "good" = the trigger fired within 5 s and others' net is still ≥ +2 pts when the sell lands.

| trigger (reaction 1 s) | earlier half | later half |
|---|---|---|
| +3 pts, any buyers (the spec) | 94.3% | 92.9% |
| +2 pts, any buyers | 94.3% | 93.6% |
| +3 pts & ≥ 2 buyers | 92.9% | 92.9% |
| +3 pts & ≥ 3 buyers | 92.2% | 90.1% |
| +8 pts | 88.7% | 89.4% |

With a 2 s reaction every row is ~1.4 pts lower (spec 92.2% overall). The spec stays: fire at the first trade crossing +2–3 pts, and be fast.
End to end from these facts: **≈ 93.6% with a 1 s reaction, 92.2% with 2 s** (an estimate: it treats "≥ +2 pts at the sell" as a win, as 97–99% of
real devs who sold there won).

### Refresh 2026-12-02 20:50 IST: the 13:54 IST run's ledger and early buyers added (`reports/plan/20261202-2050.md`) `ledger` `early`
7 ledgers, 1,632 early coins, 324 coins of the spec. **The plan holds:** buying comes 96.7% (307), plan followers won 99.6% (230 of 231), estimate 96.3%;
later half 95.4% / 100% (113 of 113); 2026-12-02 (IST) 95.0% / 100% (105). A deployer's first coin 90.2% (35). Top launch rule out of sample:
"3.5–5 SOL + Axiom" 92.9% of later launches (113), 90.2% for new deployers (`reports/launch-rules/20261202-2050.md`). Model AUC 0.874.

### The launch tool: Axiom launches win, the pump.fun site's don't (2026-12-02 19:57 IST, `reports/launch-rules/20261202-1957.md`, `reports/launch-model/20261202-1955.md`) `ledger` `early`
Facts. The metadata URI's host tells which tool launched a coin (recorded since 2026-11-29 15:02 UTC): `j7m.io` = **Axiom** (its JSON's images sit on
Axiom's CDN), `ipfs.io` = pump.fun's own site upload (also GMGN-launched coins), `meta.uxento.io` = Uxento. Closed 2–5 SOL launches, no co-buyers:

| launch tool | round amount (x.00) | other amounts | unlinked +2 pts within 10 s: round / other |
|---|---|---|---|
| **Axiom** | **91.7%** (300) | 81.6% (103) | **97.1%** (276) / 90.2% (92) |
| pump.fun site | 56.0% (25) | 62.4% (178) | 72.0% (25) / 63.0% (200) |
| Uxento | – | 82.8% (58) | – / 96.6% (58) |

- 168 of the 188 exactly-3.00-SOL launches came through Axiom (3.00 SOL 91.1%, 4.00 100% of 34, 5.00 89.8% of 98). **The "round amount" edge is mostly
  an Axiom edge** (round amounts are Axiom's quick-buy presets); on Axiom, round adds ~10 points; on the pump.fun site, round doesn't help (25 launches).
- Out of sample (launch rules, earlier half → later half): "2.5–5 SOL + Axiom" **90.8%** of later launches (262), **87.1% for deployers not seen before**;
  "3.5–5 SOL + Axiom" 93.3% (105). The launch model with the tool: AUC 0.876 out of sample (was 0.855); 3.00 SOL via Axiom 92.6%, via the pump.fun
  site 85.7% (model estimates; the model smooths the small pump.fun-site round group).
- **Not the socials:** metadata fetched for 1,034 of 1,178 2–5 SOL coins (`npm run metadata`): Axiom launches win ~89% with a tweet link (293) or
  without (8 of 8); pump.fun-site launches with a tweet link 65% (120). Telegram, website and description make no consistent difference.
- **Not visible in the transaction:** Axiom's create txs call only the Pump program, like the site's; they cost ~0.013 SOL more (median 0.021 vs
  0.008 SOL beyond the dev buy). Why Axiom launches draw buyers (Axiom's own traders, or bots that watch Axiom launches) isn't known.
- **The plan, measured on Axiom launches (facts, 20:00 IST):** Axiom round 2–5 SOL, closed, one buy, no linked early buyer: 91.9% (273). Of them, devs
  who sold into **≥ 3 pts** of others' net buying within 5 s: **99.5% (213 of 214)**, mean result +49%; ≥ 2 pts within 5 s 98.1% (216); sold before
  2 pts 7.7% (13), mean −2.6%. Unlinked buying reached +3 pts within 5 s on **96.4%** of Axiom round launches (276; +2 pts 97.1%; pump.fun site 64%).
  **Estimate for "Axiom, 3.00 SOL, sell all at +3 pts": ≈ 96% wins** (0.964 × 0.995, plus a few of the rest), losses small (~−3%).
  **Time split** (the tool and the threshold were picked on all data, so checked on each half by create time): earlier half +3 pts arrived 97.7%
  (133), plan followers won 101 of 102; **later half 95.3% (129), plan followers won 94 of 94**. It holds on the later half.
- **Simulation of the spec** (`--tool "Axiom (j7m.io)" --amount round --launch-cost 0.02`, the fast-lane run): the 21 Axiom round 2–5 SOL coins seen within
  30 s win 100% at +2, +3 and +5 pts, also filled one poll (~2 s) late; mean 1.26 per SOL. Agrees with the facts; too few coins to rank triggers.
- **A new deployer gets less (the caveat for us)** (`reports/plan/20261202-2008.md`): 88% of Axiom round launches come from deployers with earlier coins;
  they: buying 97.2% (252), plan followers 100% (192), estimate 97.2%. **A deployer's first coin in our data** (closest to ours): buying 93.9% (33),
  plan followers 95.2% (20 of 21), **estimate ≈ 90%** (wide: 33 coins). Serial launchers may have followers or tooling a first launch lacks.
- **All at once or in parts after the trigger** (Axiom round, sold into ≥ 3 pts within 5 s): one sell 100% (27), mean +43.6%; 2+ sells 99.5% (186),
  mean +49.9%. Same win rate; selling the rest in parts after the first sell earned a little more on average.
- **By preset** (`reports/plan/20261202-2007.md`): 3.00 SOL buying comes 95.6% (159), plan followers won 99.2% (120), estimate 94.8%; **5.00 SOL 97.9% (95), 100% (74),
  97.9%**, mean +51.5%; 4.00 SOL 100% (31), 100% (19). 5.00 looks slightly better; the intervals overlap.
- **The bots' side (equilibrium check, facts, `reports/bots/20261202-2006.md`):** bots' total return on Axiom round 2–5 SOL coins **+0.2%** (3,335 settled
  pairs: break even, no pressure to stop buying them), on Axiom other amounts −8.8% (394), other tools round +5.5% (253), other tools other amounts −1.4%.
  The spec rides an equilibrium the bots have no reason to leave; watch this row with each bots report.
- **Stable and not an hour effect:** Axiom round launches won 91% / 96% / 91% on 2026-11-30 / 12-01 / 12-02 (IST days; 122 / 49 / 129), and 88–100% in
  every 4-hour IST block (12–16 IST: 95% of 20). The 12–14 IST "lead" below was the tool mix: only 69% of round launches there came from Axiom (84–100%
  in the other blocks). Superseded: no time-of-day rule.
- **For our launches:** `token-launch` uploads its own metadata (Pinata/pump.fun IPFS), so its coins would look like the pump.fun-site row (~60%), not
  Axiom's. Launching from Axiom is the owner's choice (docs/owner-needs.md). Imitating Axiom's metadata from another tool is out (it would mislead buyers).

### Selling into buying: the condition that decides a fast sell (2026-12-02 19:20 IST, `reports/early/20261202-1934.md`) `early` `ledger`
Facts. Closed launches with one dev buy and no co-buyers in the create tx whose dev first sold inside the early window (856, all early files, 0.5–5 SOL).
"Net buying" = every other wallet's Pump buys minus sells before the dev's first sell, in chain order, in curve points (+2 pts ≈ 0.54 SOL of others'
buying after a 3.00 SOL dev buy, +3 ≈ 0.82, +10 ≈ 2.9).

| others' net buying before the dev's first sell | launches | real win rate | one sell (all at once) | 2+ sells | median result per SOL |
|---|---|---|---|---|---|
| < 0.5 pt | 86 | 5.8% | 0.0% (69) | 29.4% (17) | −0.038 |
| 0.5–2 pt | 40 | 15.0% | 7.1% (14) | 19.2% (26) | −0.017 |
| 2–5 pt | 71 | 76.1% | 82.1% (28) | 72.1% (43) | +0.019 |
| 5–10 pt | 90 | 94.4% | 100% (35) | 90.9% (55) | +0.077 |
| **≥ 10 pt** | 569 | **99.8%** | 100% (117) | 99.8% (452) | +0.423 |

- **≥ 2 pts and the first sell within 5 s: 97.4% (609); selling everything in one sell there: 97.9% (144).** The simulation's rule holds in facts.
  Robust to bundles: on launches with **no linked early buyer at all** (operators' own wallets can't be the "others") the same rule won **97.3%**
  (451; 2–5 SOL 97.4% of 385), ≥ 10 pts 99.8% (440), below 2 pts 0–5%.
- **Does the buying come?** (`reports/early/20261202-1937.md`, unlinked wallets only: a launch without a bundle has no linked buyers) net buying reaching +2 pts
  within 10 s: **exactly 3.00 SOL 94.8%** (172), 4.00 94.7% (38), 5.00 90.8% (119), round 2–5 SOL 93.4% (332), 2.90–2.99 SOL 74.4% (86), other
  2–5 SOL amounts 61.4% (788: their early buying is mostly the operators' own wallets), 0.5–2 SOL 68.2%.
- **Why buying doesn't come (round 2–5 SOL, facts, scratch analysis 19:45 IST):** not crowding: reach +2 pts 92.4% with no other round ≥ 2 SOL launch
  in the previous 30 s (185) vs 94.6% with one or more (147). **Time of day, a lead:** 12–14 IST round launches won 74% in the ledger (43; 10/14 on
  11-29, 22/29 on 12-01) and drew the buying less often (12–16 IST 76%, 46 coins) vs 84–100% in every other covered block. Two days only, and 06–10 /
  14–18 IST are barely covered: not a rule until a third day agrees (the 13:54 IST fast-lane run's ledger is next).
- **Estimate for the plan "3.00 SOL, sell all at +2 pts"** (combining two facts, not a fact itself): 0.948 × 97.4% ≈ 92% wins, plus a few of the
  5% where buying never comes; those losses are small when the dev sells at once (fees and costs, ~−3%).
- Why "one sell at 0–2 s" looked bad in the ledger (58%, 96 launches at 2–5 SOL): most of those devs dumped before anyone bought (0% wins below
  0.5 pt). Selling all at once is fine; selling before the buying is not.
- In the 2–5 pt band the trade itself made money in every case looked at, but costs outside the trade (create rent, fees, tips) ate thin margins.
  **Real devs' costs outside Pump trades, 2–5 SOL:** median 0.020 SOL, 75th pct 0.081, 90th 0.112 (fast sellers pay priority fees / tips).
- **Simulation with costs** (`--launch-cost`, the fast-lane run, 149 coins): at 0.02 SOL per launch `mkt-all-at +2pt` 94.6% (one poll late 91.9%); at
  0.05–0.08 SOL it drops to 87–89% and **+3 pts** is best (91.3%). So: keep a launch's extra costs near 0.02 SOL, or trigger at +3 pts.
- **Ledger fix (same time):** a transaction that touched a dev's token account without trading the coin (a wallet sweep that also closes the empty
  account) was counted in full: e.g. a "loss" of −5.63 SOL whose Pump trades netted −0.045. Now only the rent those txs return counts (`sweptOut` in
  the report's data quality: 359 SOL on 1,957 launches). On the same data: all closed plain SOL 36.1% → **38.0%** (114 losses became wins, 1 the other
  way); 2–5 SOL without co-buyers 78.1% → 78.6%. Earlier real-dev numbers were slightly low; the reports from 19:30 IST on include the fix.

### The game with every bot pair (2026-12-02 17:05 IST, `reports/bots/20261202-1702.md`) `early` `ledger`
All bot pairs fetched now (14,657 of 14,659; 13,658 settled; the bots-only run 46844145943). Times from here on are IST (owner, 2026-12-02). Facts.

| dev's first sell, relative to its bots' first sells | launches | real win rate | result per SOL spent |
|---|---|---|---|
| before any bot sold | 136 | 83.8% | +43.0% |
| **after the first bot, before the median bot** | 326 | **89.0%** | **+62.2%** |
| after the median bot | 105 | 61.0% | +16.9% |

- **The exit race holds with 2.5× the pairs:** the window between the first and the median bot's first sell is still the best (89.0%), and waiting past
  half the bots costs ~28 points. Bots' first sells: 10th pct 2 s, 25th 5 s, **median 12 s**, 75th 23 s (7,529 pairs in 573 launches).
- **Bots' payoff (supersedes +1.4% / +1.8%):** total return on round 2–5 SOL coins **−0.1%** (3,273 pairs, win 35.8%), other amounts **−2.1%** (2,776,
  33.8%). Bots roughly break even on round amounts and lose on others, so they have a reason to keep favouring round amounts: still an equilibrium, and
  the edge is not one they would learn away.
- **Drift check, by IST day (corrects "round > other on each of 3 days"):** 2026-11-29 round **67.9%** vs other 73.2% (28 / 41 launches: small, but
  round lost), 11-30 90.5% vs 63.5% (116 / 137), 12-01 80.6% vs 70.2% (62 / 47), 12-02 89.1% vs 68.9% (64 / 90). Round wins on 3 of 4 days; the UTC-day
  split hid the first day's reversal. Not drift (the reversal is the oldest day), but the edge is not on every day: keep watching it per day.

### The game: exit race, bots' payoff, drift (2026-12-02 10:25 UTC, `reports/bots/20261202-1023.md`; superseded 17:05 IST above) `early` `ledger`
Closed launches with no linked early buyer; bot pairs settled so far (2,774 first sells in 431 launches with ≥ 2 settled bots). Facts; the dev's sell
time is its own choice made while watching the coin, so these are associations, not a controlled test.

| dev's first sell, relative to its bots' first sells | launches | real win rate | result per SOL spent |
|---|---|---|---|
| before any bot sold | 186 | 87.1% | +47.6% |
| **after the first bot, before the median bot** | 189 | **91.5%** | **+67.5%** |
| after the median bot | 51 | 68.6% | +26.0% |

- Bots' first sells: 10th pct 2 s, 25th 5 s, **median 11 s**, 75th 22 s. Best response for the dev: sell (in parts) while the bots are still buying,
  i.e. from ~2–3 s to ~10 s; after half of them have sold, the win rate drops by ~20 points.
- **Bots don't pay for favouring round amounts:** on round 2–5 SOL coins their total return is +1.4% (1,333 pairs, median −3.4%), on other amounts
  +1.8% (983, median −3.3%). Nothing pushes them to stop, so the round edge looks like an equilibrium, not a mispricing that bots will learn away.
  (Who pays the devs, then? The later buyers the bots sell to: bots roughly break even in total.)
- **Crowding and hour, first look (scratch analysis, facts, 2026-12-02):** round 2–5 SOL launches (no linked buyer) won 84.0% / 87.8% / 87.5% with
  0–14 / 15–34 / 35+ other round ≥ 2 SOL launches in the previous 10 min (156 / 90 / 24). The busy case is one episode (2026-12-01 23:00 UTC); there bots
  bought less (median 5 pts vs ~15) without hurting wins. By 4-hour block of the day no clear pattern (groups of 6–137). No launch-timing rule yet:
  recheck when the runs cover every hour on several days.
- **No drift yet:** round vs other, per day of creation: 79.5% vs 74.5% (11-29), 93.9% vs 56.0% (11-30), 84.0% vs 72.3% (12-01). Re-checked in
  every bots report.

## Backtest results (simulation)
### Fast lane: selling ~2 s after the trigger (2026-12-02 19:05 IST, `reports/backtest/20261202-1903-real.md`, `-1904-real.md`) `backtest`
First run with 2 s samples for coins under 2 min old (`runs/20261202-0824`, 13:54–18:54 IST, 0 websocket gaps, 23 reconnects with another endpoint
always up). 2–5 SOL plain coins: 162 (34 round). The first price change is now seen at a median **2 s** after the create (previous run: 9 s).
**Paired test (simulation):** the same 162 coins, once as recorded (2 s) and once resampled to 15 s polls, so only the reaction time differs:

| like for like, 2–5 SOL | 15 s polls (resampled) | 2 s polls (recorded) |
|---|---|---|
| `mkt-all-at +2pt` (sell all when others hold ≥ 2 pts) | 87.0% | **95.1%** (90% CI 91–97%) |
| same, filled one poll late | 73.5% (15 s late) | **92.0%** (2 s late) |
| out of sample (later 81 coins), filled one poll late | – | 95.1% (89–98%), #1 by P(profit) on the earlier half too |
| round amounts only (34) | 97.1% / 79.4% late | 100% (93–100%) / 100% late (94.1% two polls late) |

- **Read:** the 87% / 72% of the six-run backtest were held down by the 15 s sampling: reacting within ~2 s adds ~8 points on the same coins, and a
  one-poll-late fill costs 3 points instead of 13. This matches the facts (round devs whose first sell came within 5 s won 88–95%).
- **Not proven yet:** one 5-hour run (13:54–18:54 IST), 162 coins; round 34 (too few to separate round from other here: other amounts 89.8% late);
  the model still assumes nobody reacts to our sell. Each new fast-lane run adds ~160 coins; rerun with all fast-lane runs as they come.
- 1 SOL on all 7 runs (8,752 plain coins, `reports/backtest/20261202-1900.md`): best `mkt-all-at +2pt` 40.6% (out of sample 41.9%): unchanged, size still the lever.
- **Seconds plans (game plan 5, 19:25 IST; engine now replays every poll of fast-lane runs, not only stored changes):** on the same 162 coins
  fixed-time slices (sell at 3 s, 5 s, 3/6/10 s, 2/5/10/15 s, …) win **86–88%**; `mkt-all-at +2pt` with a cap (sell the rest at 10 / 20 / 30 s) 90–93%;
  partial `mkt-ladder +2/+4/+6pt` 91%; `mkt-all-at +2pt` uncapped **95.1%** (93.2% filled one poll ≈ 2 s late). Others' buying reaches +2 pts in
  154 of 162 coins, at a median **2 s** after the create (90th pct 7 s); the 8 that never got there were all non-round amounts. Best response so far:
  **trigger on others' buying, sell everything at once, as fast as possible; no clock.** In practice that is "sell within ~2–3 s of the first buys".

### Six runs (2026-12-02, `reports/backtest/20261202-0413.md`, like for like `reports/backtest/20261202-0414-real.md`) `backtest`
Added `runs/20261201-0443` (3,971 coins of every type) and `-2153` (6,962, the most so far: ~23 creates/min at 22–03 UTC), both recorded with the 3-endpoint
pool (0 websocket gaps; the second had 1 reconnect that cost nothing, since the other endpoints' websockets stayed up). Plain SOL coins: 7,866.
Nothing moved: best 1 SOL plan 31.4% (out of sample 31.3%), others ≥ bag 34.2%; like for like 2–5 SOL ladder 15%/20%/25% 77.8%, out of sample 76.2%, #1.
Real devs (facts, `reports/deployers/20261202-0443.md`, 5 ledgers; the 21:53 run's ledger was still being fetched): 2–5 SOL 82.1%, without co-buyers 78.3%.

### Four runs (2026-11-30, `reports/backtest/20261130-1949.md`): 4,548 plain SOL coins from `runs/20261129-0540`, `-1846`, `20261130-0224`, `-1205`, 1 SOL dev buy `backtest`
Coverage: 00–24 UTC except 08–12 (158 coins). The 1205 run had 2 ws gaps (12 s in all); all runs healthy.

| run | coins | others ≥ bag | all-at 10% mean / P(profit)* | trail arm 20% drop 5pt mean | hindsight ceiling* |
|---|---|---|---|---|---|
| 11-29 05:40 | 806 | 39.2% | 1.290 / 38.2% | 1.331 | 47.8% |
| 11-29 18:46 | 1,068 | 37.3% | 1.376 / 45.3% | 1.217 | 54.8% |
| 11-30 02:24 | 1,165 | 28.3% | 1.198 / 29.4% | 1.168 | 40.8% |
| 11-30 12:05 | 1,509 | 33.9% | 1.233 / 33.4% | 1.155 | 43.7% |
| all | 4,548 | 34.2% | 1.268 / 36.0% | 1.204 | 46.3% |

\* incl. the creator-fee estimate.
- **Sessions differ a lot** (P(profit) 29–45% for the same plan): never judge a rule on one run. Hours can't be separated from days yet (one run per window).
- **The first run's "best rule" was overfit (superseded):** *trail arm 20% drop 5pt* led on 806 coins (1.331) but scores 1.204 on all 4,548 and falls far down the ranking.
  The leaders now are ladders 50/60/70% or 30/50/70% + a trailing stop (~1.27, CIs overlap: no winner) and the fixed `all-at 10%` (1.268), which also has the best P(profit).
- **The later coins are worse:** the mean leaders score 1.33 on the earlier half and ~1.21 on the later half (11-30 runs), and the ranking at the top is partly luck: some stay near the top on the later half
  (ladder 30%/50%/70% + trail arm 10% drop 5pt: rank 2), others fall (ranks 48–150).
- The backtest now also ranks by **P(profit)** (the goal metric) with its own out-of-sample check, since the mean leaders win only 19–24% of the time.

### First backtest (2026-11-29, `reports/backtest/20261129-1345.md`): 806 coins from `runs/20261129-0540`, 1 SOL dev buy, 281 strategies `backtest`
SOL back per 1 SOL dev buy, creator fees excluded. The two 10-minute test runs (0510, 0526) are left out: they followed each coin for only 5 minutes.
Run with both of them included (`reports/backtest/20261129-1344.md`, 863 coins), the results are the same within 0.01.

| strategy | mean (90% CI) | median | P(profit) | 90th pct | out-of-sample rank* |
|---|---|---|---|---|---|
| sell immediately | 0.978 | 0.978 | 0% | 0.978 | — |
| hold to end (sold at the last pre-migration sample) | 1.194 | 0.978 | 9% | 0.991 | — |
| all at 90% | 1.237 | 0.978 | 9% | 0.991 | — |
| all at 20% | 1.287 | 0.978 | 29% | 2.079 | — |
| all at 50% | 1.307 | 0.978 | 16% | 2.420 | — |
| deadline 1 min (sell everything 60 s after launch) | 1.307 | 0.978 | 28% | 2.026 | — |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.328 (1.270–1.392) | 0.978 | 25% | 2.087 | 40 |
| **trail arm 20% drop 5pt** (best in-sample) | **1.331 (1.258–1.410)** | 0.978 | 24% | 1.858 | **7** |

\* Strategies ranked on the first 403 coins, then re-ranked on the later 403 (out of 281).

- **There's no clear winner yet.** Every sensible strategy returns 1.29–1.33 SOL on average. The top 25 are within 0.015 of each other, and the 90% CIs are ±0.07, so the ranking at the top is noise.
- **Most of the time the dev just loses the fees.** Every strategy has a median of 0.978: on most coins nothing ever beats selling at launch. Even the best strategies show a profit on only 24–30% of coins.
  The average is above 1 because of a minority of coins that run.
- **Holding too long is the main mistake.** Hold to end (1.19) and "all at 90%" (1.24) do clearly worse, because most coins that reach 50–70% fall back before 90%.
  Fixed targets peak around 50% (1.31). Higher targets miss more coins than they gain on the ones that get there.
- **The best rule so far: a tight trailing stop on other traders' buying.** Hold until the market (others' net buying, our bag excluded) reaches 20% progress, then sell everything once it drops 5 points from its peak.
  It's #1 in-sample and stays #7 of 281 out of sample (test mean 1.307). Arm levels from 5% to 30% give the same result within 0.01. A 5-point drop beats 2 or 10.
- **Ladder + trailing combos are probably overfit.** They lead on the first half of coins but fall to rank 22–190 on the second half. The plain trailing stop holds up better.
  On this data, splitting into parts adds nothing over a good single exit.
- **Fast exits are nearly as good.** "Sell everything at 60 s" (1.307) and 2 sells 1 min apart (1.296) are within the noise of the best. That fits peaks coming at a median of 12 s.

**How far to trust these numbers**
- **One run:** one 3-hour window on one morning (UTC). The week of scheduled runs at other times of day is still to come.
- **Optimistic model:** other traders are assumed not to react to the dev's sells. In reality a visible dev sell likely triggers selling, so strategies that sell in parts or late are flattered most. The 0.978 floor holds either way.
- **15-second polling:** a trailing stop exits at the next poll's price. What happens between polls is unknown, and with peaks at a median of 12 s, fast moves are only coarsely captured.

### Model checks on the same 806 coins (2026-11-29) `data`
- **Other traders do react to dev sells.** In coins where others had bought in (market ≥ 5%), when the real dev sold ≥ half the bag, others' net buying fell
  **11 points within 60 s and 17 within 5 min** (115 cases). At similar moments when the dev held, it moved +1 and −1 points. This is correlation, since devs pick when to sell,
  but the "no reaction" assumption is clearly optimistic for selling in parts.
- **The replay carries the original dev's sells.** The recorded market includes other traders' reaction to the *original* dev's sells, which our dev never made.
  That's pessimistic for holding. Results depend heavily on what the original dev did:

  | original dev | coins | completed | hold to end | all at 50% | trail arm 20% drop 5pt |
  |---|---|---|---|---|---|
  | never sold | 75 | 15 | 1.520 | 1.475 | 1.555 |
  | sold ≤ 30 s | 273 | 7 | 1.214 | 1.429 | 1.522 |
  | sold 30 s–5 min | 219 | 3 | 1.088 | 1.219 | 1.190 |
  | sold > 5 min | 115 | 2 | 1.205 | 1.203 | 1.211 |
  | no dev buy | 124 | 3 | 1.133 | 1.188 | 1.136 |
  | creator buy 0.5–2 SOL (closest to our 1 SOL) | 118 | 1 | 1.099 | 1.258 | 1.249 |
- **Returns are concentrated.** For the best strategy, the top 10 coins (1.2%) give 37% of the net gain and the top 40 (5%) give 72%. Without the top 10 coins the mean falls from 1.33 to 1.21.
- **The first seconds are under-sampled.** The first change after a create is recorded at a median of 13 s (polls are every 15 s). 31% of coins never show net buying by
  others at any poll, and 56% have their market peak at or before ~20 s. Moves inside the first poll are invisible.
- **Almost nothing happens after 30–60 min.** All 30 completions came within 30 min. After 30 min only 5 coins reach a new market high, after 60 min only 1.
  Re-scoring with each coin cut to its first 30 or 60 min gives the same top 25 and the same means within 0.01 (hold to end changes most: 1.194 → 1.203 at 60 min).
  So the 120-min follow window is mostly idle time: 60 min is enough.
- **Real creator buys vary a lot:** median 0.72 SOL, interquartile range 0.07–3.0 SOL, and 124 of 806 coins had no creator buy.

### Planned model changes
Moved to `docs/roadmap.md` (2026-11-29), together with the data, strategy and harness plans.
