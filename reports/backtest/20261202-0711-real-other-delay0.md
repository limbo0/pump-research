# Dev sell-strategy backtest — 2026-12-02T07:12Z

> **Report type: Sell-strategy backtest** (simulation, not facts) · `npm run backtest` · all types: [reports/README.md](../README.md)

**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 2–5 SOL, round amounts (x.00 SOL) left out.
**819 coins** (skipped: 0 duplicate copies, 0 seen late, 0 not followed long enough, 16535 other coin types, 7047 below dev-buy filter).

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

Bag: each coin's real dev buy; median 3.500 SOL (fees incl.) = 13.98% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 100.0% | 76.3% |
| 10% | 97.4% | 69.1% |
| 15% | 78.6% | 62.3% |
| 20% | 64.2% | 56.8% |
| 30% | 52.5% | 48.0% |
| 40% | 44.6% | 42.2% |
| 50% | 39.3% | 22.6% |
| 60% | 22.2% | 18.6% |
| 70% | 17.3% | 15.8% |
| 80% | 14.9% | 8.8% |
| 90% | 8.1% | 7.8% |
| 100% | 7.0% | 7.0% |

Completed (migrated): **57 / 819 = 7.0%**; minutes to complete: median 4.0, range 0.0–51.8.
Time of peak (min): median 0.3, 90th percentile 4.5.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 819 creators who bought in the create tx: sold/moved within 30 s **65.8%**, within 5 min 87.2%, ever 94.4%.
Devs whose first sell came at ≥10% progress: 329; the curve climbed ≥10 more points afterwards in 86 (26.1%).
Completion rate when the dev never sold: 76.1% (35/46); when the dev sold: 2.8% (22/773). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.110 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| 2–5 SOL | 819 | 10 | 19.1% | 63.4% | 40.7% |

## All coins — top 10 of 324 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| all-at 80% | 1.745 (1.649–1.848) | 0.978 | 21% | 4.970 | 1.0 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.722 (1.653–1.792) | 1.184 | 62% | 3.818 | 1.5 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.718 (1.650–1.793) | 1.205 | 56% | 3.818 | 1.5 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.713 (1.652–1.778) | 1.184 | 62% | 3.462 | 1.4 |
| ladder 60%/65%/70%/75% | 1.712 (1.623–1.801) | 0.978 | 29% | 4.147 | 1.2 |
| ladder 60%/65% | 1.712 (1.627–1.796) | 0.978 | 29% | 4.050 | 1.1 |
| ladder 60%/65%/70% | 1.711 (1.625–1.797) | 0.978 | 29% | 4.082 | 1.1 |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.710 (1.643–1.776) | 1.205 | 56% | 3.462 | 1.4 |
| ladder 60%/70% | 1.709 (1.626–1.794) | 0.978 | 29% | 4.055 | 1.1 |
| all-at 60% | 1.706 (1.627–1.791) | 0.978 | 29% | 4.011 | 1.0 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| hold-to-end | 1.383 | 0.978 | 13% | 1.042 | 1.0 |
| all-at 80% | 1.745 | 0.978 | 21% | 4.970 | 1.0 |
| ladder 60%/65%/70%/75% | 1.712 | 0.978 | 29% | 4.147 | 1.2 |
| ladder 20%/40%/60%/80% w=1:2:3:4 | 1.670 | 1.137 | 68% | 3.951 | 1.9 |
| trail arm 5% drop 2pt | 1.586 | 0.996 | 49% | 3.079 | 1.0 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.722 | 1.184 | 62% | 3.818 | 1.5 |
| time 2×1min | 1.646 | 0.989 | 44% | 3.369 | 1.7 |
| ladder 50%/60%/70%/80% + deadline 5min | 1.683 | 0.994 | 49% | 3.796 | 1.5 |
| deadline 1min | 1.683 | 0.993 | 47% | 3.878 | 1.0 |
| recover-cost at 20% + ladder 60%/80%/95% | 1.647 | 1.278 | 76% | 2.670 | 1.9 |
| mcap-ladder 40/60/80/100 SOL | 1.649 | 1.129 | 72% | 2.798 | 1.7 |
| ladder 50%/60%/70% + stop-loss 50% | 1.676 | 0.980 | 46% | 3.498 | 1.4 |
| mkt-all-at +10pt | 1.670 | 1.398 | 70% | 2.367 | 1.0 |
| mkt-ladder +10pt/+12pt | 1.670 | 1.402 | 70% | 2.367 | 1.0 |
| value-all-at 1.1x | 1.670 | 1.382 | 73% | 2.367 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (~15 s later); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| mkt-all-at +2pt | 86.1% (84%–88%) | 69.8% | 1.664 | 1.354 | 0.978 | 1.0 |
| mkt-ladder +2pt/+4pt | 83.2% (81%–85%) | 68.9% | 1.665 | 1.359 | 0.978 | 1.1 |
| mkt-ladder +2pt/+7pt | 82.9% (81%–85%) | 68.3% | 1.666 | 1.370 | 0.978 | 1.2 |
| mkt-ladder +2pt/+12pt | 82.7% (80%–85%) | 67.4% | 1.666 | 1.382 | 0.978 | 1.3 |
| mkt-ladder +2pt/+4pt/+6pt | 80.3% (78%–83%) | 67.5% | 1.665 | 1.360 | 0.978 | 1.2 |
| mkt-ladder +2pt/+7pt/+12pt | 79.9% (77%–82%) | 65.7% | 1.667 | 1.373 | 0.978 | 1.3 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 79.4% (77%–82%) | 66.8% | 1.667 | 1.373 | 0.978 | 1.2 |
| mkt-ladder +2pt/+12pt/+22pt | 79.4% (77%–82%) | 64.0% | 1.663 | 1.430 | 0.978 | 1.4 |
| mkt-ladder +2pt/+7pt/+12pt/+17pt | 77.4% (75%–80%) | 63.7% | 1.667 | 1.398 | 0.978 | 1.4 |
| ladder 15%/20%/25% | 76.9% (74%–79%) | 67.8% | 1.605 | 1.300 | 0.978 | 1.5 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 0.978 | 0.978 | 0% | 0.978 | 1.0 |
| hold-to-end | 1.383 | 0.978 | 13% | 1.042 | 1.0 |
| all-at 20% | 1.671 | 1.382 | 76% | 2.367 | 1.0 |
| all-at 50% | 1.628 | 0.980 | 46% | 2.384 | 1.0 |
| all-at 90% | 1.537 | 0.978 | 14% | 2.597 | 1.0 |
| ladder 30%/50%/70%/90% | 1.622 | 1.125 | 62% | 2.823 | 1.8 |

