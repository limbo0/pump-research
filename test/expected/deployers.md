
**57 launches** from 2 ledger file(s); created 2026-11-29T05:40Z – 2026-11-29T14:36Z; last checked 2026-11-30T05:08Z – 2026-11-30T11:07Z.

Facts only: each launch is the dev wallets' (creator, deployer, the wallet that bought) own transactions for that coin, from finalized transactions
(balances before/after and the Pump program's event logs; signatures in the ledger files). **Result** = the dev wallets' SOL change across them:
create cost, buys, sells, tx fees, tips and token-account rent. Excluded: creator fees (paid into the creator's vault, claimed separately: not yet recorded),
and SOL that a tx sent elsewhere counts as spent. A tx that also moved other coins for the dev (*mixed*) counts only its Pump-logged amounts for this coin.
- **win / loss:** the dev wallets hold none of the coin any more, result > 0 / ≤ 0.
- **open:** the dev still holds some (not valued: no price is assumed). **moved:** tokens left or reached the dev wallets by transfer (outcome unknown without following them).
- **no trade:** the dev wallets never held the coin. **unresolved:** the facts are incomplete (truncated log, non-Pump trade in a mixed tx). **skipped:** quoted in another token.

## Outcomes by coin type

| coin type | launches | win | loss | open | moved | no trade | unresolved | skipped | win rate (of win+loss) |
|---|---|---|---|---|---|---|---|---|---|
| holder reward | 6 | 5 | 1 | 0 | 0 | 0 | 0 | 0 | 83.3% (5/6) |
| mayhem | 16 | 5 | 8 | 1 | 0 | 0 | 2 | 0 | 38.5% (5/13) |
| other quote | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | – (0/0) |
| plain SOL | 32 | 14 | 13 | 0 | 1 | 2 | 2 | 0 | 51.9% (14/27) |
| all | 57 | 24 | 22 | 1 | 1 | 2 | 4 | 3 | 52.2% (24/46) |

## Closed launches (win + loss): result per launch, SOL

| group | launches | median | mean | 10th pct | 90th pct | total |
|---|---|---|---|---|---|---|
| all closed | 46 | 0.051 | 1.144 | -0.240 | 3.909 | 52.60 |
| wins | 24 | 1.700 | 2.620 | 0.091 | 7.219 | 62.88 |
| losses | 22 | -0.054 | -0.467 | -2.125 | -0.008 | -10.28 |

## How winners and losers traded (closed launches)

| | wins | losses |
|---|---|---|
| launches | 24 | 22 |
| median dev buy in the create tx (SOL, fees incl.) | 3.038 | 0.140 |
| bought more after the create tx | 20.8% | 45.5% |
| median SOL into Pump buys / out of Pump sells | 3.038 / 5.214 | 1.000 / 0.359 |
| median first sell (s after create) | 4 | 41 |
| median time to hold nothing (s after create) | 8 | 41 |
| sold everything in one sell | 25.0% | 86.4% |
| median number of sells | 3 | 1 |
| other wallets bought inside the create tx | 0.0% | 0.0% |
| sold through a non-Pump program (e.g. AMM) | 0.0% | 0.0% |
| coin completed on the curve (from the run file) | 0.0% | 0.0% |
| median creator fees from the dev's own trades (SOL, not in result) | 0.0242 | 0.0043 |

## Win rate by launch feature (closed launches; features from src/features.ts)

Correlations from other people's coins, not causes. Groups under 20 closed launches are noise.

| feature | value | closed | wins | win rate | median result (SOL) |
|---|---|---|---|---|---|
| dev buy | 2–5 SOL | 18 | 12 | 66.7% | 1.267 |
| dev buy | < 0.5 SOL | 16 | 4 | 25.0% | -0.008 |
| dev buy | 0.5–2 SOL | 8 | 5 | 62.5% | 0.894 |
| dev buy | > 5 SOL | 2 | 2 | 100.0% | 7.862 |
| dev buy | no dev buy | 2 | 1 | 50.0% | 0.004 |
| ticker reuse (±60 min) | unique ticker | 26 | 11 | 42.3% | -0.005 |
| ticker reuse (±60 min) | 1–4 others | 18 | 11 | 61.1% | 0.894 |
| ticker reuse (±60 min) | 5+ others | 2 | 2 | 100.0% | 7.219 |
| trend role | unique ticker | 26 | 11 | 42.3% | -0.005 |
| trend role | first with ticker | 11 | 7 | 63.6% | 0.346 |
| trend role | follower | 9 | 6 | 66.7% | 1.100 |
| ticker from the name | yes | 38 | 21 | 55.3% | 0.236 |
| ticker from the name | no | 8 | 3 | 37.5% | -0.008 |
| spam/test name | no | 46 | 24 | 52.2% | 0.051 |
| deployer's coins in the data | 1 coin | 25 | 12 | 48.0% | -0.000 |
| deployer's coins in the data | 2–4 coins | 14 | 8 | 57.1% | 0.346 |
| deployer's coins in the data | 5+ coins | 7 | 4 | 57.1% | 0.250 |
| hour (UTC) | 04–08 UTC | 24 | 13 | 54.2% | 0.236 |
| hour (UTC) | 12–16 UTC | 22 | 11 | 50.0% | 0.004 |
| theme | no keyword | 31 | 15 | 48.4% | -0.000 |
| theme | animal | 7 | 2 | 28.6% | -0.010 |
| theme | crypto/money | 6 | 6 | 100.0% | 2.444 |
| theme | food | 1 | 1 | 100.0% | 0.004 |
| theme | politics | 1 | 0 | 0.0% | -0.010 |

## Deployers (the wallet that signed the create)

48 deployers; 6 launched more than one coin; 1 have ≥ 3 closed launches.
A deployer counts as **successful** here if it is net positive over ≥ 3 closed launches (one lucky coin doesn't count).
Successful: **1 of 1** (100.0%).

### Most profitable deployers with ≥ 3 closed launches

| deployer | launches | wins / losses | open / moved / no trade | win rate | net SOL (closed) | median per launch | median dev buy | median first sell (s) |
|---|---|---|---|---|---|---|---|---|
| FETv…3mEz | 5 | 1 / 3 | 1 / 0 / 0 | 25% | 7.661 | -2.125 | 3.000 | 16 |

## Data quality

542 transactions; 44 mixed (only their Pump amounts counted for this coin). Unresolved launches: 4.
Failed transactions not fetched (more than 25 at one check, nearly all other wallets' bots): 12793 on 8 launches (8 of them wins). A failed tx costs its payer only the fee: these launches' results leave out the fees of any dev-paid ones among them.
Formula check (clean txs with one dev trade, sent straight to Pump: exact wallet change + tx fee − Pump-logged net): 69 txs, 0 above 0 (must be 0), 7 exactly 0, median -0.008147 SOL (tips, account rent).
- 9YTR…pump: log truncated in 66xupRg1HUag5LEfyngDrapY52soj4ubYxGD8v8i9gyW1VGtYxJjyDTi4RK45Q7Ney9RcJHDcpvDGbHrLbqhyrNc
- 7Wim…pump: log truncated in 5j5VSdAUa7WxbPkmPvEU5j7Pym96Vqvc1pcNN548DgPvwrzFoq7wkUjCqan3Y2hYPSsgaJLGtFM3XfWUeCqwGKC3
- 3Kyf…pump: log truncated in 5WyvedDeX1GEBr63EczFHucW2HEKWTjGGm8kkvu1YF4KHzSu9JYfqJzowx2TZGa9iDBiHKG9K6kZauKE33Zt2Xc4
- 8R5t…pump: log truncated in 5WyvedDeX1GEBr63EczFHucW2HEKWTjGGm8kkvu1YF4KHzSu9JYfqJzowx2TZGa9iDBiHKG9K6kZauKE33Zt2Xc4
