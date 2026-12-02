
**57 launches** from 2 ledger file(s); created 2026-11-29 11:10 IST – 2026-11-29 20:06 IST; last checked 2026-11-30 10:38 IST – 2026-11-30 16:37 IST.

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
| mayhem | 16 | 6 | 9 | 1 | 0 | 0 | 0 | 0 | 40.0% (6/15) |
| other quote | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | – (0/0) |
| plain SOL | 32 | 15 | 13 | 0 | 1 | 2 | 1 | 0 | 53.6% (15/28) |
| all | 57 | 26 | 23 | 1 | 1 | 2 | 1 | 3 | 53.1% (26/49) |

## Closed launches (win + loss): result per launch, SOL

| group | launches | median | mean | 10th pct | 90th pct | total |
|---|---|---|---|---|---|---|
| all closed | 49 | 0.010 | 1.075 | -0.240 | 3.909 | 52.66 |
| wins | 26 | 1.548 | 2.421 | 0.051 | 7.219 | 62.95 |
| losses | 23 | -0.054 | -0.447 | -2.125 | -0.008 | -10.29 |

## How winners and losers traded (closed launches)

| | wins | losses |
|---|---|---|
| launches | 26 | 23 |
| median dev buy in the create tx (SOL, fees incl.) | 2.835 | 0.208 |
| bought more after the create tx | 26.9% | 43.5% |
| median SOL into Pump buys / out of Pump sells | 2.835 / 5.098 | 0.389 / 0.203 |
| median first sell (s after create) | 4 | 41 |
| median time to hold nothing (s after create) | 8 | 41 |
| sold everything in one sell | 26.9% | 82.6% |
| median number of sells | 3 | 1 |
| other wallets bought inside the create tx | 0.0% | 0.0% |
| sold through a non-Pump program (e.g. AMM) | 0.0% | 0.0% |
| coin completed on the curve (from the run file) | 0.0% | 0.0% |
| median creator fees from the dev's own trades (SOL, not in result) | 0.0239 | 0.0024 |

## Win rate by launch feature (closed launches; features from src/features.ts)

Correlations from other people's coins, not causes. Groups under 20 closed launches are noise.
Features marked *hindsight* count coins created after the launch (e.g. copycats of a coin that pumped): a launch rule can't use them.

| feature | value | closed | wins | win rate | median result (SOL) |
|---|---|---|---|---|---|
| dev buy | < 0.5 SOL | 19 | 5 | 26.3% | -0.008 |
| dev buy | 2–5 SOL | 18 | 12 | 66.7% | 1.267 |
| dev buy | 0.5–2 SOL | 8 | 5 | 62.5% | 0.894 |
| dev buy | > 5 SOL | 2 | 2 | 100.0% | 7.862 |
| dev buy | no dev buy | 2 | 2 | 100.0% | 0.010 |
| ticker in the previous 60 min (known at launch) | history unknown | 49 | 26 | 53.1% | 0.010 |
| deployer's coins in the previous 60 min (known at launch) | history unknown | 49 | 26 | 53.1% | 0.010 |
| ticker reuse ±60 min (*hindsight*) | unique ticker | 28 | 13 | 46.4% | -0.000 |
| ticker reuse ±60 min (*hindsight*) | 1–4 others | 19 | 11 | 57.9% | 0.346 |
| ticker reuse ±60 min (*hindsight*) | 5+ others | 2 | 2 | 100.0% | 7.219 |
| trend role (*hindsight*) | unique ticker | 28 | 13 | 46.4% | -0.000 |
| trend role (*hindsight*) | first with ticker | 12 | 7 | 58.3% | 0.346 |
| trend role (*hindsight*) | follower | 9 | 6 | 66.7% | 1.100 |
| ticker from the name | yes | 41 | 23 | 56.1% | 0.060 |
| ticker from the name | no | 8 | 3 | 37.5% | -0.008 |
| spam/test name | no | 49 | 26 | 53.1% | 0.010 |
| deployer's coins in the data (*hindsight*) | 1 coin | 26 | 13 | 50.0% | 0.002 |
| deployer's coins in the data (*hindsight*) | 2–4 coins | 14 | 8 | 57.1% | 0.346 |
| deployer's coins in the data (*hindsight*) | 5+ coins | 9 | 5 | 55.6% | 0.060 |
| hour (IST) | 08–12 IST | 25 | 14 | 56.0% | 0.173 |
| hour (IST) | 20–24 IST | 24 | 12 | 50.0% | 0.010 |
| theme | no keyword | 34 | 16 | 47.1% | -0.000 |
| theme | animal | 7 | 3 | 42.9% | -0.010 |
| theme | crypto/money | 6 | 6 | 100.0% | 2.444 |
| theme | food | 1 | 1 | 100.0% | 0.010 |
| theme | politics | 1 | 0 | 0.0% | -0.010 |
| launch tool (metadata host) | not recorded | 25 | 14 | 56.0% | 0.173 |
| launch tool (metadata host) | pump.fun site (ipfs.io) | 15 | 7 | 46.7% | -0.003 |
| launch tool (metadata host) | RapidLaunch | 4 | 1 | 25.0% | -2.125 |
| launch tool (metadata host) | Axiom (j7m.io) | 3 | 2 | 66.7% | 0.091 |
| launch tool (metadata host) | Uxento | 1 | 1 | 100.0% | 4.328 |
| launch tool (metadata host) | other IPFS/Arweave host | 1 | 1 | 100.0% | 1.751 |

