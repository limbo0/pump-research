# Dev sell-strategy backtest — 2026-12-05 22:25 IST

> **Report type: Sell-strategy backtest** (simulation, not facts) · `npm run backtest` · all types: [reports/README.md](../README.md)

**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 2–5 SOL, round amounts only (x.00 SOL).
**Launch cost 0.02 SOL** per coin on top of the dev buy and Pump fees (create rent, tx and priority fees, tips; real 2–5 SOL devs: median 0.02, 75th pct 0.08): results are net of it.
**267 coins** (skipped: 0 duplicate copies, 0 seen late, 0 not followed long enough, 20709 other coin types, 6742 below dev-buy filter).

Runs:
- data/20261202-0824.json.gz (2026-12-02 13:54 IST, 3256 creates, 3256 tracked, 23 ws reconnects)
- data/20261202-1351.json.gz (2026-12-02 19:21 IST, 6055 creates, 6055 tracked, 155 ws reconnects)
- data/20261203-0331.json.gz (2026-12-03 09:01 IST, 3850 creates, 3849 tracked, 156 ws reconnects)
- data/20261203-0834.json.gz (2026-12-03 14:04 IST, 3591 creates, 3591 tracked, 155 ws reconnects)
- data/20261204-0712.json.gz (2026-12-04 12:42 IST, 3852 creates, 3852 tracked, 2 ws reconnects)
- data/20261204-2150.json.gz (2026-12-05 03:20 IST, 7116 creates, 7115 tracked, 1 ws reconnects)

