# Findings: learning from Pump.fun deployers

Goal (owner, 2026-11-29): record live Pump.fun deployments, learn from other deployers, and build strategies with an **almost 100% win rate**
(win = more SOL back than the dev buy cost). So far the strategies are sell plans after a **1 SOL dev buy at launch**, finishing before migration.

## How close we are to the goal
| | Win rate (806 coins, `runs/20261129-0540`) |
|---|---|
| Sell immediately (counting creator fees from others' volume) | 30.9% |
| Best real sell strategy (`all-at 10%`, incl. creator fees) | 38.2% |
| **Ceiling for any sell strategy:** perfect-hindsight single sell at the best recorded moment | **45.8%** |

In 62% of coins (497 of 806), other traders never net-buy more than our bag (4.3 points of progress), so no sell timing can win those. `backtest`
**Sell timing alone can't reach the goal.** The rest has to come from the launch side: which deployments attract buyers, and when not to launch.

## Learning from deployers: launch features (2026-11-29, 806 coins, `src/features.ts`) `data`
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

**Status (2026-11-30):** pipeline built and tested on real transactions; numbers for the full runs come with the first `ledger` workflow run (Helius).
Facts established while building it (not results):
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

## Backtest results (simulation)
### First backtest (2026-11-29, `reports/20261129-1345.md`): 806 coins from `runs/20261129-0540`, 1 SOL dev buy, 281 strategies `backtest`
SOL back per 1 SOL dev buy, creator fees excluded. The two 10-minute test runs (0510, 0526) are left out: they followed each coin for only 5 minutes.
Run with both of them included (`reports/20261129-1344.md`, 863 coins), the results are the same within 0.01.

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