## Plain SOL: dev buy size and bundles (closed launches)

Other wallets that bought **inside the create tx** signed it with the deployer: a bundle (fact). "No co-buyers" launches may still be bundled in separate txs.
Win rate with its 90% Wilson interval. Result per SOL spent = result / SOL into the dev's buys (fees incl.), median.

| real dev buy (SOL) | closed | win rate | with co-buyers in the create tx | no co-buyers: closed | win rate | median result per SOL spent |
|---|---|---|---|---|---|---|
| < 0.5 | 10 | 10.0% (2%–35%) | 0.0% | 10 | 10.0% (2%–35%) | -0.069 |
| 0.5–2 | 4 | 50.0% (18%–82%) | 0.0% | 4 | 50.0% (18%–82%) | 0.447 |
| 2–2.5 | 1 | 100.0% (27%–100%) | 0.0% | 1 | 100.0% (27%–100%) | 0.152 |
| 2.5–3 | 3 | 100.0% (53%–100%) | 0.0% | 3 | 100.0% (53%–100%) | 0.609 |
| 3–3.5 | 1 | 0.0% (0%–73%) | 0.0% | 1 | 0.0% (0%–73%) | -0.016 |
| 3.5–4 | 1 | 0.0% (0%–73%) | 0.0% | 1 | 0.0% (0%–73%) | -0.045 |
| 4–5 | 4 | 100.0% (60%–100%) | 0.0% | 4 | 100.0% (60%–100%) | 0.489 |
| > 5 | 2 | 100.0% (42%–100%) | 0.0% | 2 | 100.0% (42%–100%) | 1.294 |
| 2–5 (all) | 10 | 80.0% (54%–93%) | 0.0% | 10 | 80.0% (54%–93%) | 0.253 |

2–5 SOL, no co-buyers in the create tx:

| group | closed | win rate | median result per SOL spent |
|---|---|---|---|
| deployer: none in the previous 60 min (known at launch) | 0 | – (–) | – |
| deployer: 1+ in the previous 60 min (known at launch) | 0 | – (–) | – |
| others' buying at the first poll < 10 pts (after launch) | 3 | 66.7% (25%–92%) | 0.047 |
| others' buying at the first poll 10–30 pts (after launch) | 3 | 100.0% (53%–100%) | 0.253 |
| others' buying at the first poll ≥ 30 pts (after launch) | 4 | 75.0% (36%–94%) | 0.764 |