## Every coin type
Peak = highest recorded curve progress (each coin's own starting reserves). Dev = the wallet that bought in the create tx (creator, or the deployer for holder-reward coins). Dev sold = its balance fell within 30 s.

| type | coins | dev bought | peak ≥10% | peak ≥50% | completed | min to complete (median) | dev sold ≤30 s |
|---|---|---|---|---|---|---|---|
| mayhem | 14610 | 98.9% | 40.7% | 5.5% | 1.1% | 3.7 | 59.8% |
| plain SOL | 7009 | 82.3% | 41.2% | 14.6% | 2.2% | 3.1 | 42.8% |
| holder reward | 3123 | 98.7% | 65.0% | 15.3% | 1.0% | 3.3 | 74.6% |
| other quote | 2976 | 77.7% | 50.7% | 9.4% | 0.7% | 3.5 | 59.2% |

## By deployment feature (all coin types)
What the deployer chose vs. what happened, from rules in `src/features.ts` (no API). "Others ≥ bag" = other traders' net buying ever exceeded the coin's own dev bag (without a dev buy: any net buying): below that no sell plan can win. Rows under 20 coins are noise.

| coin type | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| mayhem | 14610 | 66.7% | 5.5% | 1.1% |
| plain SOL | 7009 | 50.1% | 14.6% | 2.2% |
| holder reward | 3123 | 55.3% | 15.3% | 1.0% |
| other quote | 2976 | 53.2% | 9.4% | 0.7% |

| dev buy | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| < 0.5 SOL | 14027 | 67.5% | 5.8% | 1.2% |
| 0.5–2 SOL | 5052 | 50.4% | 6.9% | 0.7% |
| 2–5 SOL | 3185 | 56.8% | 22.2% | 1.7% |
| dev buy (other quote) | 2449 | 53.6% | 9.9% | 0.8% |
| no dev buy | 2107 | 47.7% | 3.4% | 0.9% |
| > 5 SOL | 898 | 47.3% | 44.2% | 6.6% |

| ticker used in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 8393 | 61.9% | 9.4% | 1.3% |
| new ticker | 7139 | 55.1% | 8.6% | 1.0% |
| 5+ before | 6341 | 58.4% | 9.5% | 1.4% |
| 1–4 before | 5845 | 63.9% | 9.9% | 1.5% |

| deployer's coins in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 4+ before | 9895 | 58.0% | 5.5% | 0.7% |
| history unknown | 8393 | 61.9% | 9.4% | 1.3% |
| none before | 5461 | 59.0% | 15.3% | 2.5% |
| 1–3 before | 3969 | 60.6% | 10.5% | 1.0% |

| ticker reuse ±60 min (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ others | 13384 | 61.8% | 10.2% | 1.4% |
| unique ticker | 7927 | 53.1% | 6.4% | 0.8% |
| 1–4 others | 6407 | 63.7% | 11.2% | 1.6% |

| trend role (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| follower | 16859 | 61.4% | 9.5% | 1.4% |
| unique ticker | 7927 | 53.1% | 6.4% | 0.8% |
| first with ticker | 2932 | 68.3% | 16.3% | 2.1% |

| known memecoin ticker | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| other ticker | 27102 | 59.6% | 9.4% | 1.3% |
| reuses a known ticker | 616 | 65.1% | 7.3% | 1.5% |

| deployer's coins in data (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ coins | 20605 | 59.6% | 7.0% | 0.8% |
| 1 coin | 4163 | 64.9% | 21.1% | 3.5% |
| 2–4 coins | 2950 | 53.7% | 8.9% | 1.4% |

| deployer rank (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| deployer's later | 21418 | 58.8% | 7.0% | 0.9% |
| only coin | 4163 | 64.9% | 21.1% | 3.5% |
| deployer's first | 2137 | 59.9% | 9.3% | 1.4% |

| spam / test name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| normal name | 27098 | 60.0% | 9.4% | 1.3% |
| looks spam/test | 620 | 50.6% | 4.4% | 0.5% |

| ticker from name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| ticker matches name | 19798 | 61.7% | 10.0% | 1.4% |
| ticker unrelated | 7920 | 55.0% | 7.6% | 1.0% |

| theme (keywords) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| no keyword | 20531 | 58.9% | 9.3% | 1.3% |
| animal | 3248 | 63.5% | 9.1% | 1.3% |
| crypto/money | 2297 | 61.3% | 9.1% | 1.3% |
| ai/tech | 1244 | 57.8% | 11.8% | 1.2% |
| food | 148 | 73.0% | 6.8% | 1.4% |
| celebrity | 144 | 77.1% | 8.3% | 3.5% |
| politics | 106 | 61.3% | 0.9% | 0.0% |

| script | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| Latin | 27078 | 59.6% | 9.3% | 1.3% |
| Latin + emoji | 336 | 65.5% | 6.5% | 0.9% |
| other | 204 | 65.2% | 12.3% | 0.5% |
| CJK | 60 | 68.3% | 11.7% | 0.0% |
| emoji only | 20 | 50.0% | 5.0% | 0.0% |
| Cyrillic | 18 | 77.8% | 5.6% | 0.0% |
| Arabic/Hebrew | 2 | 100.0% | 0.0% | 0.0% |

| hour (IST) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 12–16 IST | 8315 | 62.1% | 9.7% | 1.2% |
| 04–08 IST | 5544 | 50.6% | 7.4% | 1.2% |
| 20–24 IST | 5049 | 62.7% | 11.2% | 1.5% |
| 08–12 IST | 3817 | 65.2% | 10.5% | 1.6% |
| 16–20 IST | 3422 | 58.1% | 8.0% | 1.1% |
| 00–04 IST | 1571 | 60.7% | 8.0% | 0.8% |

| metadata URI | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| has URI | 25898 | 61.5% | 10.0% | 1.4% |
| no URI | 1820 | 34.6% | 0.0% | 0.0% |

| launch tool (metadata host) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| pump.fun site (ipfs.io) | 17657 | 65.4% | 8.3% | 1.6% |
| Axiom (j7m.io) | 4047 | 47.8% | 10.3% | 0.4% |
| no URI | 1820 | 34.6% | 0.0% | 0.0% |
| other host | 1478 | 55.1% | 11.9% | 1.2% |
| other IPFS/Arweave host | 1399 | 64.8% | 25.0% | 2.6% |
| Uxento | 1069 | 52.4% | 12.9% | 0.6% |
| RapidLaunch | 248 | 68.1% | 14.1% | 0.8% |

Bag: each coin's real dev buy; median 3.057 SOL (fees incl.) = 12.30% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 100.0% | 86.5% |
| 10% | 93.6% | 81.3% |
| 15% | 86.5% | 70.4% |
| 20% | 76.4% | 58.4% |
| 30% | 56.6% | 39.0% |
| 40% | 34.8% | 25.1% |
| 50% | 20.2% | 15.4% |
| 60% | 11.6% | 10.9% |
| 70% | 7.1% | 6.7% |
| 80% | 4.5% | 4.5% |
| 90% | 2.6% | 2.6% |
| 100% | 1.5% | 1.5% |

Completed (migrated): **4 / 267 = 1.5%**; minutes to complete: median 9.7, range 6.8–54.3.
Time of peak (min): median 0.1, 90th percentile 1.1.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 267 creators who bought in the create tx: sold/moved within 30 s **97.0%**, within 5 min 99.6%, ever 100.0%.
Devs whose first sell came at ≥10% progress: 210; the curve climbed ≥10 more points afterwards in 57 (27.1%).
Completion rate when the dev never sold: 0.0% (0/0); when the dev sold: 1.5% (4/267). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.141 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| 0.5–2 SOL | 50 | 2 | 6.5% | 32.0% | 4.0% |
| 2–5 SOL | 217 | 2 | 16.0% | 74.7% | 11.5% |

## All coins — top 25 of 344 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sec-slices 10s | 1.476 (1.401–1.555) | 1.233 | 80% | 2.336 | 1.0 |
| sec-slices 20s | 1.431 (1.350–1.530) | 1.151 | 79% | 2.106 | 1.0 |
| trail arm 10% drop 5pt | 1.427 (1.348–1.513) | 1.149 | 70% | 2.197 | 1.0 |
| trail arm 5% drop 5pt | 1.424 (1.346–1.505) | 1.146 | 71% | 2.197 | 1.0 |
| trail arm 20% drop 5pt | 1.419 (1.338–1.504) | 1.134 | 57% | 2.202 | 1.0 |
| trail arm 20% drop 2pt | 1.419 (1.346–1.501) | 1.221 | 57% | 2.161 | 1.0 |
| sec-slices 5s/10s/20s | 1.411 (1.353–1.476) | 1.231 | 86% | 2.045 | 2.9 |
| trail arm 10% drop 2pt | 1.406 (1.340–1.477) | 1.224 | 73% | 2.114 | 1.0 |
| ladder 50%/70%/90% + trail arm 10% drop 5pt | 1.405 (1.348–1.466) | 1.177 | 71% | 2.116 | 1.3 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.405 (1.351–1.467) | 1.177 | 71% | 2.273 | 1.4 |
| trail arm 5% drop 2pt | 1.401 | 1.218 | 75% | 2.114 | 1.0 |
| trail arm 30% drop 2pt | 1.401 | 0.974 | 41% | 2.215 | 1.0 |
| ladder 50%/70%/90% + trail arm 20% drop 5pt | 1.398 | 1.175 | 57% | 2.134 | 1.3 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.398 | 1.177 | 71% | 2.281 | 1.3 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.397 | 1.175 | 57% | 2.273 | 1.4 |
| trail arm 30% drop 5pt | 1.396 | 0.974 | 41% | 2.213 | 1.0 |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.390 | 1.175 | 57% | 2.281 | 1.4 |
| ladder 30%/50%/70%/90% + trail arm 10% drop 5pt | 1.382 | 1.205 | 75% | 2.042 | 1.9 |
| ladder 30%/50%/70%/90% + trail arm 20% drop 5pt | 1.375 | 1.219 | 69% | 2.042 | 1.9 |
| sec-slices 3s/10s/30s | 1.375 | 1.206 | 87% | 1.934 | 3.0 |
| ladder 30%/50%/70% + trail arm 10% drop 5pt | 1.370 | 1.225 | 75% | 2.015 | 1.8 |
| ladder 50%/70%/90% + trail arm 10% drop 10pt | 1.370 | 1.081 | 65% | 2.064 | 1.4 |
| ladder 30%/40%/50%/60% + trail arm 10% drop 5pt | 1.370 | 1.228 | 75% | 1.951 | 1.9 |
| ladder 20%/40%/60%/80% + trail arm 10% drop 5pt | 1.369 | 1.218 | 81% | 1.974 | 2.1 |
| sec-slices 3s/10s | 1.368 | 1.225 | 83% | 1.933 | 2.0 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| hold-to-end | 1.131 | 0.973 | 10% | 1.003 | 1.0 |
| all-at 95% | 1.342 | 0.973 | 11% | 1.008 | 1.0 |
| ladder 30%/40% | 1.334 | 1.197 | 68% | 1.809 | 1.5 |
| ladder 20%/30%/40% w=1:2:3 | 1.331 | 1.185 | 79% | 1.809 | 1.8 |
| trail arm 10% drop 5pt | 1.427 | 1.149 | 70% | 2.197 | 1.0 |
| ladder 50%/70%/90% + trail arm 10% drop 5pt | 1.405 | 1.177 | 71% | 2.116 | 1.3 |
| time 2×1min | 1.256 | 1.005 | 54% | 1.762 | 1.8 |
| ladder 20%/30%/40% + deadline 15min | 1.327 | 1.238 | 82% | 1.770 | 1.8 |
| deadline 1min | 1.276 | 1.009 | 54% | 1.783 | 1.0 |
| recover-cost at 30% + trail arm 30% drop 5pt | 1.338 | 1.265 | 68% | 1.779 | 1.7 |
| mcap-ladder 40/60/80/100 SOL | 1.317 | 1.084 | 79% | 2.273 | 2.2 |
| ladder 20%/30%/40% + stop-loss 50% | 1.326 | 1.238 | 81% | 1.770 | 1.8 |
| mkt-all-at +20pt | 1.342 | 1.400 | 60% | 1.829 | 1.0 |
| mkt-ladder +10pt/+20pt/+30pt | 1.331 | 1.247 | 81% | 1.809 | 1.9 |
| value-all-at 2x | 1.341 | 0.973 | 32% | 2.333 | 1.0 |
| sec-slices 10s | 1.476 | 1.233 | 80% | 2.336 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (a poll: ~1 s while a coin is < 2 min old, ~5 s for plain SOL coins < 30 min old, ~15 s after that); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| mkt-all-at +2pt | 92.5% (89%–95%) | 91.4% | 1.301 | 1.231 | 1.010 | 1.0 |
| mkt-all-at +2pt or by 30s | 91.4% (88%–94%) | 90.3% | 1.300 | 1.231 | 1.007 | 1.0 |
| mkt-all-at +4pt or by 30s | 91.0% (88%–93%) | 90.3% | 1.306 | 1.237 | 1.006 | 1.0 |
| mkt-ladder +2pt/+4pt/+6pt or by 30s | 91.0% (88%–93%) | 90.6% | 1.305 | 1.232 | 1.006 | 1.1 |
| mkt-all-at +3pt | 90.3% (87%–93%) | 89.5% | 1.303 | 1.236 | 1.016 | 1.0 |
| mkt-ladder +2pt/+12pt | 89.5% (86%–92%) | 89.1% | 1.311 | 1.250 | 0.994 | 1.3 |
| mkt-ladder +2pt/+7pt | 89.5% (86%–92%) | 89.1% | 1.305 | 1.232 | 0.994 | 1.2 |
| mkt-ladder +2pt/+4pt | 89.5% (86%–92%) | 88.8% | 1.303 | 1.232 | 0.994 | 1.1 |
| mkt-all-at +2pt or by 20s | 89.5% (86%–92%) | 89.1% | 1.293 | 1.229 | 0.974 | 1.0 |
| mkt-all-at +4pt or by 20s | 89.1% (86%–92%) | 89.1% | 1.300 | 1.236 | 0.974 | 1.0 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 0.972 | 0.972 | 0% | 0.974 | 1.0 |
| hold-to-end | 1.131 | 0.973 | 10% | 1.003 | 1.0 |
| all-at 20% | 1.311 | 1.260 | 83% | 1.751 | 1.0 |
| all-at 50% | 1.333 | 0.974 | 36% | 2.098 | 1.0 |
| all-at 90% | 1.313 | 0.973 | 11% | 1.011 | 1.0 |
| ladder 30%/50%/70%/90% | 1.303 | 1.085 | 68% | 1.987 | 2.0 |

### By IST day of create (drift check, simulation)

P(profit) per day, for the top plan by P(profit) (mkt-all-at +2pt, and the spec's sell: mkt-all-at +3pt); then the top plan split by whether the deploying
wallet had an earlier coin in our data (any type) or this is its first (as a launch of ours would be). Days cover only the hours collected. Groups under 20 are noise.

| IST day | coins | mkt-all-at +2pt | mkt-all-at +3pt | wallet's first coin | wallet with earlier coins |
|---|---|---|---|---|---|
| 2026-12-02 | 98 | 96.9% (95 of 98; 93%–99%) | 95.9% (94 of 98; 91%–98%) | 95.8% (23 of 24; 83%–99%) | 97.3% (72 of 74; 92%–99%) |
| 2026-12-03 | 89 | 97.8% (87 of 89; 93%–99%) | 94.4% (84 of 89; 89%–97%) | 100.0% (9 of 9; 77%–100%) | 97.5% (78 of 80; 93%–99%) |
| 2026-12-04 | 34 | 97.1% (33 of 34; 88%–99%) | 91.2% (31 of 34; 80%–96%) | 100.0% (4 of 4; 60%–100%) | 96.7% (29 of 30; 86%–99%) |
| 2026-12-05 | 46 | 69.6% (32 of 46; 58%–79%) | 69.6% (32 of 46; 58%–79%) | 100.0% (2 of 2; 42%–100%) | 68.2% (30 of 44; 56%–78%) |

### Market gate (simulation; the outcome is the top plan's P(profit))

Before each coin's create: of this population's coins created in the hour before (≥ 3, their first 20 s over), the share where others' net
buying reached +3 pts within 20 s (observable live then). Gate open = share ≥ the cut; the cut (of 0.5, 0.6, 0.7, 0.8, 0.9) is chosen on the earlier
half of the 249 coins with a known gate (largest open − closed gap), then scored on the later half and without 2026-12-05. "reach" = the coin's own +3 pts within 20 s.

| slice (cut 0.9) | gate open | gate closed |
|---|---|---|
| all coins with a known gate | 96.9% (188 of 194; 94%–98%); reach 94.8% | 74.5% (41 of 55; 64%–83%); reach 72.7% |
| earlier half (cut chosen here) | 97.0% (96 of 99; 93%–99%); reach 94.9% | 92.0% (23 of 25; 78%–97%); reach 88.0% |
| later half | 96.8% (92 of 95; 92%–99%); reach 94.7% | 60.0% (18 of 30; 45%–73%); reach 60.0% |
| without 2026-12-05 | 97.7% (169 of 173; 95%–99%); reach 95.4% | 93.9% (31 of 33; 83%–98%); reach 90.9% |
| wallet's first coin | 95.8% (23 of 24; 83%–99%); reach 91.7% | 100.0% (8 of 8; 75%–100%); reach 87.5% |
| 2026-12-02 | 96.7% (87 of 90; 92%–99%); reach 95.6% | 100.0% (2 of 2; 42%–100%); reach 100.0% |
| 2026-12-03 | 100.0% (60 of 60; 96%–100%); reach 98.3% | 91.3% (21 of 23; 77%–97%); reach 87.0% |
| 2026-12-04 | 95.7% (22 of 23; 83%–99%); reach 87.0% | 100.0% (8 of 8; 75%–100%); reach 100.0% |
| 2026-12-05 | 90.5% (19 of 21; 75%–97%); reach 90.5% | 45.5% (10 of 22; 29%–62%); reach 45.5% |

Every cut (all coins with a known gate): open vs closed.

| cut | gate open | gate closed |
|---|---|---|
| 0.5 | 94.1% (224 of 238; 91%–96%); reach 92.0% | 45.5% (5 of 11; 24%–68%); reach 45.5% |
| 0.6 | 94.5% (224 of 237; 92%–96%); reach 92.4% | 41.7% (5 of 12; 22%–64%); reach 41.7% |
| 0.7 | 95.7% (220 of 230; 93%–97%); reach 93.5% | 47.4% (9 of 19; 30%–65%); reach 47.4% |
| 0.8 | 95.9% (210 of 219; 93%–98%); reach 93.6% | 63.3% (19 of 30; 48%–76%); reach 63.3% |
| 0.9 | 96.9% (188 of 194; 94%–98%); reach 94.8% | 74.5% (41 of 55; 64%–83%); reach 72.7% |

## Out-of-sample check (rank on the first 133 coins, score on the later 134)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| trail arm 20% drop 2pt | 1.501 | 1.337 | 48% | 15 |
| sec-slices 10s | 1.492 | 1.460 | 78% | 1 |
| trail arm 30% drop 2pt | 1.476 | 1.326 | 36% | 21 |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.465 | 1.314 | 49% | 25 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.465 | 1.331 | 66% | 19 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.465 | 1.329 | 49% | 20 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.464 | 1.346 | 66% | 13 |
| ladder 50%/70%/90% + trail arm 20% drop 5pt | 1.462 | 1.334 | 49% | 17 |
| ladder 50%/70%/90% + trail arm 10% drop 5pt | 1.460 | 1.351 | 66% | 11 |
| sec-slices 20s | 1.451 | 1.412 | 72% | 2 |
| ladder 50%/70%/90% + trail arm 10% drop 10pt | 1.449 | 1.292 | 59% | 46 |
| all-at 95% | 1.448 | 1.237 | 10% | 222 |
| trail arm 20% drop 5pt | 1.448 | 1.390 | 48% | 5 |
| trail arm 10% drop 5pt | 1.448 | 1.406 | 66% | 4 |
| trail arm 10% drop 2pt | 1.446 | 1.366 | 69% | 8 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| mkt-all-at +2pt | 96.2% | 88.8% (84%–93%) | 1.280 | 1 |
| mkt-ladder +2pt/+4pt/+6pt or by 30s | 95.5% | 86.6% (81%–91%) | 1.284 | 6 |
| mkt-all-at +4pt or by 30s | 95.5% | 86.6% (81%–91%) | 1.287 | 4 |
| mkt-all-at +2pt or by 30s | 95.5% | 87.3% (82%–91%) | 1.279 | 3 |
| mkt-all-at +3pt | 93.2% | 87.3% (82%–91%) | 1.285 | 2 |
| mkt-all-at +4pt or by 20s | 93.2% | 85.1% (79%–89%) | 1.286 | 10 |
| mkt-all-at +2pt or by 20s | 93.2% | 85.8% (80%–90%) | 1.278 | 9 |
| mkt-ladder +2pt/+12pt | 92.5% | 86.6% (81%–91%) | 1.285 | 5 |
| mkt-ladder +2pt/+7pt | 92.5% | 86.6% (81%–91%) | 1.283 | 8 |
| mkt-ladder +2pt/+4pt | 92.5% | 86.6% (81%–91%) | 1.283 | 7 |
