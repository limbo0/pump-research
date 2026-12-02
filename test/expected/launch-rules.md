
**28 closed plain SOL launches without co-buyers in the create tx** (win or loss, from 2 ledger file(s)), all wins: 53.6%.
Earlier half (choose): 14 launches created before 2026-11-29 11:29 IST, win rate 50.0%. Later half (score): 14, win rate 57.1%.

A rule = one or two choices a launcher makes **before** launching (dev buy size, a round amount, launching again within
an hour, a ticker other coins used in the last hour, hour, name). Each launch's outcome is what its real dev got, with that dev's own selling: a rule says
"devs who launched like this won this often", not what our sell plan would do. Correlations from other people's coins, not causes.
Bundles (other wallets buying inside the create tx) are left out: those wallets signed the create, so they are the operator's, and the dev wallet's
result leaves out theirs. Rules that allow exactly the same launches are counted once.
"New deployers only" keeps the later-half launches whose deployer launched nothing in the earlier half (no operator, or its followers, on both sides).
181 distinct rules tried (1041 before merging); ranked by the lower end of the 90% Wilson interval of the win rate on the earlier half (≥ 3 launches there).
Picking the best of many rules on one half makes its earlier-half rate optimistic by construction: **the later half is the honest number**,
and even it is one draw (a rule that holds on several later batches counts more).

## Top 10 rules by the earlier half, scored on the later half

| # | rule | earlier: n | win rate | later: n | win rate (90% CI) | later, new deployers only: n | win rate | later: result per SOL spent | later: median first sell (s) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | dev buy > 1.5 SOL | 6 | 100.0% | 8 | 75.0% (46%–91%) | 6 | 66.7% | +0.537 | 3 |
| 2 | dev buy > 1.5 SOL + hour (IST): 08–12 IST | 6 | 100.0% | 7 | 85.7% (55%–97%) | 5 | 80.0% | +0.617 | 2 |
| 3 | dev buy > 1.5 SOL + ticker from the name: yes | 6 | 100.0% | 6 | 83.3% (50%–96%) | 4 | 75.0% | +0.673 | 3 |
| 4 | dev buy 1.5–5 SOL | 5 | 100.0% | 7 | 71.4% (41%–90%) | 6 | 66.7% | +0.317 | 3 |
| 5 | dev buy 1.5–5 SOL + hour (IST): 08–12 IST | 5 | 100.0% | 6 | 83.3% (50%–96%) | 5 | 80.0% | +0.381 | 3 |
| 6 | dev buy 1.5–5 SOL + ticker from the name: yes | 5 | 100.0% | 5 | 80.0% (44%–95%) | 4 | 75.0% | +0.420 | 3 |
| 7 | dev buy > 2 SOL | 5 | 100.0% | 7 | 71.4% (41%–90%) | 5 | 60.0% | +0.544 | 3 |
| 8 | dev buy > 2 SOL + hour (IST): 08–12 IST | 5 | 100.0% | 6 | 83.3% (50%–96%) | 4 | 75.0% | +0.632 | 3 |
| 9 | dev buy > 2 SOL + ticker from the name: yes | 5 | 100.0% | 5 | 80.0% (44%–95%) | 3 | 66.7% | +0.696 | 3 |
| 10 | dev buy > 2.5 SOL | 5 | 100.0% | 6 | 66.7% (35%–88%) | 4 | 50.0% | +0.588 | 4 |

## How much the earlier-half pick overstates (selection bias)

| rules taken | mean earlier-half win rate | mean later-half win rate | later half beats all launches (later) |
|---|---|---|---|
| top 1 | 100.0% | 75.0% | 1 of 1 |
| top 5 | 100.0% | 79.8% | 5 of 5 |
| top 10 | 100.0% | 78.0% | 10 of 10 |
| top 20 | 100.0% | 66.0% | 16 of 20 |

## Single choices, all closed plain SOL launches (both halves)

| choice | launches | win rate (90% CI) | earlier half | later half | result per SOL spent |
|---|---|---|---|---|---|
| dev buy 0–0.5 SOL | 10 | 10.0% (2%–35%) | 0.0% (5) | 20.0% (5) | +0.022 |
| dev buy 2–5 SOL | 10 | 80.0% (54%–93%) | 100.0% (4) | 66.7% (6) | +0.342 |
| dev buy 2.5–3 SOL | 3 | 100.0% (53%–100%) | 0.0% (0) | 100.0% (3) | +0.626 |
| dev buy 4–5 SOL | 4 | 100.0% (60%–100%) | 100.0% (4) | 0.0% (0) | +0.379 |
| round dev buy (x.00 SOL) | 6 | 83.3% (50%–96%) | 100.0% (2) | 75.0% (4) | +0.748 |
| dev buy not a round amount | 22 | 45.5% (29%–62%) | 41.7% (12) | 50.0% (10) | +0.339 |
| hour (IST): 08–12 IST | 25 | 56.0% (40%–71%) | 50.0% (14) | 63.6% (11) | +0.568 |
| hour (IST): 20–24 IST | 3 | 33.3% (8%–75%) | 0.0% (0) | 33.3% (3) | -0.010 |
| theme: animal | 4 | 50.0% (18%–82%) | 33.3% (3) | 100.0% (1) | +0.613 |
| theme: crypto/money | 5 | 100.0% (65%–100%) | 100.0% (3) | 100.0% (2) | +0.819 |
| theme: no keyword | 17 | 41.2% (24%–61%) | 37.5% (8) | 44.4% (9) | +0.278 |
| script: Latin | 28 | 53.6% (38%–68%) | 50.0% (14) | 57.1% (14) | +0.519 |
| spam/test name: no | 28 | 53.6% (38%–68%) | 50.0% (14) | 57.1% (14) | +0.519 |
| ticker from the name: no | 6 | 16.7% (4%–50%) | 0.0% (4) | 50.0% (2) | +0.035 |
| ticker from the name: yes | 22 | 63.6% (46%–78%) | 70.0% (10) | 58.3% (12) | +0.582 |
| known memecoin ticker: no | 28 | 53.6% (38%–68%) | 50.0% (14) | 57.1% (14) | +0.519 |
| metadata URI: has URI | 3 | 33.3% (8%–75%) | 0.0% (0) | 33.3% (3) | -0.010 |
| launch tool: pump.fun site (ipfs.io) | 3 | 33.3% (8%–75%) | 0.0% (0) | 33.3% (3) | -0.010 |

## Bundles, left out above (dev wallet only)

0 closed plain SOL launches had other wallets buying inside the create tx; the dev wallet won 0.0% (–), result per SOL spent –. Not comparable: the co-buyers' own results (the operator's other wallets) are not in it. The early-buyers report ("bundles' whole result") adds them where fetched.
