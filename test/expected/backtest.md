
**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **1 SOL** at launch. Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, creator's own buy ≥ 0 SOL.
**172 coins** (skipped: 20 duplicate copies, 0 seen late, 0 not followed long enough, 67 other coin types, 0 below dev-buy filter).

Runs:
- test/fixtures/runs/all-types-sample.json.gz (2026-11-29 20:05 IST, 77 creates, 77 tracked, 0 ws reconnects)
- test/fixtures/runs/overlap-copy.json.gz (2026-11-29 11:10 IST, 3016 creates, 806 tracked, 0 ws reconnects)
- test/fixtures/runs/plain-sample.json.gz (2026-11-29 11:10 IST, 3016 creates, 806 tracked, 0 ws reconnects)

## Every coin type
Peak = highest recorded curve progress (each coin's own starting reserves). Dev = the wallet that bought in the create tx (creator, or the deployer for holder-reward coins). Dev sold = its balance fell within 30 s.

| type | coins | dev bought | peak ≥10% | peak ≥50% | completed | min to complete (median) | dev sold ≤30 s |
|---|---|---|---|---|---|---|---|
| plain SOL | 172 | 81.4% | 44.2% | 12.8% | 2.9% | 0.9 | 40.0% |
| mayhem | 39 | 100.0% | 35.9% | 0.0% | 0.0% | — | 48.7% |
| holder reward | 19 | 100.0% | 94.7% | 15.8% | 0.0% | — | 100.0% |
| other quote | 9 | 88.9% | 22.2% | 0.0% | 0.0% | — | 37.5% |

## By deployment feature (all coin types)
What the deployer chose vs. what happened, from rules in `src/features.ts` (no API). "Others ≥ bag" = other traders' net buying ever exceeded our 1 SOL bag (4.3% progress): below that no sell plan can win. Rows under 20 coins are noise.

| coin type | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| plain SOL | 172 | 39.0% | 12.8% | 2.9% |
| mayhem | 39 | 33.3% | 0.0% | 0.0% |
| holder reward | 19 | 94.7% | 15.8% | 0.0% |
| other quote | 9 | 44.4% | 0.0% | 0.0% |

| dev buy | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| < 0.5 SOL | 92 | 18.5% | 3.3% | 1.1% |
| 2–5 SOL | 54 | 74.1% | 16.7% | 0.0% |
| 0.5–2 SOL | 40 | 60.0% | 10.0% | 0.0% |
| no dev buy | 33 | 15.2% | 6.1% | 3.0% |
| > 5 SOL | 12 | 100.0% | 58.3% | 25.0% |
| dev buy (other quote) | 8 | 50.0% | 0.0% | 0.0% |

| ticker used in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 126 | 50.8% | 11.1% | 1.6% |
| new ticker | 89 | 37.1% | 11.2% | 3.4% |
| 1–4 before | 14 | 21.4% | 7.1% | 0.0% |
| 5+ before | 10 | 20.0% | 0.0% | 0.0% |

| deployer's coins in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 126 | 50.8% | 11.1% | 1.6% |
| none before | 89 | 33.7% | 11.2% | 3.4% |
| 1–3 before | 23 | 30.4% | 0.0% | 0.0% |
| 4+ before | 1 | 100.0% | 100.0% | 0.0% |

| ticker reuse ±60 min (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| unique ticker | 154 | 40.3% | 10.4% | 1.9% |
| 1–4 others | 60 | 53.3% | 10.0% | 1.7% |
| 5+ others | 25 | 32.0% | 12.0% | 4.0% |

| trend role (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| unique ticker | 154 | 40.3% | 10.4% | 1.9% |
| follower | 57 | 40.4% | 3.5% | 0.0% |
| first with ticker | 28 | 60.7% | 25.0% | 7.1% |

| known memecoin ticker | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| other ticker | 235 | 42.6% | 10.6% | 2.1% |
| reuses a known ticker | 4 | 50.0% | 0.0% | 0.0% |

| deployer's coins in data (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 1 coin | 153 | 42.5% | 12.4% | 3.3% |
| 2–4 coins | 59 | 39.0% | 8.5% | 0.0% |
| 5+ coins | 27 | 51.9% | 3.7% | 0.0% |

| deployer rank (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| only coin | 153 | 42.5% | 12.4% | 3.3% |
| deployer's later | 58 | 43.1% | 5.2% | 0.0% |
| deployer's first | 28 | 42.9% | 10.7% | 0.0% |

| spam / test name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| normal name | 236 | 42.8% | 10.6% | 2.1% |
| looks spam/test | 3 | 33.3% | 0.0% | 0.0% |

| ticker from name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| ticker matches name | 187 | 49.2% | 11.8% | 2.1% |
| ticker unrelated | 52 | 19.2% | 5.8% | 1.9% |

| theme (keywords) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| no keyword | 179 | 42.5% | 11.7% | 1.7% |
| animal | 27 | 40.7% | 3.7% | 3.7% |
| crypto/money | 22 | 59.1% | 13.6% | 4.5% |
| celebrity | 5 | 0.0% | 0.0% | 0.0% |
| ai/tech | 3 | 66.7% | 0.0% | 0.0% |
| food | 2 | 0.0% | 0.0% | 0.0% |
| politics | 1 | 0.0% | 0.0% | 0.0% |

| script | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| Latin | 238 | 42.9% | 10.5% | 2.1% |
| Latin + emoji | 1 | 0.0% | 0.0% | 0.0% |

| hour (IST) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 12–16 IST | 117 | 34.2% | 9.4% | 2.6% |
| 20–24 IST | 77 | 54.5% | 9.1% | 2.6% |
| 08–12 IST | 45 | 44.4% | 15.6% | 0.0% |

| metadata URI | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| not recorded | 162 | 37.0% | 11.1% | 1.9% |
| has URI | 77 | 54.5% | 9.1% | 2.6% |

| launch tool (metadata host) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| not recorded | 162 | 37.0% | 11.1% | 1.9% |
| pump.fun site (ipfs.io) | 48 | 39.6% | 6.3% | 4.2% |
| Axiom (j7m.io) | 15 | 93.3% | 13.3% | 0.0% |
| RapidLaunch | 6 | 33.3% | 0.0% | 0.0% |
| Uxento | 3 | 100.0% | 33.3% | 0.0% |
| other host | 3 | 66.7% | 0.0% | 0.0% |
| other IPFS/Arweave host | 2 | 100.0% | 50.0% | 0.0% |

Bag: 34,199,203.154 tokens = 3.42% of supply = 4.31% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 51.2% | 39.0% |
| 10% | 44.2% | 32.6% |
| 15% | 32.0% | 27.9% |
| 20% | 27.3% | 25.0% |
| 30% | 23.3% | 19.2% |
| 40% | 16.3% | 15.1% |
| 50% | 12.8% | 10.5% |
| 60% | 7.6% | 7.6% |
| 70% | 6.4% | 5.8% |
| 80% | 5.2% | 4.7% |
| 90% | 2.9% | 2.9% |
| 100% | 2.9% | 2.9% |

Completed (migrated): **5 / 172 = 2.9%**; minutes to complete: median 0.9, range 0.1–6.2.
Time of peak (min): median 0.1, 90th percentile 2.5.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 140 creators who bought in the create tx: sold/moved within 30 s **40.0%**, within 5 min 77.9%, ever 88.6%.
Devs whose first sell came at ≥10% progress: 33; the curve climbed ≥10 more points afterwards in 9 (27.3%).
Completion rate when the dev never sold: 12.5% (2/16); when the dev sold: 1.6% (2/124). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.041 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| no dev buy | 13 | 11 | 1.0% | 15.4% | 0.0% |
| < 0.5 SOL | 65 | 26 | 0.0% | 6.2% | 3.1% |
| 0.5–2 SOL | 28 | 8 | 5.2% | 35.7% | 10.7% |
| 2–5 SOL | 36 | 10 | 14.2% | 58.3% | 25.0% |
| > 5 SOL | 9 | 11 | 15.0% | 55.6% | 44.4% |

## All coins — top 25 of 344 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| trail arm 5% drop 2pt | 1.379 (1.205–1.581) | 0.978 | 31% | 1.697 | 1.0 |
| trail arm 10% drop 2pt | 1.377 (1.201–1.582) | 0.978 | 27% | 1.697 | 1.0 |
| trail arm 20% drop 2pt | 1.375 (1.205–1.570) | 0.978 | 24% | 1.697 | 1.0 |
| trail arm 30% drop 2pt | 1.374 (1.197–1.583) | 0.978 | 18% | 1.759 | 1.0 |
| deadline 1min | 1.373 (1.203–1.575) | 0.978 | 26% | 1.777 | 1.0 |
| time 2×1min | 1.364 (1.195–1.563) | 0.978 | 24% | 1.790 | 1.4 |
| recover-cost at 15% + trail arm 15% drop 5pt | 1.364 (1.204–1.552) | 0.978 | 32% | 1.617 | 1.3 |
| trail arm 5% drop 5pt | 1.361 (1.188–1.555) | 0.978 | 27% | 1.697 | 1.0 |
| trail arm 10% drop 5pt | 1.360 (1.191–1.571) | 0.978 | 26% | 1.697 | 1.0 |
| recover-cost at 30% + trail arm 30% drop 5pt | 1.359 (1.186–1.562) | 0.978 | 21% | 1.815 | 1.2 |
| sec-slices 20s | 1.358 | 0.979 | 36% | 1.908 | 1.0 |
| trail arm 20% drop 5pt | 1.357 | 0.978 | 24% | 1.697 | 1.0 |
| recover-cost at 20% + trail arm 20% drop 5pt | 1.356 | 0.978 | 26% | 1.617 | 1.2 |
| deadline 2min | 1.356 | 0.978 | 18% | 1.522 | 1.0 |
| value-all-at 1.2x | 1.355 | 0.978 | 32% | 1.841 | 1.0 |
| trail arm 30% drop 5pt | 1.355 | 0.978 | 18% | 1.750 | 1.0 |
| all-at 15% | 1.354 | 0.978 | 32% | 1.841 | 1.0 |
| mkt-ladder +10pt/+12pt | 1.354 | 0.978 | 33% | 1.841 | 1.0 |
| mkt-all-at +10pt | 1.353 | 0.978 | 33% | 1.841 | 1.0 |
| mkt-ladder +5pt/+7pt/+9pt/+11pt | 1.353 | 0.978 | 37% | 1.841 | 1.1 |
| mkt-ladder +5pt/+10pt | 1.353 | 0.978 | 38% | 1.841 | 1.1 |
| ladder 20%/30%/40% + trail arm 10% drop 5pt | 1.353 | 0.978 | 28% | 1.912 | 1.2 |
| mkt-all-at +5pt | 1.353 | 0.978 | 38% | 1.841 | 1.0 |
| mkt-ladder +5pt/+7pt/+9pt | 1.353 | 0.978 | 38% | 1.841 | 1.1 |
| ladder 10%/15% | 1.353 | 0.978 | 37% | 1.841 | 1.1 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| hold-to-end | 1.184 | 0.978 | 9% | 0.990 | 1.0 |
| all-at 15% | 1.354 | 0.978 | 32% | 1.841 | 1.0 |
| ladder 10%/15% | 1.353 | 0.978 | 37% | 1.841 | 1.1 |
| ladder 10%/20%/30% w=1:2:3 | 1.350 | 0.978 | 34% | 1.870 | 1.3 |
| trail arm 5% drop 2pt | 1.379 | 0.978 | 31% | 1.697 | 1.0 |
| ladder 20%/30%/40% + trail arm 10% drop 5pt | 1.353 | 0.978 | 28% | 1.912 | 1.2 |
| time 2×1min | 1.364 | 0.978 | 24% | 1.790 | 1.4 |
| ladder 20%/30%/40% + deadline 15min | 1.349 | 0.978 | 27% | 2.012 | 1.2 |
| deadline 1min | 1.373 | 0.978 | 26% | 1.777 | 1.0 |
| recover-cost at 15% + trail arm 15% drop 5pt | 1.364 | 0.978 | 32% | 1.617 | 1.3 |
| mcap-ladder 40/60/80/100 SOL | 1.333 | 0.978 | 25% | 1.604 | 1.3 |
| ladder 20%/30%/40% + stop-loss 50% | 1.348 | 0.978 | 26% | 2.012 | 1.2 |
| mkt-all-at +10pt | 1.353 | 0.978 | 33% | 1.841 | 1.0 |
| mkt-ladder +10pt/+12pt | 1.354 | 0.978 | 33% | 1.841 | 1.0 |
| value-all-at 1.2x | 1.355 | 0.978 | 32% | 1.841 | 1.0 |
| sec-slices 20s | 1.358 | 0.979 | 36% | 1.908 | 1.0 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (a poll: ~15 s); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| mkt-all-at +2pt | 44.2% (38%–50%) | 39.0% | 1.344 | 0.978 | 0.978 | 1.0 |
| mkt-all-at +2pt or by 30s | 42.4% (36%–49%) | 38.4% | 1.342 | 0.979 | 0.978 | 1.0 |
| mkt-ladder +2pt/+12pt | 41.3% (35%–48%) | 33.7% | 1.349 | 0.978 | 0.978 | 1.2 |
| mkt-ladder +2pt/+7pt | 41.3% (35%–48%) | 34.9% | 1.348 | 0.978 | 0.978 | 1.1 |
| mkt-ladder +2pt/+4pt | 41.3% (35%–48%) | 36.0% | 1.344 | 0.978 | 0.978 | 1.1 |
| mkt-all-at +2pt or by 20s | 41.3% (35%–48%) | 38.4% | 1.342 | 0.979 | 0.978 | 1.0 |
| mkt-ladder +2pt/+4pt/+6pt or by 30s | 40.7% (35%–47%) | 37.2% | 1.344 | 0.979 | 0.978 | 1.1 |
| mkt-all-at +3pt | 40.7% (35%–47%) | 36.0% | 1.343 | 0.978 | 0.978 | 1.0 |
| mkt-all-at +4pt or by 30s | 40.7% (35%–47%) | 36.6% | 1.343 | 0.979 | 0.978 | 1.0 |
| mkt-all-at +2pt or by 10s | 40.7% (35%–47%) | 38.4% | 1.295 | 0.981 | 0.978 | 1.0 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 0.978 | 0.978 | 0% | 0.978 | 1.0 |
| hold-to-end | 1.184 | 0.978 | 9% | 0.990 | 1.0 |
| all-at 20% | 1.345 | 0.978 | 26% | 1.841 | 1.0 |
| all-at 50% | 1.312 | 0.978 | 14% | 1.984 | 1.0 |
| all-at 90% | 1.255 | 0.978 | 9% | 0.990 | 1.0 |
| ladder 30%/50%/70%/90% | 1.298 | 0.978 | 21% | 1.573 | 1.3 |

### By IST day of create (drift check, simulation)

P(profit) per day, for the top plan by P(profit) (mkt-all-at +2pt, and the spec's sell: mkt-all-at +3pt); then the top plan split by whether the deploying
wallet had an earlier coin in our data (any type) or this is its first (as a launch of ours would be). Days cover only the hours collected. Groups under 20 are noise.

| IST day | coins | mkt-all-at +2pt | mkt-all-at +3pt | wallet's first coin | wallet with earlier coins |
|---|---|---|---|---|---|
| 2026-11-29 | 172 | 44.2% (76 of 172; 38%–50%) | 40.7% (70 of 172; 35%–47%) | 41.7% (58 of 139; 35%–49%) | 54.5% (18 of 33; 40%–68%) |

### Market gate (simulation; the outcome is the top plan's P(profit))

Before each coin's create: of this population's coins created in the hour before (≥ 3, their first 20 s over), the share where others' net
buying reached +3 pts within 20 s (observable live then). Gate open = share ≥ the cut; the cut (of 0.5, 0.6, 0.7, 0.8, 0.9) is chosen on the earlier
half of the 164 coins with a known gate (largest open − closed gap), then scored on the later half and without 2026-11-29. "reach" = the coin's own +3 pts within 20 s.

| slice (cut 0.5) | gate open | gate closed |
|---|---|---|
| all coins with a known gate | 48.4% (15 of 31; 34%–63%); reach 48.4% | 42.1% (56 of 133; 35%–49%); reach 38.3% |
| earlier half (cut chosen here) | 46.2% (12 of 26; 31%–62%); reach 46.2% | 41.1% (23 of 56; 31%–52%); reach 39.3% |
| later half | 60.0% (3 of 5; 27%–86%); reach 60.0% | 42.9% (33 of 77; 34%–52%); reach 37.7% |
| without 2026-11-29 | – | – |
| wallet's first coin | 40.0% (10 of 25; 26%–56%); reach 40.0% | 40.6% (43 of 106; 33%–49%); reach 37.7% |
| 2026-11-29 | 48.4% (15 of 31; 34%–63%); reach 48.4% | 42.1% (56 of 133; 35%–49%); reach 38.3% |

Every cut (all coins with a known gate): open vs closed.

| cut | gate open | gate closed |
|---|---|---|
| 0.5 | 48.4% (15 of 31; 34%–63%); reach 48.4% | 42.1% (56 of 133; 35%–49%); reach 38.3% |
| 0.6 | 50.0% (1 of 2; 12%–88%); reach 50.0% | 43.2% (70 of 162; 37%–50%); reach 40.1% |
| 0.7 | – | 43.3% (71 of 164; 37%–50%); reach 40.2% |
| 0.8 | – | 43.3% (71 of 164; 37%–50%); reach 40.2% |
| 0.9 | – | 43.3% (71 of 164; 37%–50%); reach 40.2% |

## Out-of-sample check (rank on the first 86 coins, score on the later 86)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| deadline 1min | 1.285 | 1.460 | 30% | 95 |
| trail arm 5% drop 2pt | 1.284 | 1.474 | 28% | 24 |
| trail arm 10% drop 2pt | 1.281 | 1.473 | 26% | 29 |
| trail arm 20% drop 2pt | 1.278 | 1.472 | 22% | 37 |
| ladder 50%/60%/70%/80% + trail arm 10% drop 5pt | 1.277 | 1.427 | 24% | 240 |
| ladder 50%/70%/90% + trail arm 10% drop 5pt | 1.275 | 1.428 | 24% | 233 |
| ladder 50%/60%/70%/80% + trail arm 20% drop 5pt | 1.274 | 1.424 | 22% | 258 |
| ladder 50%/70%/90% + trail arm 20% drop 5pt | 1.272 | 1.425 | 22% | 254 |
| sec-slices 10s | 1.270 | 1.355 | 36% | 334 |
| sec-slices 5s | 1.269 | 1.114 | 36% | 343 |
| trail arm 5% drop 5pt | 1.267 | 1.455 | 24% | 124 |
| sec-slices 5s/10s/20s | 1.267 | 1.300 | 37% | 336 |
| value-all-at 2x | 1.266 | 1.424 | 19% | 259 |
| trail arm 10% drop 5pt | 1.266 | 1.455 | 24% | 123 |
| trail arm 30% drop 2pt | 1.264 | 1.484 | 19% | 2 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| mkt-all-at +2pt | 41.9% | 46.5% (38%–55%) | 1.459 | 1 |
| sec-slices 3s | 40.7% | 40.7% (32%–50%) | 1.125 | 18 |
| sec-slices 10s | 39.5% | 36.0% (28%–45%) | 1.355 | 54 |
| sec-slices 5s | 39.5% | 36.0% (28%–45%) | 1.114 | 55 |
| sec-slices 3s/6s/10s | 39.5% | 39.5% (31%–48%) | 1.192 | 20 |
| sec-slices 3s/8s | 39.5% | 40.7% (32%–50%) | 1.178 | 17 |
| sec-slices 3s/10s | 39.5% | 40.7% (32%–50%) | 1.233 | 16 |
| sec-slices 2s/5s | 39.5% | 41.9% (33%–51%) | 1.120 | 13 |
| mkt-ladder +2pt/+4pt | 39.5% | 43.0% (35%–52%) | 1.459 | 8 |
| mkt-all-at +3pt | 39.5% | 41.9% (33%–51%) | 1.458 | 11 |
