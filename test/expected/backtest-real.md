
**Simulation, not facts.** Our dev replaces each coin's real dev in the recorded curve history. Assumes: other traders don't react to our sells,
prices are known only at the ~15 s polls, and the recorded market still includes others' reactions to the real dev's sells. What real devs actually
won and lost, from their own transactions: `npm run deployers` (on-chain facts).

Dev buy **like for like**: our dev buys exactly what each coin's real dev bought in the create tx (same tokens; cost = its SOL + fees), so the bag we replace is identical. **Results are per 1 SOL spent.** Coins: SOL-quoted, Mayhem off, no holder reward, seen ≤30s after create, followed for the full window, real dev buy 0–any SOL.
**140 coins** (skipped: 20 duplicate copies, 0 seen late, 0 not followed long enough, 67 other coin types, 32 below dev-buy filter).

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
What the deployer chose vs. what happened, from rules in `src/features.ts` (no API). "Others ≥ bag" = other traders' net buying ever exceeded the coin's own dev bag (without a dev buy: any net buying): below that no sell plan can win. Rows under 20 coins are noise.

| coin type | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| plain SOL | 172 | 48.8% | 12.8% | 2.9% |
| mayhem | 39 | 48.7% | 0.0% | 0.0% |
| holder reward | 19 | 73.7% | 15.8% | 0.0% |
| other quote | 9 | 44.4% | 0.0% | 0.0% |

| dev buy | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| < 0.5 SOL | 92 | 44.6% | 3.3% | 1.1% |
| 2–5 SOL | 54 | 57.4% | 16.7% | 0.0% |
| 0.5–2 SOL | 40 | 60.0% | 10.0% | 0.0% |
| no dev buy | 33 | 39.4% | 6.1% | 3.0% |
| > 5 SOL | 12 | 66.7% | 58.3% | 25.0% |
| dev buy (other quote) | 8 | 50.0% | 0.0% | 0.0% |

| ticker used in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 126 | 57.9% | 11.1% | 1.6% |
| new ticker | 89 | 49.4% | 11.2% | 3.4% |
| 1–4 before | 14 | 14.3% | 7.1% | 0.0% |
| 5+ before | 10 | 20.0% | 0.0% | 0.0% |

| deployer's coins in the previous 60 min (known at launch) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| history unknown | 126 | 57.9% | 11.1% | 1.6% |
| none before | 89 | 46.1% | 11.2% | 3.4% |
| 1–3 before | 23 | 26.1% | 0.0% | 0.0% |
| 4+ before | 1 | 100.0% | 100.0% | 0.0% |

