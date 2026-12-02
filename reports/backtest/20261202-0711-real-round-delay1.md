# Dev sell-strategy backtest — 2026-12-02T07:12Z

> **Report type: Sell-strategy backtest** (simulation, not facts) · `npm run backtest` · all types: [reports/README.md](../README.md)

**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 2–5 SOL, round amounts only (x.00 SOL).
**Fill delay 1 poll(s):** every sell is filled at the price 1 poll(s) (~15 s) after the poll that decided it.
**424 coins** (skipped: 0 duplicate copies, 0 seen late, 0 not followed long enough, 16535 other coin types, 7442 below dev-buy filter).

Runs:
- data/20261129-0540.json.gz (2026-11-29T05:40Z, 3016 creates, 806 tracked, 0 ws reconnects)
- data/20261129-1846.json.gz (2026-11-29T18:46Z, 3467 creates, 3467 tracked, 0 ws reconnects)
- data/20261130-0224.json.gz (2026-11-30T02:24Z, 4061 creates, 4061 tracked, 0 ws reconnects)
- data/20261130-1205.json.gz (2026-11-30T12:05Z, 5134 creates, 5134 tracked, 2 ws reconnects)
- data/20261201-0443.json.gz (2026-12-01T04:43Z, 3971 creates, 3971 tracked, 0 ws reconnects)
- data/20261201-2153.json.gz (2026-12-01T21:53Z, 6962 creates, 6962 tracked, 1 ws reconnects)

