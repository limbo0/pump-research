# Dev sell-strategy backtest — 2026-12-02T07:12Z

> **Report type: Sell-strategy backtest** (simulation, not facts) · `npm run backtest` · all types: [reports/README.md](../README.md)

**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 2–5 SOL, round amounts (x.00 SOL) left out.
**Fill delay 1 poll(s):** every sell is filled at the price 1 poll(s) (~15 s) after the poll that decided it.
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
| mkt-all-at +2pt | 1.776 (1.701–1.852) | 1.129 | 70% | 2.870 | 1.0 |
| mkt-ladder +2pt/+4pt | 1.775 (1.697–1.852) | 1.129 | 69% | 2.870 | 1.1 |
| mkt-all-at +5pt | 1.775 (1.700–1.858) | 1.136 | 65% | 2.870 | 1.0 |
| mkt-ladder +2pt/+4pt/+6pt | 1.775 (1.698–1.852) | 1.133 | 68% | 2.870 | 1.2 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 1.775 (1.698–1.855) | 1.139 | 67% | 2.870 | 1.2 |
| mkt-ladder +2pt/+7pt | 1.775 (1.699–1.851) | 1.142 | 68% | 2.870 | 1.2 |
| mkt-ladder +2pt/+12pt | 1.774 (1.699–1.854) | 1.148 | 67% | 2.870 | 1.3 |
| mkt-ladder +5pt/+7pt | 1.774 (1.697–1.854) | 1.155 | 65% | 2.870 | 1.1 |
| mkt-ladder +5pt/+10pt | 1.774 (1.696–1.851) | 1.166 | 64% | 2.870 | 1.1 |
| mkt-ladder +5pt/+7pt/+9pt | 1.774 (1.695–1.850) | 1.157 | 64% | 2.870 | 1.1 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 1.661 | 1.349 | 82% | 2.349 | 1.0 |
| all-at 20% | 1.773 | 1.160 | 63% | 2.870 | 1.0 |
| ladder 20%/25% | 1.770 | 1.126 | 62% | 2.870 | 1.1 |
| ladder 20%/30%/40% w=3:2:1 | 1.764 | 1.095 | 62% | 2.870 | 1.3 |
| trail arm 5% drop 2pt | 1.546 | 0.985 | 42% | 2.899 | 1.0 |
| ladder 20%/30%/40% + trail arm 10% drop 5pt | 1.762 | 1.090 | 61% | 2.870 | 1.3 |
| time 2×1min | 1.611 | 0.980 | 37% | 3.436 | 1.7 |
| ladder 20%/30%/40% + deadline 5min | 1.759 | 1.087 | 60% | 2.870 | 1.3 |
| deadline 1min | 1.640 | 0.980 | 38% | 4.006 | 1.0 |
| recover-cost at 20% + ladder 50%/70%/90% | 1.697 | 1.137 | 63% | 3.483 | 2.3 |
| mcap-ladder 40/60/80/100 SOL | 1.738 | 1.037 | 57% | 3.079 | 1.7 |
| ladder 20%/30%/40% + stop-loss 50% | 1.759 | 1.079 | 60% | 2.870 | 1.3 |
| mkt-all-at +2pt | 1.776 | 1.129 | 70% | 2.870 | 1.0 |
| mkt-ladder +2pt/+4pt | 1.775 | 1.129 | 69% | 2.870 | 1.1 |
| value-all-at 1.1x | 1.773 | 1.157 | 62% | 2.870 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (~15 s later, on top of --fill-delay 1); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| sell-immediately | 82.3% (80%–84%) | 69.7% | 1.661 | 1.349 | 0.981 | 1.0 |
| all-at 10% | 82.2% (80%–84%) | 69.1% | 1.677 | 1.342 | 0.979 | 1.0 |
| ladder 10%/15% | 81.8% (79%–84%) | 67.6% | 1.701 | 1.356 | 0.980 | 1.7 |
| ladder 10%/15%/20% | 80.3% (78%–83%) | 66.1% | 1.720 | 1.351 | 0.979 | 2.0 |
| ladder 10%/20% | 80.2% (78%–82%) | 66.5% | 1.716 | 1.352 | 0.980 | 2.0 |
| ladder 10%/20%/30% w=3:2:1 | 80.2% (78%–82%) | 66.3% | 1.713 | 1.321 | 0.980 | 2.1 |
| ladder 10%/30% | 80.0% (78%–82%) | 65.7% | 1.709 | 1.311 | 0.980 | 2.0 |
| ladder 10%/30%/50% w=3:2:1 | 80.0% (78%–82%) | 65.8% | 1.700 | 1.284 | 0.980 | 2.2 |
| ladder 10%/20%/30%/40% w=4:3:2:1 | 79.0% (77%–81%) | 65.1% | 1.720 | 1.307 | 0.979 | 2.3 |
| ladder 10%/30%/50%/70% w=4:3:2:1 | 78.3% (76%–81%) | 64.1% | 1.707 | 1.252 | 0.979 | 2.6 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 1.661 | 1.349 | 82% | 2.349 | 1.0 |
| hold-to-end | 1.383 | 0.978 | 13% | 1.042 | 1.0 |
| all-at 20% | 1.773 | 1.160 | 63% | 2.870 | 1.0 |
| all-at 50% | 1.726 | 0.979 | 40% | 3.024 | 1.0 |
| all-at 90% | 1.519 | 0.978 | 14% | 2.286 | 1.0 |
| ladder 30%/50%/70%/90% | 1.687 | 1.018 | 52% | 3.485 | 1.8 |

