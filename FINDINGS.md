# Findings: dev sell strategies on Pump.fun

Question: after a **1 SOL dev buy at launch**, when should the dev sell, in parts, finishing before migration?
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

## Real dev behaviour
- **Attempt 1** (2026-11-28, laptop, HTTP discovery, 967 creates, mostly seen late). Within ≤60 min, 5 of 121 SOL-quoted coins with Mayhem off completed (~4%), taking 31–50 min. Mayhem coins: 5 of 454. Small sample; treat as indicative only. `data`
- **Smoke run** (2026-11-29 05:01 UTC, 12 coins): 73% of creators who bought had sold within 30 s. In attempt 1's test sample, 17 of 38 had sold within 15 s. `data`
- **First GitHub Actions run** (2026-11-29 05:11 UTC, 5 min, public RPC; every coin seen ≤2 s after create): `data`
  - **Coin mix:** of 107 creates, 42 were Mayhem, 20 quoted in another token and 8 holder-reward, leaving **37 plain SOL coins**. That's ~7 per minute, so a 3-hour run should give ~1,000+ coins.
  - **Dev buys are large:** among the 36 coins whose creator bought, the median was **2.96 SOL**, and 11 of those creators had sold within 30 s.
  - **Some coins migrate within two minutes:** 2 of the 37 completed after **86 s and 102 s**. A fast completion leaves only a short window to sell before migration.

## Backtest results
Pending: a week of daily GitHub Actions runs (≈180 min of discovery each), then `npm run backtest`.
Model caveat for every result: other traders are assumed not to react to the dev's sells. That flatters the upside, not the floor.