## Every coin type
Peak = highest recorded curve progress (each coin's own starting reserves). Dev = the wallet that bought in the create tx (creator, or the deployer for holder-reward coins). Dev sold = its balance fell within 30 s.

| type | coins | dev bought | peak ≥10% | peak ≥50% | completed | min to complete (median) | dev sold ≤30 s |
|---|---|---|---|---|---|---|---|
| mayhem | 10673 | 96.1% | 29.2% | 4.5% | 1.4% | 3.9 | 46.0% |
| plain SOL | 7866 | 82.6% | 37.5% | 13.6% | 2.9% | 2.2 | 41.2% |
| holder reward | 2985 | 98.7% | 63.5% | 12.1% | 1.1% | 1.7 | 77.1% |
| other quote | 2877 | 51.5% | 42.8% | 9.8% | 0.7% | 5.8 | 49.0% |

## By deployment feature (all coin types)
What the deployer chose vs. what happened, from rules in `src/features.ts` (no API). "Others ≥ bag" = other traders' net buying ever exceeded the coin's own dev bag (without a dev buy: any net buying): below that no sell plan can win. Rows under 20 coins are noise.

| coin type | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| mayhem | 10673 | 63.3% | 4.5% | 1.4% |
| plain SOL | 7866 | 42.4% | 13.6% | 2.9% |
| holder reward | 2985 | 48.5% | 12.1% | 1.1% |
| other quote | 2877 | 58.3% | 9.8% | 0.7% |

| dev buy | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| < 0.5 SOL | 12387 | 58.0% | 4.1% | 1.3% |
| 0.5–2 SOL | 3602 | 43.4% | 10.4% | 1.6% |
| no dev buy | 3223 | 61.1% | 6.2% | 1.2% |
| 2–5 SOL | 2620 | 55.6% | 22.3% | 3.0% |
| dev buy (other quote) | 1536 | 42.1% | 9.5% | 0.4% |
| > 5 SOL | 1033 | 37.2% | 36.1% | 8.9% |

| ticker used in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 8100 | 54.6% | 8.9% | 1.6% |
| 5+ before | 6193 | 50.6% | 8.1% | 1.8% |
| new ticker | 5395 | 55.4% | 10.0% | 1.9% |
| 1–4 before | 4713 | 56.6% | 9.1% | 1.8% |

| deployer's coins in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 8100 | 54.6% | 8.9% | 1.6% |
| 4+ before | 7838 | 53.8% | 5.2% | 0.9% |
| none before | 5051 | 54.1% | 15.2% | 3.6% |
| 1–3 before | 3412 | 53.9% | 8.6% | 1.4% |

| ticker reuse ±60 min (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ others | 12442 | 53.1% | 9.0% | 1.8% |
| unique ticker | 6170 | 52.8% | 7.1% | 1.2% |
| 1–4 others | 5789 | 57.7% | 10.9% | 2.2% |

| trend role (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| follower | 15570 | 53.1% | 8.6% | 1.7% |
| unique ticker | 6170 | 52.8% | 7.1% | 1.2% |
| first with ticker | 2661 | 63.4% | 15.6% | 3.2% |

| known memecoin ticker | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| other ticker | 23717 | 54.1% | 9.1% | 1.8% |
| reuses a known ticker | 684 | 54.4% | 5.1% | 1.0% |

| deployer's coins in data (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ coins | 16808 | 54.5% | 6.3% | 1.0% |
| 1 coin | 4395 | 55.9% | 19.2% | 4.6% |
| 2–4 coins | 3198 | 49.8% | 9.1% | 1.8% |

| deployer rank (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| deployer's later | 17894 | 53.4% | 6.4% | 1.0% |
| only coin | 4395 | 55.9% | 19.2% | 4.6% |
| deployer's first | 2112 | 56.4% | 9.7% | 2.1% |

| spam / test name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| normal name | 23968 | 54.3% | 9.1% | 1.8% |
| looks spam/test | 433 | 47.1% | 4.4% | 1.4% |

| ticker from name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| ticker matches name | 16976 | 56.1% | 9.6% | 1.9% |
| ticker unrelated | 7425 | 49.6% | 7.6% | 1.5% |

| theme (keywords) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| no keyword | 18568 | 53.1% | 9.2% | 1.8% |
| animal | 2842 | 60.5% | 8.4% | 1.9% |
| crypto/money | 2096 | 55.4% | 8.5% | 1.8% |
| ai/tech | 344 | 49.1% | 7.8% | 2.0% |
| celebrity | 198 | 54.5% | 8.1% | 1.5% |
| politics | 183 | 48.6% | 4.4% | 0.5% |
| food | 170 | 56.5% | 5.9% | 2.4% |

| script | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| Latin | 23699 | 54.1% | 9.1% | 1.8% |
| Latin + emoji | 336 | 61.3% | 4.2% | 1.2% |
| other | 208 | 45.7% | 6.3% | 0.5% |
| CJK | 118 | 53.4% | 8.5% | 0.0% |
| Cyrillic | 26 | 53.8% | 11.5% | 0.0% |
| emoji only | 13 | 76.9% | 0.0% | 0.0% |
| Arabic/Hebrew | 1 | 0.0% | 0.0% | 0.0% |

| hour (UTC) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 20–24 UTC | 6481 | 50.7% | 8.7% | 1.5% |
| 04–08 UTC | 6338 | 56.1% | 8.8% | 2.1% |
| 12–16 UTC | 5134 | 53.8% | 8.9% | 1.6% |
| 00–04 UTC | 4289 | 56.4% | 9.0% | 1.7% |
| 16–20 UTC | 2001 | 55.5% | 9.9% | 2.1% |
| 08–12 UTC | 158 | 48.1% | 17.1% | 3.2% |

| metadata URI | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| has URI | 23568 | 54.3% | 8.7% | 1.7% |
| not recorded | 806 | 48.9% | 17.0% | 3.7% |
| no URI | 27 | 48.1% | 0.0% | 0.0% |

Bag: each coin's real dev buy; median 3.037 SOL (fees incl.) = 12.30% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 100.0% | 81.6% |
| 10% | 95.0% | 72.6% |
| 15% | 82.1% | 58.5% |
| 20% | 59.9% | 48.1% |
| 30% | 41.0% | 36.8% |
| 40% | 27.4% | 25.2% |
| 50% | 19.1% | 18.4% |
| 60% | 11.8% | 11.6% |
| 70% | 7.5% | 7.5% |
| 80% | 5.0% | 4.7% |
| 90% | 2.6% | 2.6% |
| 100% | 2.4% | 2.4% |

Completed (migrated): **10 / 424 = 2.4%**; minutes to complete: median 3.8, range 0.8–21.4.
Time of peak (min): median 0.1, 90th percentile 1.3.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 424 creators who bought in the create tx: sold/moved within 30 s **93.4%**, within 5 min 100.0%, ever 100.0%.
Devs whose first sell came at ≥10% progress: 280; the curve climbed ≥10 more points afterwards in 65 (23.2%).
Completion rate when the dev never sold: 0.0% (0/0); when the dev sold: 2.4% (10/424). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.083 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| 0.5–2 SOL | 60 | 10 | 8.7% | 41.7% | 6.7% |
| 2–5 SOL | 364 | 9 | 17.0% | 71.7% | 23.1% |

## All coins — top 10 of 324 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| mkt-all-at +2pt | 1.528 (1.450–1.611) | 1.087 | 76% | 2.478 | 1.0 |
| mkt-ladder +2pt/+4pt | 1.527 (1.450–1.609) | 1.087 | 75% | 2.478 | 1.1 |
| mkt-ladder +2pt/+4pt/+6pt | 1.526 (1.449–1.611) | 1.086 | 74% | 2.478 | 1.1 |
| mkt-ladder +2pt/+7pt | 1.526 (1.446–1.613) | 1.076 | 74% | 2.478 | 1.1 |
| mkt-all-at +5pt | 1.526 (1.447–1.606) | 1.079 | 73% | 2.478 | 1.0 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 1.526 (1.449–1.605) | 1.074 | 73% | 2.478 | 1.2 |
| mkt-ladder +5pt/+7pt | 1.525 (1.443–1.604) | 1.075 | 72% | 2.478 | 1.0 |
| mkt-ladder +5pt/+7pt/+9pt | 1.524 (1.445–1.609) | 1.071 | 72% | 2.478 | 1.1 |
| value-all-at 1.1x | 1.524 (1.444–1.607) | 1.065 | 70% | 2.478 | 1.0 |
| all-at 20% | 1.524 (1.445–1.610) | 1.065 | 71% | 2.478 | 1.0 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 1.499 | 1.262 | 88% | 2.152 | 1.0 |
| all-at 20% | 1.524 | 1.065 | 71% | 2.478 | 1.0 |
| ladder 20%/25% | 1.519 | 1.060 | 70% | 2.478 | 1.1 |
| ladder 20%/30%/40% w=3:2:1 | 1.510 | 1.050 | 68% | 2.519 | 1.5 |
| trail arm 30% drop 2pt | 1.390 | 0.978 | 34% | 2.215 | 1.0 |
| ladder 20%/30%/40% + trail arm 10% drop 5pt | 1.506 | 1.048 | 65% | 2.519 | 1.5 |
| time 2×1min | 1.404 | 0.978 | 33% | 2.175 | 1.7 |
| ladder 20%/30%/40% + deadline 5min | 1.503 | 1.037 | 64% | 2.519 | 1.5 |
| deadline 1min | 1.430 | 0.978 | 35% | 2.387 | 1.0 |
| recover-cost at 20% + trail arm 20% drop 5pt | 1.474 | 1.061 | 70% | 2.204 | 2.2 |
| mcap-ladder 40/60/80/100 SOL | 1.472 | 1.012 | 54% | 2.561 | 1.9 |
| ladder 20%/30%/40% + stop-loss 50% | 1.503 | 1.036 | 64% | 2.519 | 1.5 |
| mkt-all-at +2pt | 1.528 | 1.087 | 76% | 2.478 | 1.0 |
| mkt-ladder +2pt/+4pt | 1.527 | 1.087 | 75% | 2.478 | 1.1 |
| value-all-at 1.1x | 1.524 | 1.065 | 70% | 2.478 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (~15 s later, on top of --fill-delay 1); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| sell-immediately | 87.5% (85%–90%) | 76.4% | 1.499 | 1.262 | 0.981 | 1.0 |
| all-at 10% | 85.4% (82%–88%) | 75.0% | 1.498 | 1.280 | 0.978 | 1.0 |
| ladder 10%/15% | 84.0% (81%–87%) | 73.8% | 1.487 | 1.244 | 0.978 | 1.5 |
| ladder 10%/20% | 82.8% (80%–86%) | 71.7% | 1.503 | 1.221 | 0.978 | 1.9 |
| ladder 10%/20%/30% w=3:2:1 | 82.8% (80%–86%) | 71.7% | 1.499 | 1.204 | 0.978 | 2.2 |
| ladder 10%/15%/20% | 82.8% (80%–86%) | 70.8% | 1.493 | 1.198 | 0.978 | 2.0 |
| ladder 10%/30% | 82.5% (79%–85%) | 69.8% | 1.490 | 1.160 | 0.978 | 2.0 |
| ladder 10%/30%/50% w=3:2:1 | 82.5% (79%–85%) | 69.8% | 1.487 | 1.159 | 0.978 | 2.3 |
| ladder 10%/15%/20%/25% | 81.6% (78%–84%) | 68.2% | 1.495 | 1.162 | 0.978 | 2.1 |
| ladder 10%/20%/30%/40% w=4:3:2:1 | 81.4% (78%–84%) | 68.9% | 1.496 | 1.168 | 0.978 | 2.4 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 1.499 | 1.262 | 88% | 2.152 | 1.0 |
| hold-to-end | 1.163 | 0.978 | 11% | 1.002 | 1.0 |
| all-at 20% | 1.524 | 1.065 | 71% | 2.478 | 1.0 |
| all-at 50% | 1.478 | 0.978 | 31% | 2.727 | 1.0 |
| all-at 90% | 1.333 | 0.978 | 12% | 1.016 | 1.0 |
| ladder 30%/50%/70%/90% | 1.423 | 0.995 | 46% | 2.338 | 1.7 |

## Out-of-sample check (rank on the first 212 coins, score on the later 212)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| mkt-all-at +30pt | 1.466 | 1.527 | 35% | 153 |
| mkt-all-at +5pt | 1.460 | 1.592 | 75% | 6 |
| mkt-ladder +5pt/+7pt | 1.458 | 1.592 | 75% | 7 |
| mkt-ladder +5pt/+7pt/+9pt | 1.458 | 1.590 | 75% | 9 |
| mkt-ladder +5pt/+10pt | 1.457 | 1.587 | 74% | 14 |
| mkt-ladder +2pt/+4pt/+6pt | 1.457 | 1.596 | 77% | 3 |
| value-all-at 1.1x | 1.457 | 1.590 | 72% | 8 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 1.457 | 1.594 | 76% | 5 |
| all-at 20% | 1.457 | 1.590 | 72% | 10 |
| mkt-ladder +2pt/+7pt | 1.457 | 1.595 | 77% | 4 |
| mkt-ladder +5pt/+7pt/+9pt/+11pt | 1.457 | 1.588 | 74% | 13 |
| value-all-at 1.5x | 1.457 | 1.530 | 39% | 134 |
| mkt-all-at +2pt | 1.457 | 1.598 | 78% | 1 |
| mkt-ladder +2pt/+4pt | 1.456 | 1.598 | 78% | 2 |
| mkt-ladder +2pt/+7pt/+12pt | 1.456 | 1.589 | 75% | 11 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| sell-immediately | 83.0% | 92.0% (88%–95%) | 1.565 | 1 |
| all-at 10% | 82.5% | 88.2% (84%–91%) | 1.561 | 2 |
| ladder 10%/15% | 79.7% | 88.2% (84%–91%) | 1.552 | 3 |
| ladder 10%/15%/20% | 78.8% | 86.8% (82%–90%) | 1.557 | 6 |
| ladder 10%/20% | 78.3% | 87.3% (83%–91%) | 1.566 | 4 |
| ladder 10%/20%/30% w=3:2:1 | 78.3% | 87.3% (83%–91%) | 1.560 | 5 |
| ladder 10%/30% | 78.3% | 86.8% (82%–90%) | 1.546 | 7 |
| ladder 10%/30%/50% w=3:2:1 | 78.3% | 86.8% (82%–90%) | 1.541 | 8 |
| ladder 10%/20%/30%/40% w=4:3:2:1 | 77.4% | 85.4% (81%–89%) | 1.555 | 10 |
| ladder 10%/15%/20%/25% | 77.4% | 85.8% (81%–89%) | 1.559 | 9 |
