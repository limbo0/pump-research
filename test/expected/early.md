
**5 coins** from 1 file(s), window: the first 15 s after the create tx. Every Pump trade of each coin in that window comes from
the bonding curve's own transactions; for the largest other buyers, who last sent them SOL before their buy (one hop, the newest few transactions).
Labels (early-core.ts): **linked** = bought in the create tx, or a dev wallet signed/paid their tx, or a dev wallet funded them, or the deployer's own funder did.
**Operator pattern** (also linked): a wallet that bought early in ≥ 5 coins, ≥ 80% of them with one exact non-round dev buy, and in ≥ 30% of all coins with it
(one operator's series of launches from fresh deployer wallets, funded further back than one hop). A cross-coin pattern, not a per-coin fact.
*Shares a funder with another early buyer* is not counted as linked (an exchange funds many wallets). **No link found is not proof of independence**:
a bundle funded through a second hop, or longer before the buy, looks the same.

## Coverage

Fetched 5. RPC requests: median 1285 per coin, 5747 in all.
Window covered in full for 5 coins.
Other wallets' buys in the covered window: 76.3 SOL; 72.5% of it by buyers whose links were checked.
Ledger outcome known for 5 coins (5 closed: win or loss).

## Who bought in the window (other wallets' SOL into buys)

| real dev buy | coins | others' SOL | in the create tx | signed or paid by a dev wallet | funded by a dev wallet | same funder as the deployer | operator pattern (one exact dev buy) | shares a funder with another early buyer | no link found | not checked |
|---|---|---|---|---|---|---|---|---|---|---|
| 2–3 SOL | 2 | 46.1 | 0.0% | 0.0% | 9.1% | 0.0% | 0.0% | 0.0% | 47.1% | 43.8% |
| 3–4 SOL | 2 | 19.7 | 15.7% | 0.0% | 77.5% | 0.0% | 0.0% | 0.0% | 2.6% | 4.2% |
| 4–5 SOL | 1 | 10.5 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 99.9% | 0.1% |
| all | 5 | 76.3 | 4.1% | 0.0% | 25.6% | 0.0% | 0.0% | 0.0% | 42.9% | 27.5% |

By slot after the create (all coins): the create's own slot can only be reached by a bundle or by a bot that saw the create first.

| slots after create | buyers | others' SOL | linked share | no link found share |
|---|---|---|---|---|
| 0 (create slot) | 18 | 33.9 | 66.7% | 33.3% |
| 1–2 | 21 | 4.4 | 0.0% | 57.1% |
| 3–10 | 24 | 12.0 | 0.0% | 42.6% |
| > 10 | 61 | 26.1 | 0.0% | 53.0% |

## Real devs' outcomes by what the early buyers were (closed launches, from the ledger)

**Bundled** = at least one linked early buyer. Unlinked buying = net curve points bought in the window by other wallets not linked (incl. not checked).
Result per SOL spent = the dev wallets' result / SOL into their buys (median).

| group | closed | win rate (90% CI) | median result per SOL spent |
|---|---|---|---|
| all | 5 | 60.0% (27%–86%) | 0.253 |
| bundled (≥ 1 linked early buyer) | 2 | 100.0% (42%–100%) | 1.145 |
| no linked early buyer found | 3 | 33.3% (8%–75%) | -0.022 |
| … and unlinked buying < 10 pts | 2 | 0.0% (0%–58%) | -0.022 |
| … and unlinked buying 10–30 pts | 1 | 100.0% (27%–100%) | 0.253 |
| … and unlinked buying ≥ 30 pts | 0 | – (–) | – |
| no linked early buyer found, dev buy 2–3 SOL | 1 | 0.0% (0%–73%) | -0.022 |
| no linked early buyer found, dev buy 3–4 SOL | 1 | 0.0% (0%–73%) | -0.045 |
| no linked early buyer found, dev buy 4–5 SOL | 1 | 100.0% (27%–100%) | 0.253 |
| no linked early buyer found, 2–5 SOL round (x.00) | 1 | 0.0% (0%–73%) | -0.045 |
| … round (x.00), unlinked buying ≥ 10 pts (0% of them) | 0 | – (–) | – |
| no linked early buyer found, 2–5 SOL other amounts | 2 | 50.0% (12%–88%) | 0.253 |
| … other amounts, unlinked buying ≥ 10 pts (50% of them) | 1 | 100.0% (27%–100%) | 0.253 |

## Selling into buying: others' net buying before the dev's first sell (closed, one buy, no co-buyers in the create tx)

Launches whose dev first sold inside the window: 3. Net buying = every other wallet's Pump buys minus sells before that sell, in curve points.
The simulation's best plan (`mkt-all-at +2pt`) sells at +2 pts; this is the same quantity for real devs (facts; the dev chose when to sell).

| others' net buying before the first sell | launches | win rate (90% CI) | one sell: win rate | 2+ sells: win rate | median result per SOL spent |
|---|---|---|---|---|---|
| < 0.5 pt | 0 | – (–) | – | – | – |
| 0.5–2 pt | 1 | 0.0% (0%–73%) | – | 0.0% (1) | -0.022 |
| 2–5 pt | 0 | – (–) | – | – | – |
| 5–10 pt | 0 | – (–) | – | – | – |
| ≥ 10 pt | 2 | 100.0% (42%–100%) | – | 100.0% (2) | 1.145 |

≥ 2 pts and the first sell within 5 s: 100.0% (2); of them sold everything in one sell: –.

### Does the buying come? Unlinked wallets' net buying reaching the trigger within 10 s (coins covered ≥ 10 s)

| dev buy | coins | reaches +2 pts (90% CI) | reaches +3 pts |
|---|---|---|---|
| 2–5 SOL round (x.00) | 2 | 50.0% (12%–88%) | 50.0% |
| 2–5 SOL other amounts | 3 | 66.7% (25%–92%) | 66.7% |
| exactly 3.00 SOL | 1 | 100.0% (27%–100%) | 100.0% |
| exactly 4.00 SOL | 1 | 0.0% (0%–73%) | 0.0% |

## Bundles: the dev wallets' result vs the whole bundle's

A bundle's linked wallets are the deployer's money too. Their result here is their Pump-logged net for this coin (tx fees, tips and rent not
included, so the bundle's true result is slightly worse). Counted only where every linked wallet's trades are complete and it holds nothing.
Bundled closed launches: 2; with every linked wallet settled: 2.

| | win rate | median result (SOL) | total (SOL) |
|---|---|---|---|
| dev wallets only | 100.0% | 3.479 | 4.47 |
| dev wallets + linked wallets | 50.0% | 2.744 | 2.70 |

## The unlinked early buyers

Wallets that bought early in ≥ 3 coins of ≥ 3 different deployers: **1**, with 8.9% of the unlinked early SOL. They buy across unrelated deployers' coins, so they would likely buy ours too (evidence, not proof).

| wallet | coins | deployers | SOL bought | median slots after create | prior txs (capped at 20) |
|---|---|---|---|---|---|
| haqq…qqqq | 3 | 3 | 4.79 | 3 | 20 |

Checked unlinked buyers: 37; **fresh wallets** (< 5 transactions before their buy): 0, 0.0% of their SOL. A fresh wallet buying in the first seconds is typical of a bundle wallet.
