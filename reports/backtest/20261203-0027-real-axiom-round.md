# Dev sell-strategy backtest — 2026-12-03 00:27 IST

> **Report type: Sell-strategy backtest** (simulation, not facts) · `npm run backtest` · all types: [reports/README.md](../README.md)

**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 2–5 SOL, round amounts only (x.00 SOL).
**Launch cost 0.02 SOL** per coin on top of the dev buy and Pump fees (create rent, tx and priority fees, tips; real 2–5 SOL devs: median 0.02, 75th pct 0.08): results are net of it.
**98 coins** (skipped: 0 duplicate copies, 0 seen late, 0 not followed long enough, 6704 other coin types, 2509 below dev-buy filter).

Runs:
- data/20261202-0824.json.gz (2026-12-02 13:54 IST, 3256 creates, 3256 tracked, 23 ws reconnects)
- data/20261202-1351.json.gz (2026-12-02 19:21 IST, 6055 creates, 6055 tracked, 155 ws reconnects)

## Every coin type
Peak = highest recorded curve progress (each coin's own starting reserves). Dev = the wallet that bought in the create tx (creator, or the deployer for holder-reward coins). Dev sold = its balance fell within 30 s.

| type | coins | dev bought | peak ≥10% | peak ≥50% | completed | min to complete (median) | dev sold ≤30 s |
|---|---|---|---|---|---|---|---|
| mayhem | 4450 | 98.7% | 43.4% | 4.4% | 0.9% | 3.9 | 57.9% |
| plain SOL | 2607 | 82.5% | 45.3% | 18.8% | 2.6% | 3.4 | 44.0% |
| holder reward | 1195 | 98.7% | 74.1% | 17.6% | 1.2% | 1.7 | 83.4% |
| other quote | 1059 | 63.6% | 49.5% | 8.4% | 0.8% | 0.7 | 55.6% |

## By deployment feature (all coin types)
What the deployer chose vs. what happened, from rules in `src/features.ts` (no API). "Others ≥ bag" = other traders' net buying ever exceeded the coin's own dev bag (without a dev buy: any net buying): below that no sell plan can win. Rows under 20 coins are noise.

| coin type | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| mayhem | 4450 | 73.2% | 4.4% | 0.9% |
| plain SOL | 2607 | 52.8% | 18.8% | 2.6% |
| holder reward | 1195 | 63.7% | 17.6% | 1.2% |
| other quote | 1059 | 53.0% | 8.4% | 0.8% |

| dev buy | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| < 0.5 SOL | 4554 | 70.3% | 5.2% | 1.2% |
| 0.5–2 SOL | 1613 | 57.7% | 9.6% | 1.1% |
| 2–5 SOL | 1172 | 70.8% | 28.0% | 1.9% |
| no dev buy | 916 | 49.6% | 4.4% | 1.0% |
| dev buy (other quote) | 709 | 49.9% | 8.6% | 0.7% |
| > 5 SOL | 347 | 53.3% | 47.0% | 6.3% |

| ticker used in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 2936 | 62.6% | 9.3% | 1.2% |
| new ticker | 2333 | 61.3% | 9.9% | 0.9% |
| 1–4 before | 2078 | 68.0% | 11.4% | 1.9% |
| 5+ before | 1964 | 64.8% | 12.5% | 1.7% |

| deployer's coins in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 4+ before | 2989 | 68.7% | 6.2% | 0.8% |
| history unknown | 2936 | 62.6% | 9.3% | 1.2% |
| none before | 2018 | 60.8% | 18.5% | 2.9% |
| 1–3 before | 1368 | 61.3% | 11.3% | 0.7% |

| ticker reuse ±60 min (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ others | 4254 | 65.3% | 12.7% | 1.7% |
| unique ticker | 2814 | 58.0% | 6.3% | 0.7% |
| 1–4 others | 2243 | 68.9% | 11.9% | 1.7% |

| trend role (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| follower | 5480 | 65.3% | 11.2% | 1.6% |
| unique ticker | 2814 | 58.0% | 6.3% | 0.7% |
| first with ticker | 1017 | 73.3% | 19.1% | 2.1% |

| known memecoin ticker | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| other ticker | 9091 | 63.8% | 10.6% | 1.4% |
| reuses a known ticker | 220 | 72.7% | 10.5% | 2.3% |

| deployer's coins in data (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 5+ coins | 6261 | 65.3% | 7.1% | 0.8% |
| 1 coin | 1788 | 65.2% | 24.1% | 4.0% |
| 2–4 coins | 1262 | 55.5% | 8.6% | 0.7% |

| deployer rank (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| deployer's later | 6679 | 64.1% | 7.1% | 0.7% |
| only coin | 1788 | 65.2% | 24.1% | 4.0% |
| deployer's first | 844 | 60.8% | 9.7% | 1.1% |

| spam / test name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| normal name | 9056 | 64.3% | 10.8% | 1.4% |
| looks spam/test | 255 | 52.5% | 2.7% | 0.0% |

| ticker from name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| ticker matches name | 6685 | 66.2% | 11.7% | 1.5% |
| ticker unrelated | 2626 | 58.4% | 7.6% | 1.1% |

| theme (keywords) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| no keyword | 7244 | 63.2% | 10.7% | 1.4% |
| animal | 1039 | 65.4% | 9.0% | 1.1% |
| crypto/money | 792 | 68.4% | 12.1% | 1.5% |
| ai/tech | 130 | 63.1% | 14.6% | 1.5% |
| politics | 45 | 68.9% | 0.0% | 0.0% |
| celebrity | 33 | 60.6% | 12.1% | 6.1% |
| food | 28 | 85.7% | 0.0% | 0.0% |

| script | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| Latin | 9145 | 63.9% | 10.6% | 1.4% |
| other | 67 | 67.2% | 10.4% | 0.0% |
| Latin + emoji | 56 | 71.4% | 5.4% | 1.8% |
| CJK | 34 | 61.8% | 11.8% | 0.0% |
| emoji only | 6 | 66.7% | 0.0% | 0.0% |
| Cyrillic | 3 | 66.7% | 0.0% | 0.0% |

| hour (IST) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 20–24 IST | 5049 | 62.7% | 11.2% | 1.5% |
| 12–16 IST | 2256 | 67.4% | 10.4% | 1.2% |
| 16–20 IST | 2006 | 63.2% | 9.1% | 1.3% |

| metadata URI | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| has URI | 8758 | 64.7% | 11.2% | 1.5% |
| no URI | 553 | 52.6% | 0.0% | 0.0% |

| launch tool (metadata host) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| pump.fun site (ipfs.io) | 5805 | 67.1% | 8.4% | 1.6% |
| Axiom (j7m.io) | 1510 | 52.9% | 11.7% | 0.5% |
| no URI | 553 | 52.6% | 0.0% | 0.0% |
| other IPFS/Arweave host | 547 | 63.6% | 30.9% | 3.1% |
| other host | 515 | 68.3% | 20.6% | 2.1% |
| Uxento | 253 | 68.8% | 13.4% | 1.2% |
| RapidLaunch | 128 | 75.8% | 10.9% | 0.0% |

Bag: each coin's real dev buy; median 3.057 SOL (fees incl.) = 12.30% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 100.0% | 91.8% |
| 10% | 95.9% | 87.8% |
| 15% | 90.8% | 74.5% |
| 20% | 80.6% | 65.3% |
| 30% | 57.1% | 44.9% |
| 40% | 36.7% | 30.6% |
| 50% | 25.5% | 18.4% |
| 60% | 13.3% | 12.2% |
| 70% | 9.2% | 8.2% |
| 80% | 6.1% | 6.1% |
| 90% | 5.1% | 5.1% |
| 100% | 2.0% | 2.0% |

Completed (migrated): **2 / 98 = 2.0%**; minutes to complete: median 54.3, range 6.8–54.3.
Time of peak (min): median 0.1, 90th percentile 1.8.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 98 creators who bought in the create tx: sold/moved within 30 s **96.9%**, within 5 min 99.0%, ever 100.0%.
Devs whose first sell came at ≥10% progress: 79; the curve climbed ≥10 more points afterwards in 24 (30.4%).
Completion rate when the dev never sold: 0.0% (0/0); when the dev sold: 2.0% (2/98). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.174 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| 0.5–2 SOL | 20 | 2 | 8.2% | 45.0% | 10.0% |
| 2–5 SOL | 78 | 2 | 16.0% | 79.5% | 12.8% |

## All coins — top 25 of 344 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| trail arm 20% drop 2pt | 1.493 (1.397–1.591) | 1.361 | 65% | 2.215 | 1.0 |
| sec-slices 10s | 1.476 (1.371–1.584) | 1.263 | 84% | 2.345 | 1.0 |
| all-at 95% | 1.472 (1.199–1.771) | 0.973 | 13% | 1.183 | 1.0 |
| trail arm 30% drop 2pt | 1.459 (1.358–1.571) | 0.975 | 47% | 2.251 | 1.0 |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.454 (1.363–1.547) | 1.241 | 64% | 2.439 | 1.4 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.453 (1.368–1.544) | 1.225 | 76% | 2.439 | 1.3 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.451 (1.362–1.546) | 1.241 | 64% | 2.332 | 1.4 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.450 (1.367–1.545) | 1.225 | 76% | 2.332 | 1.4 |
| ladder 50%/70%/90% + trail arm 20% drop 5pt | 1.447 (1.359–1.544) | 1.241 | 64% | 2.372 | 1.4 |
| all-at 90% | 1.444 (1.201–1.724) | 0.973 | 13% | 1.183 | 1.0 |
| ladder 50%/70%/90% + trail arm 10% drop 5pt | 1.443 | 1.225 | 76% | 2.135 | 1.3 |
| ladder 30%/40%/50%/60% + trail arm 20% drop 5pt | 1.437 | 1.311 | 73% | 2.119 | 2.0 |
| ladder 30%/40%/50%/60% + trail arm 10% drop 5pt | 1.436 | 1.272 | 80% | 2.119 | 2.0 |
| trail arm 10% drop 2pt | 1.434 | 1.318 | 79% | 2.114 | 1.0 |
| trail arm 5% drop 2pt | 1.434 | 1.318 | 81% | 2.114 | 1.0 |
| ladder 50%/70%/90% + trail arm 10% drop 10pt | 1.423 | 1.142 | 70% | 2.135 | 1.4 |
| ladder 30%/40%/50% + trail arm 10% drop 5pt | 1.423 | 1.272 | 80% | 1.960 | 1.8 |
| value-all-at 1.5x | 1.422 | 1.514 | 54% | 1.960 | 1.0 |
| ladder 30%/40%/50% + trail arm 20% drop 5pt | 1.422 | 1.331 | 73% | 1.960 | 1.8 |
| mcap-ladder 100/200/300 SOL | 1.421 | 0.973 | 27% | 1.705 | 1.3 |
| ladder 30%/50%/70%/90% + trail arm 10% drop 5pt | 1.419 | 1.254 | 80% | 2.152 | 1.9 |
| ladder 30%/50%/70% + trail arm 10% drop 5pt | 1.419 | 1.263 | 80% | 2.116 | 1.8 |
| ladder 30%/50%/70%/90% + trail arm 20% drop 5pt | 1.418 | 1.272 | 73% | 2.152 | 1.9 |
| ladder 20%/40%/60%/80% + trail arm 20% drop 5pt | 1.418 | 1.272 | 88% | 2.088 | 2.3 |
| ladder 50%/70%/90% + trail arm 20% drop 10pt | 1.418 | 1.142 | 63% | 2.135 | 1.4 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| hold-to-end | 1.214 | 0.973 | 13% | 1.034 | 1.0 |
| all-at 95% | 1.472 | 0.973 | 13% | 1.183 | 1.0 |
| ladder 40%/45% | 1.412 | 1.260 | 51% | 1.972 | 1.2 |
| ladder 20%/30%/40% w=1:2:3 | 1.399 | 1.221 | 85% | 1.874 | 1.9 |
| trail arm 20% drop 2pt | 1.493 | 1.361 | 65% | 2.215 | 1.0 |
| ladder 50%/60%/70% + trail arm 20% drop 5pt | 1.454 | 1.241 | 64% | 2.439 | 1.4 |
| time 4×10min | 1.362 | 0.974 | 18% | 1.210 | 1.8 |
| ladder 50%/70%/90% + deadline 30min | 1.403 | 0.974 | 39% | 2.490 | 1.5 |
| deadline 30min | 1.378 | 0.973 | 16% | 1.126 | 1.0 |
| recover-cost at 40% + ladder 60%/80%/95% | 1.408 | 1.308 | 51% | 1.639 | 1.6 |
| mcap-ladder 100/200/300 SOL | 1.421 | 0.973 | 27% | 1.705 | 1.3 |
| ladder 20%/40%/60%/80% + stop-loss 50% | 1.399 | 1.109 | 88% | 2.292 | 2.4 |
| mkt-all-at +30pt | 1.414 | 0.975 | 47% | 2.019 | 1.0 |
| mkt-ladder +10pt/+20pt/+30pt/+40pt | 1.387 | 1.233 | 88% | 1.872 | 2.4 |
| value-all-at 1.5x | 1.422 | 1.514 | 54% | 1.960 | 1.0 |
| sec-slices 10s | 1.476 | 1.263 | 84% | 2.345 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (a poll: ~1 s while a coin is < 2 min old, ~5 s for plain SOL coins < 30 min old, ~15 s after that); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| mkt-all-at +2pt | 96.9% (93%–99%) | 96.9% | 1.330 | 1.249 | 1.032 | 1.0 |
| mkt-all-at +4pt or by 30s | 95.9% (91%–98%) | 95.9% | 1.337 | 1.250 | 1.053 | 1.0 |
| mkt-ladder +2pt/+4pt/+6pt or by 30s | 95.9% (91%–98%) | 95.9% | 1.337 | 1.250 | 1.068 | 1.1 |
| mkt-all-at +2pt or by 30s | 95.9% (91%–98%) | 95.9% | 1.330 | 1.249 | 1.032 | 1.0 |
| mkt-all-at +3pt | 95.9% (91%–98%) | 95.9% | 1.330 | 1.249 | 1.032 | 1.0 |
| mkt-ladder +2pt/+12pt | 94.9% (90%–97%) | 94.9% | 1.346 | 1.260 | 1.005 | 1.3 |
| mkt-ladder +2pt/+7pt | 94.9% (90%–97%) | 94.9% | 1.337 | 1.250 | 1.058 | 1.1 |
| mkt-ladder +2pt/+4pt | 94.9% (90%–97%) | 94.9% | 1.333 | 1.250 | 1.053 | 1.1 |
| mkt-all-at +4pt or by 20s | 93.9% (89%–97%) | 93.9% | 1.320 | 1.249 | 1.032 | 1.0 |
| mkt-all-at +2pt or by 20s | 93.9% (89%–97%) | 93.9% | 1.313 | 1.246 | 1.029 | 1.0 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 0.972 | 0.972 | 0% | 0.974 | 1.0 |
| hold-to-end | 1.214 | 0.973 | 13% | 1.034 | 1.0 |
| all-at 20% | 1.352 | 1.267 | 91% | 1.809 | 1.0 |
| all-at 50% | 1.389 | 0.974 | 38% | 2.333 | 1.0 |
| all-at 90% | 1.444 | 0.973 | 13% | 1.183 | 1.0 |
| ladder 30%/50%/70%/90% | 1.385 | 1.095 | 73% | 2.142 | 2.1 |

## Out-of-sample check (rank on the first 49 coins, score on the later 49)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| time 4×10min | 1.592 | 1.133 | 20% | 336 |
| deadline 30min | 1.591 | 1.165 | 20% | 323 |
| time 6×10min | 1.577 | 1.139 | 20% | 333 |
| time 6×5min | 1.570 | 1.146 | 16% | 329 |
| time 2×10min | 1.566 | 1.136 | 18% | 334 |
| trail arm 50% drop 20pt | 1.563 | 1.229 | 20% | 303 |
| deadline 20min | 1.548 | 1.062 | 14% | 340 |
| time 4×5min | 1.542 | 1.145 | 18% | 330 |
| deadline 10min | 1.511 | 1.188 | 18% | 319 |
| time 2×5min | 1.502 | 1.174 | 18% | 321 |
| mcap-ladder 100/200/300 SOL | 1.499 | 1.344 | 24% | 222 |
| all-at 90% | 1.493 | 1.396 | 14% | 77 |
| time 6×2min | 1.471 | 1.199 | 22% | 315 |
| trail arm 20% drop 2pt | 1.454 | 1.533 | 69% | 1 |
| mcap-ladder 60/120/240/360 SOL | 1.452 | 1.336 | 57% | 241 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| mkt-all-at +2pt | 100.0% | 93.9% (86%–98%) | 1.313 | 4 |
| mkt-ladder +2pt/+12pt | 98.0% | 91.8% (83%–96%) | 1.332 | 10 |
| mkt-ladder +2pt/+7pt | 98.0% | 91.8% (83%–96%) | 1.323 | 13 |
| mkt-ladder +2pt/+4pt/+6pt or by 30s | 98.0% | 93.9% (86%–98%) | 1.325 | 3 |
| mkt-all-at +2pt or by 30s | 98.0% | 93.9% (86%–98%) | 1.313 | 7 |
| mkt-all-at +3pt | 98.0% | 93.9% (86%–98%) | 1.313 | 5 |
| mkt-all-at +4pt or by 30s | 98.0% | 93.9% (86%–98%) | 1.327 | 2 |
| mkt-ladder +2pt/+4pt | 98.0% | 91.8% (83%–96%) | 1.319 | 14 |
| mkt-ladder +5pt/+10pt | 93.9% | 89.8% (80%–95%) | 1.332 | 63 |
| mkt-ladder +5pt/+10pt/+15pt | 93.9% | 89.8% (80%–95%) | 1.339 | 59 |