| ticker reuse ±60 min (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| unique ticker | 154 | 52.6% | 10.4% | 1.9% |
| 1–4 others | 60 | 51.7% | 10.0% | 1.7% |
| 5+ others | 25 | 36.0% | 12.0% | 4.0% |

| trend role (hindsight: counts later copycats) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| unique ticker | 154 | 52.6% | 10.4% | 1.9% |
| follower | 57 | 40.4% | 3.5% | 0.0% |
| first with ticker | 28 | 60.7% | 25.0% | 7.1% |

| known memecoin ticker | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| other ticker | 235 | 51.1% | 10.6% | 2.1% |
| reuses a known ticker | 4 | 25.0% | 0.0% | 0.0% |

| deployer's coins in data (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 1 coin | 153 | 55.6% | 12.4% | 3.3% |
| 2–4 coins | 59 | 44.1% | 8.5% | 0.0% |
| 5+ coins | 27 | 37.0% | 3.7% | 0.0% |

| deployer rank (hindsight: counts later coins) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| only coin | 153 | 55.6% | 12.4% | 3.3% |
| deployer's later | 58 | 37.9% | 5.2% | 0.0% |
| deployer's first | 28 | 50.0% | 10.7% | 0.0% |

| spam / test name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| normal name | 236 | 50.8% | 10.6% | 2.1% |
| looks spam/test | 3 | 33.3% | 0.0% | 0.0% |

| ticker from name | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| ticker matches name | 187 | 54.5% | 11.8% | 2.1% |
| ticker unrelated | 52 | 36.5% | 5.8% | 1.9% |

| theme (keywords) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| no keyword | 179 | 52.0% | 11.7% | 1.7% |
| animal | 27 | 48.1% | 3.7% | 3.7% |
| crypto/money | 22 | 50.0% | 13.6% | 4.5% |
| celebrity | 5 | 0.0% | 0.0% | 0.0% |
| ai/tech | 3 | 33.3% | 0.0% | 0.0% |
| food | 2 | 100.0% | 0.0% | 0.0% |
| politics | 1 | 100.0% | 0.0% | 0.0% |

| script | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| Latin | 238 | 50.8% | 10.5% | 2.1% |
| Latin + emoji | 1 | 0.0% | 0.0% | 0.0% |

| hour (IST) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| 12–16 IST | 117 | 41.9% | 9.4% | 2.6% |
| 20–24 IST | 77 | 59.7% | 9.1% | 2.6% |
| 08–12 IST | 45 | 57.8% | 15.6% | 0.0% |

| metadata URI | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| not recorded | 162 | 46.3% | 11.1% | 1.9% |
| has URI | 77 | 59.7% | 9.1% | 2.6% |

| launch tool (metadata host) | coins | others ≥ bag | peak ≥50% | completed |
|---|---|---|---|---|
| not recorded | 162 | 46.3% | 11.1% | 1.9% |
| pump.fun site (ipfs.io) | 48 | 56.3% | 6.3% | 4.2% |
| Axiom (j7m.io) | 15 | 80.0% | 13.3% | 0.0% |
| RapidLaunch | 6 | 33.3% | 0.0% | 0.0% |
| Uxento | 3 | 100.0% | 33.3% | 0.0% |
| other host | 3 | 0.0% | 0.0% | 0.0% |
| other IPFS/Arweave host | 2 | 100.0% | 50.0% | 0.0% |

Bag: each coin's real dev buy; median 0.800 SOL (fees incl.) = 3.47% curve progress.
Model: our dev replaces each coin's original dev; other traders act exactly as recorded (they do NOT react to our sells — optimistic). Everything is sold before migration.

## How far coins get
`observed` = recorded peak progress (includes the original dev's own bag). `market` = peak of other traders' net buying only; with our bag on top, the curve would sit that much higher.

| progress ≥ | observed | market |
|---|---|---|
| 5% | 57.1% | 44.3% |
| 10% | 49.3% | 36.4% |
| 15% | 37.1% | 32.1% |
| 20% | 31.4% | 28.6% |
| 30% | 26.4% | 22.1% |
| 40% | 18.6% | 17.1% |
| 50% | 14.3% | 11.4% |
| 60% | 8.6% | 8.6% |
| 70% | 7.1% | 6.4% |
| 80% | 5.7% | 5.0% |
| 90% | 2.9% | 2.9% |
| 100% | 2.9% | 2.9% |

Completed (migrated): **4 / 140 = 2.9%**; minutes to complete: median 0.9, range 0.1–5.4.
Time of peak (min): median 0.2, 90th percentile 2.7.

## What the real devs did (from 15 s balance samples: a drop may be a sell or a transfer; exact facts: `npm run deployers`)
Of 140 creators who bought in the create tx: sold/moved within 30 s **40.0%**, within 5 min 77.9%, ever 88.6%.
Devs whose first sell came at ≥10% progress: 33; the curve climbed ≥10 more points afterwards in 9 (27.3%).
Completion rate when the dev never sold: 12.5% (2/16); when the dev sold: 1.6% (2/124). (Correlation, not cause: devs also sell because a coin is dying.)
Creator fees from other traders' volume (**estimate**: lower bound from net curve moves between polls, 30 bps): mean 0.046 SOL/coin.

Other wallets' net buying at the first poll after create (curve progress), by the real dev's buy: heavy early buying may be the deployer's own wallets (bundle) or bots; samples can't tell.

| real dev buy | coins | first poll (median s) | others' buying, median | ≥ 10 pts | ≥ 30 pts |
|---|---|---|---|---|---|
| < 0.5 SOL | 65 | 26 | 0.0% | 6.2% | 3.1% |
| 0.5–2 SOL | 28 | 8 | 5.2% | 35.7% | 10.7% |
| 2–5 SOL | 36 | 10 | 14.2% | 58.3% | 25.0% |
| > 5 SOL | 9 | 11 | 15.0% | 55.6% | 44.4% |

## All coins — top 25 of 344 strategies by mean SOL back (per 1 SOL)
Mean (90% bootstrap CI). Excludes creator fees. A strategy only beats the dev buy on average if mean > 1.

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sec-slices 5s/10s/20s | 1.264 (1.176–1.364) | 0.987 | 42% | 2.122 | 1.7 |
| sec-slices 3s/10s/30s | 1.262 (1.178–1.354) | 0.993 | 46% | 2.074 | 2.0 |
| sec-slices 10s | 1.259 (1.172–1.352) | 0.985 | 43% | 2.126 | 1.0 |
| sec-slices 20s | 1.259 (1.169–1.364) | 0.979 | 40% | 2.012 | 1.0 |
| sec-slices 3s/6s/10s | 1.259 (1.172–1.353) | 0.995 | 45% | 2.127 | 1.3 |
| sec-slices 2s/5s/10s/15s | 1.258 (1.175–1.350) | 0.992 | 44% | 2.159 | 1.6 |
| deadline 1min | 1.257 (1.147–1.392) | 0.978 | 28% | 1.863 | 1.0 |
| sec-slices 3s/10s | 1.256 (1.173–1.347) | 0.992 | 46% | 2.127 | 1.3 |
| sec-slices 5s | 1.254 (1.167–1.346) | 0.989 | 42% | 2.127 | 1.0 |
| sec-slices 3s/8s | 1.253 (1.167–1.345) | 0.995 | 46% | 2.127 | 1.2 |
| trail arm 5% drop 2pt | 1.253 | 0.978 | 34% | 1.770 | 1.0 |
| value-ladder 1.2x/1.5x/2x | 1.252 | 0.978 | 35% | 2.127 | 1.3 |
| trail arm 10% drop 2pt | 1.250 | 0.978 | 29% | 1.770 | 1.0 |
| time 2×1min | 1.249 | 0.978 | 26% | 1.902 | 1.5 |
| value-ladder 1.1x/1.25x/1.5x | 1.249 | 0.978 | 39% | 1.923 | 1.3 |
| trail arm 20% drop 2pt | 1.248 | 0.978 | 26% | 1.770 | 1.0 |
| value-ladder 1.1x/1.2x/1.3x | 1.248 | 0.978 | 39% | 1.923 | 1.2 |
| value-all-at 2x | 1.246 | 0.978 | 19% | 2.229 | 1.0 |
| value-all-at 1.2x | 1.246 | 0.978 | 35% | 1.923 | 1.0 |
| mkt-ladder +10pt/+12pt | 1.246 | 0.978 | 36% | 1.923 | 1.0 |
| mkt-all-at +10pt | 1.245 | 0.978 | 36% | 1.923 | 1.0 |
| mkt-ladder +10pt/+12pt/+14pt | 1.244 | 0.978 | 36% | 1.923 | 1.0 |
| mkt-ladder +10pt/+15pt | 1.244 | 0.978 | 36% | 1.923 | 1.1 |
| value-ladder 1.1x/1.3x/1.6x/2x | 1.244 | 0.978 | 39% | 2.068 | 1.4 |
| mkt-all-at +15pt | 1.243 | 0.978 | 31% | 1.923 | 1.0 |

### Best of each family

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| hold-to-end | 0.994 | 0.978 | 9% | 0.994 | 1.0 |
| all-at 30% | 1.225 | 0.978 | 26% | 1.923 | 1.0 |
| ladder 40%/45%/50%/55% | 1.224 | 0.978 | 21% | 2.229 | 1.1 |
| ladder 30%/40%/50% w=1:2:3 | 1.223 | 0.978 | 26% | 2.175 | 1.2 |
| trail arm 5% drop 2pt | 1.253 | 0.978 | 34% | 1.770 | 1.0 |
| ladder 30%/50%/70% + trail arm 10% drop 5pt | 1.231 | 0.978 | 29% | 1.930 | 1.3 |
| time 2×1min | 1.249 | 0.978 | 26% | 1.902 | 1.5 |
| ladder 30%/40%/50% + deadline 5min | 1.222 | 0.978 | 27% | 2.127 | 1.2 |
| deadline 1min | 1.257 | 0.978 | 28% | 1.863 | 1.0 |
| recover-cost at 30% + trail arm 30% drop 5pt | 1.224 | 0.978 | 26% | 1.819 | 1.3 |
| mcap-ladder 40/60/80/100 SOL | 1.188 | 0.978 | 30% | 1.920 | 1.4 |
| ladder 30%/40%/50% + stop-loss 80% | 1.220 | 0.978 | 26% | 2.127 | 1.2 |
| mkt-all-at +10pt | 1.245 | 0.978 | 36% | 1.923 | 1.0 |
| mkt-ladder +10pt/+12pt | 1.246 | 0.978 | 36% | 1.923 | 1.0 |
| value-ladder 1.2x/1.5x/2x | 1.252 | 0.978 | 35% | 2.127 | 1.3 |
| sec-slices 5s/10s/20s | 1.264 | 0.987 | 42% | 2.122 | 1.7 |

### Top 10 by P(profit) (the goal metric: the share of coins where the dev gets back more than it spent)

"Filled 1 poll later": every sell filled at the next poll's price (a poll: ~15 s); pessimistic, a real sell takes ~1–2 s. The truth lies between the two columns.

| strategy | P(profit) (90% CI) | filled 1 poll later | mean SOL back | median | 10th pct | sells |
|---|---|---|---|---|---|---|
| mkt-all-at +2pt | 48.6% (42%–55%) | 42.1% | 1.232 | 0.982 | 0.978 | 1.0 |
| mkt-all-at +2pt or by 30s | 47.1% (40%–54%) | 41.4% | 1.231 | 0.991 | 0.978 | 1.0 |
| mkt-all-at +2pt or by 10s | 46.4% (40%–53%) | 41.4% | 1.231 | 0.995 | 0.978 | 1.0 |
| mkt-all-at +2pt or by 20s | 46.4% (40%–53%) | 41.4% | 1.231 | 0.991 | 0.978 | 1.0 |
| sec-slices 3s/10s/30s | 45.7% (39%–53%) | 40.0% | 1.262 | 0.993 | 0.978 | 2.0 |
| sec-slices 3s/10s | 45.7% (39%–53%) | 40.0% | 1.256 | 0.992 | 0.978 | 1.3 |
| sec-slices 3s/8s | 45.7% (39%–53%) | 40.0% | 1.253 | 0.995 | 0.978 | 1.2 |
| sec-slices 3s | 45.7% (39%–53%) | 40.7% | 1.239 | 0.995 | 0.978 | 1.0 |
| sec-slices 2s/5s | 45.7% (39%–53%) | 40.7% | 1.239 | 0.995 | 0.978 | 1.1 |
| mkt-ladder +2pt/+12pt | 45.7% (39%–53%) | 37.1% | 1.237 | 0.982 | 0.978 | 1.2 |

### Reference points

| strategy | mean SOL back | median | P(profit) | 90th pct | sells |
|---|---|---|---|---|---|
| sell-immediately | 0.972 | 0.978 | 0% | 0.978 | 1.0 |
| hold-to-end | 0.994 | 0.978 | 9% | 0.994 | 1.0 |
| all-at 20% | 1.166 | 0.978 | 29% | 1.716 | 1.0 |
| all-at 50% | 1.222 | 0.978 | 19% | 2.175 | 1.0 |
| all-at 90% | 1.103 | 0.978 | 8% | 0.988 | 1.0 |
| ladder 30%/50%/70%/90% | 1.154 | 0.978 | 26% | 1.653 | 1.3 |

### By IST day of create (drift check, simulation)

P(profit) per day, for the top plan by P(profit) (mkt-all-at +2pt, and the spec's sell: mkt-all-at +3pt); then the top plan split by whether the deploying
wallet had an earlier coin in our data (any type) or this is its first (as a launch of ours would be). Days cover only the hours collected. Groups under 20 are noise.

| IST day | coins | mkt-all-at +2pt | mkt-all-at +3pt | wallet's first coin | wallet with earlier coins |
|---|---|---|---|---|---|
| 2026-11-29 | 140 | 48.6% (68 of 140; 42%–55%) | 45.0% (63 of 140; 38%–52%) | 46.3% (50 of 108; 39%–54%) | 56.3% (18 of 32; 42%–70%) |

### Market gate (simulation; the outcome is the top plan's P(profit))

Before each coin's create: of this population's coins created in the hour before (≥ 3, their first 20 s over), the share where others' net
buying reached +3 pts within 20 s (observable live then). Gate open = share ≥ the cut; the cut (of 0.5, 0.6, 0.7, 0.8, 0.9) is chosen on the earlier
half of the 133 coins with a known gate (largest open − closed gap), then scored on the later half and without 2026-11-29. "reach" = the coin's own +3 pts within 20 s.

| slice (cut 0.5) | gate open | gate closed |
|---|---|---|
| all coins with a known gate | 43.5% (20 of 46; 32%–56%); reach 41.3% | 49.4% (43 of 87; 41%–58%); reach 44.8% |
| earlier half (cut chosen here) | 45.0% (18 of 40; 33%–58%); reach 42.5% | 42.3% (11 of 26; 28%–58%); reach 42.3% |
| later half | 33.3% (2 of 6; 12%–65%); reach 33.3% | 52.5% (32 of 61; 42%–63%); reach 45.9% |
| without 2026-11-29 | – | – |
| wallet's first coin | 38.5% (15 of 39; 27%–52%); reach 35.9% | 48.4% (30 of 62; 38%–59%); reach 45.2% |
| 2026-11-29 | 43.5% (20 of 46; 32%–56%); reach 41.3% | 49.4% (43 of 87; 41%–58%); reach 44.8% |

Every cut (all coins with a known gate): open vs closed.

| cut | gate open | gate closed |
|---|---|---|
| 0.5 | 43.5% (20 of 46; 32%–56%); reach 41.3% | 49.4% (43 of 87; 41%–58%); reach 44.8% |
| 0.6 | 47.4% (9 of 19; 30%–65%); reach 47.4% | 47.4% (54 of 114; 40%–55%); reach 43.0% |
| 0.7 | 50.0% (3 of 6; 22%–78%); reach 50.0% | 47.2% (60 of 127; 40%–55%); reach 43.3% |
| 0.8 | 33.3% (1 of 3; 8%–75%); reach 33.3% | 47.7% (62 of 130; 41%–55%); reach 43.8% |
| 0.9 | – | 47.4% (63 of 133; 40%–54%); reach 43.6% |

## Out-of-sample check (rank on the first 70 coins, score on the later 70)
With hundreds of strategies, the in-sample winner is partly luck. Trust strategies that stay near the top on the later coins.

| strategy | train mean | test mean | test P(profit) | test rank |
|---|---|---|---|---|
| deadline 1min | 1.393 | 1.122 | 30% | 152 |
| trail arm 5% drop 2pt | 1.385 | 1.121 | 29% | 156 |
| trail arm 10% drop 2pt | 1.381 | 1.120 | 27% | 159 |
| trail arm 20% drop 2pt | 1.379 | 1.118 | 23% | 162 |
| time 2×1min | 1.365 | 1.133 | 27% | 113 |
| trail arm 30% drop 2pt | 1.362 | 1.103 | 19% | 214 |
| sec-slices 10s | 1.359 | 1.159 | 40% | 60 |
| sec-slices 5s | 1.357 | 1.151 | 39% | 70 |
| sec-slices 5s/10s/20s | 1.355 | 1.173 | 40% | 40 |
| value-all-at 2x | 1.355 | 1.138 | 19% | 99 |
| trail arm 5% drop 5pt | 1.352 | 1.110 | 24% | 194 |
| trail arm 10% drop 5pt | 1.351 | 1.110 | 26% | 189 |
| sec-slices 20s | 1.350 | 1.168 | 40% | 48 |
| trail arm 20% drop 5pt | 1.350 | 1.105 | 23% | 206 |
| ladder 50%/60%/70% + trail arm 10% drop 5pt | 1.347 | 1.110 | 26% | 187 |

By P(profit) (the goal metric): rank on the earlier coins, score on the later ones.

| strategy | train P(profit) | test P(profit) (90% CI) | test mean | test rank by P(profit) |
|---|---|---|---|---|
| sec-slices 3s | 47.1% | 44.3% (35%–54%) | 1.159 | 20 |
| sec-slices 10s | 45.7% | 40.0% (31%–50%) | 1.159 | 39 |
| sec-slices 5s | 45.7% | 38.6% (30%–48%) | 1.151 | 40 |
| sec-slices 3s/6s/10s | 45.7% | 44.3% (35%–54%) | 1.173 | 17 |
| sec-slices 3s/8s | 45.7% | 45.7% (36%–55%) | 1.169 | 12 |
| sec-slices 3s/10s | 45.7% | 45.7% (36%–55%) | 1.177 | 11 |
| sec-slices 2s/5s | 45.7% | 45.7% (36%–55%) | 1.155 | 15 |
| mkt-all-at +2pt | 45.7% | 51.4% (42%–61%) | 1.167 | 1 |
| mkt-all-at +2pt or by 10s | 45.7% | 47.1% (38%–57%) | 1.165 | 10 |
| mkt-all-at +4pt or by 10s | 45.7% | 44.3% (35%–54%) | 1.164 | 19 |