## Out-of-sample check (rank on the first 409 coins, score on the later 410)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| all-at 80% | 1.881 | 1.610 | 17% | 53 |
| ladder 60%/65%/70%/75% | 1.833 | 1.592 | 25% | 136 |
| ladder 60%/65% | 1.833 | 1.591 | 25% | 142 |
| all-at 60% | 1.832 | 1.580 | 25% | 192 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.832 | 1.611 | 59% | 49 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.830 | 1.607 | 52% | 71 |
| ladder 60%/65%/70% | 1.828 | 1.594 | 25% | 119 |
| ladder 60%/65%/70%/75%/80% | 1.824 | 1.582 | 25% | 189 |
| ladder 60%/70% | 1.821 | 1.597 | 25% | 107 |
| all-at 70% | 1.817 | 1.588 | 19% | 155 |
| ladder 60%/70%/80% | 1.813 | 1.574 | 25% | 205 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 10pt | 1.812 | 1.590 | 51% | 149 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 10pt | 1.811 | 1.591 | 54% | 138 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.809 | 1.617 | 59% | 35 |
| ladder 60%/80% | 1.809 | 1.571 | 25% | 210 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| mkt-all-at +2pt | 87.3% | 84.9% (82%–88%) | 1.620 | 1 |
| mkt-ladder +2pt/+4pt | 85.6% | 80.7% (77%–84%) | 1.619 | 2 |
| mkt-ladder +2pt/+12pt | 85.3% | 80.0% (77%–83%) | 1.622 | 4 |
| mkt-ladder +2pt/+7pt | 85.3% | 80.5% (77%–84%) | 1.622 | 3 |
| mkt-ladder +2pt/+4pt/+6pt | 83.6% | 77.1% (73%–80%) | 1.619 | 5 |
| mkt-ladder +2pt/+7pt/+12pt | 83.1% | 76.6% (73%–80%) | 1.623 | 6 |
| mkt-ladder +2pt/+12pt/+22pt | 83.1% | 75.6% (72%–79%) | 1.616 | 8 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 82.6% | 76.1% (72%–79%) | 1.620 | 7 |
| mkt-all-at +5pt | 80.7% | 72.4% (69%–76%) | 1.618 | 25 |
| mkt-ladder +5pt/+10pt | 80.7% | 72.4% (69%–76%) | 1.621 | 21 |