Each deployer's **first coin in our data**, plain SOL, no co-buyers in the create tx (closest to a newcomer: no operator or its followers weigh in).
Fast buying = other wallets bought ≥ 10 pts of the curve by the first recorded change (~11 s; after launch, so it can't choose launches).

| real dev buy (SOL) | first coins | fast buying | closed | win rate | median result per SOL spent |
|---|---|---|---|---|---|
| 0.5–2 | 4 | 50% | 4 | 50.0% (18%–82%) | 0.447 |
| 2–2.5 | 1 | 0% | 1 | 100.0% (27%–100%) | 0.152 |
| 2.5–3 | 2 | 100% | 2 | 100.0% (42%–100%) | 0.609 |
| 3–3.5 | 1 | 100% | 1 | 0.0% (0%–73%) | -0.016 |
| 3.5–4 | 1 | 0% | 1 | 0.0% (0%–73%) | -0.045 |
| 4–4.5 | 1 | 100% | 1 | 100.0% (27%–100%) | 0.764 |
| 4.5–5 | 2 | 50% | 2 | 100.0% (42%–100%) | 0.489 |
| > 5 | 2 | 50% | 1 | 100.0% (27%–100%) | 1.188 |
| 2–5, round amount (x.00) | 3 | 33% | 3 | 66.7% (25%–92%) | 0.047 |
| 2–5, not round | 5 | 80% | 5 | 80.0% (44%–95%) | 0.152 |
| 2–5, fast buying | 5 | 100% | 5 | 80.0% (44%–95%) | 0.489 |
| 2–5, no fast buying | 3 | 0% | 3 | 66.7% (25%–92%) | 0.047 |

## Deployers (the wallet that signed the create)

48 deployers; 6 launched more than one coin; 1 have ≥ 3 closed launches.
A deployer counts as **successful** here if it is net positive over ≥ 3 closed launches (one lucky coin doesn't count).
Successful: **1 of 1** (100.0%).

### What successful deployers do (closed launches of deployers with ≥ 3 closed; facts, correlations not causes)

| group | deployers | launches | win rate | median dev buy (SOL) | dev buy 2–5 SOL | median first sell (s) | sold all in one sell | co-buyers in create tx | plain SOL | median launches per deployer | median result per SOL spent |
|---|---|---|---|---|---|---|---|---|---|---|---|
| successful (net > 0) | 1 | 4 | 25.0% | 3.000 | 75.0% | 16 | 100.0% | 0.0% | 0.0% | 5 | -0.586 |
| not successful (net ≤ 0) | 0 | 0 | 0.0% | – | 0.0% | – | 0.0% | 0.0% | 0.0% | NaN | – |
| top 10% by net SOL | 1 | 4 | 25.0% | 3.000 | 75.0% | 16 | 100.0% | 0.0% | 0.0% | 5 | -0.586 |

### Most profitable deployers with ≥ 3 closed launches

| deployer | launches | wins / losses | open / moved / no trade | win rate | net SOL (closed) | median per launch | median dev buy | median first sell (s) | co-buyers in create tx |
|---|---|---|---|---|---|---|---|---|---|
| FETv…3mEz | 5 | 1 / 3 | 1 / 0 / 0 | 25% | 7.661 | -2.125 | 3.000 | 16 | 0% |

## Data quality

542 transactions; 44 mixed (only their Pump amounts counted for this coin). Unresolved launches: 1.
SOL moved in transactions that touched a dev's token account without trading the coin (wallet sweeps, transfers; 2026-12-02 fix): 0.03 SOL net on 4 launches, left out of their results (only the rent of accounts those txs closed counts); 2 of them closed.
Failed transactions not fetched (more than 25 at one check, nearly all other wallets' bots): 12793 on 8 launches (8 of them wins). A failed tx costs its payer only the fee: these launches' results leave out the fees of any dev-paid ones among them.
Formula check (clean txs with one dev trade, sent straight to Pump: exact wallet change + tx fee − Pump-logged net, minus rent of closed accounts): 69 txs, 7 exactly 0, median -0.008147 SOL (tips, account rent). Closes recorded: 0 txs, 0 above 0 (must be 0). Closes not recorded (fetched before 2026-12-01): 69 txs, 0 above 0,
- 7Wim…pump: log truncated in 5j5VSdAUa7WxbPkmPvEU5j7Pym96Vqvc1pcNN548DgPvwrzFoq7wkUjCqan3Y2hYPSsgaJLGtFM3XfWUeCqwGKC3