## Out-of-sample check (rank on the first 409 coins, score on the later 410)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| all-at 60% | 1.876 | 1.569 | 22% | 269 |
| mkt-all-at +2pt | 1.876 | 1.677 | 65% | 2 |
| ladder 60%/65% | 1.876 | 1.587 | 22% | 250 |
| mkt-ladder +2pt/+4pt | 1.875 | 1.676 | 63% | 3 |
| mkt-ladder +2pt/+4pt/+6pt | 1.875 | 1.676 | 62% | 4 |
| mkt-ladder +2pt/+7pt | 1.874 | 1.675 | 63% | 7 |
| mkt-ladder +2pt/+4pt/+6pt/+8pt | 1.874 | 1.675 | 61% | 5 |
| mkt-ladder +2pt/+12pt | 1.874 | 1.674 | 62% | 11 |
| mkt-all-at +10pt | 1.874 | 1.671 | 53% | 16 |
| mkt-ladder +2pt/+7pt/+12pt | 1.874 | 1.674 | 60% | 12 |
| mkt-ladder +5pt/+10pt | 1.873 | 1.674 | 58% | 8 |
| mkt-all-at +5pt | 1.873 | 1.677 | 59% | 1 |
| mkt-ladder +5pt/+7pt/+9pt | 1.873 | 1.674 | 57% | 9 |
| mkt-ladder +5pt/+7pt/+9pt/+11pt | 1.873 | 1.674 | 56% | 13 |
| mkt-ladder +5pt/+7pt | 1.873 | 1.675 | 59% | 6 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| all-at 10% | 84.4% | 80.0% (77%–83%) | 1.615 | 2 |
| ladder 10%/15% | 83.9% | 79.8% (76%–83%) | 1.623 | 3 |
| sell-immediately | 83.9% | 80.7% (77%–84%) | 1.617 | 1 |
| ladder 10%/20% | 83.4% | 77.1% (73%–80%) | 1.638 | 5 |
| ladder 10%/20%/30% w=3:2:1 | 83.4% | 77.1% (73%–80%) | 1.635 | 6 |
| ladder 10%/30% | 83.1% | 76.8% (73%–80%) | 1.632 | 7 |
| ladder 10%/30%/50% w=3:2:1 | 83.1% | 76.8% (73%–80%) | 1.623 | 8 |
| ladder 10%/15%/20% | 82.6% | 78.0% (75%–81%) | 1.635 | 4 |
| ladder 10%/20%/30%/40% w=4:3:2:1 | 81.9% | 76.1% (72%–79%) | 1.639 | 9 |
| ladder 10%/30%/50%/70% w=4:3:2:1 | 81.2% | 75.4% (72%–79%) | 1.625 | 10 |
