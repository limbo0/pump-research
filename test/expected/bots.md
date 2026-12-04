
**1 bots** in 5 early-buyer coins. A bot here = a wallet that bought in the first seconds of ≥ 3 coins of ≥ 3
different deployers and was never linked to a deployer (bought in a create tx, signed/paid by or funded by dev wallets). That behaviour, buying
fast across unrelated deployers' coins, is what a bot that would also buy *our* coin does; it is a definition from facts, not a proof.
Their results are Pump-logged amounts for each coin (fees included; tx fees, tips and rent not), counted when the bot's trades are complete and it holds nothing.

## Bots' share of early buying

| real dev buy | coins | coins with a bot entry | bots' share of others' early SOL | real win, coins with a bot entry | real win, without |
|---|---|---|---|---|---|
| 2.5–3 SOL | 2 | 100.0% | 6.7% | 50.0% (2) | – |
| 3–3.5 SOL | 1 | 0.0% | 0.0% | – | 100.0% (1) |
| 3.5–4 SOL | 1 | 0.0% | 0.0% | – | 0.0% (1) |
| 4–5 SOL | 1 | 100.0% | 18.8% | 100.0% (1) | – |
| all | 5 | 60.0% | 8.9% | 66.7% (3) | 50.0% (2) |
| 2–5 SOL, round amount (x.00) | 2 | 50.0% | 6.2% | 100.0% (1) | 0.0% (1) |
| 2–5 SOL, other amounts | 3 | 66.7% | 16.4% | 50.0% (2) | 100.0% (1) |

## The registry (most coins entered first)

1 bots; 3 settled (bot, coin) pairs of 3 entries (fetched: 3).

| bot | coins | deployers | median entry (slots / s after create) | median entry SOL | smallest dev buy entered | settled | win rate | net SOL | return on SOL in | median hold (s) | sold all in one sell |
|---|---|---|---|---|---|---|---|---|---|---|---|
| haqq…qqqq | 3 | 3 | 3 / 1 | 1.98 | 2.80 | 3 | 33% | -0.19 | -4% | 28 | 0% |

## How bots trade (all settled pairs)

| entry | pairs | win rate | median return on SOL in | median hold (s) | median sells |
|---|---|---|---|---|---|
| 1–2 slots | 1 | 0.0% | -3.1% | 49 | 2 |
| 3–10 slots | 1 | 0.0% | -7.6% | 28 | 4 |
| > 10 slots | 1 | 100.0% | 1.1% | 10 | 3 |
| all | 3 | 33.3% | -3.1% | 28 | 3 |

## The exit race: the dev's first sell against its bots' sells (closed launches, no linked early buyer)

Bots' first sells, seconds after the create, over settled (bot, coin) pairs. A dev that sells while the bots still hold sells into their buying;
after they sell, it competes with them for the remaining buyers. The dev's choice of when to sell is shown with its result (facts; the dev also
sees how the coin goes, so this is not a controlled experiment).

Bots' first sell: 10th pct – s, 25th – s, median – s, 75th – s (0 pairs in 0 launches with ≥ 2 settled bots).

| dev's first sell (Pump) | launches | win rate | result per SOL spent | median bots' first sell in them (s) |
|---|---|---|---|---|

## Do the bots' habits pay them? (settled pairs, 2–5 SOL coins, no linked early buyer)

If bots lose more on round-amount coins, a learning bot should stop favouring them and the round edge would fade; if they gain, it should last.

| coins | settled pairs | bots' win rate | median return | total return (net / SOL in) |
|---|---|---|---|---|
| round amount (x.00) | 0 | 0.0% | – | – |
| other amounts | 2 | 50.0% | 1.1% | -0.2% |
| Axiom, round amount | 0 | 0.0% | – | – |
| Axiom, other amounts | 0 | 0.0% | – | – |
| other tools (metadata recorded), round | 0 | 0.0% | – | – |
| other tools (metadata recorded), other amounts | 0 | 0.0% | – | – |

The spec (Axiom, round 2–5 SOL; closed launches): where its dev sold within 3 slots of the trigger (+3 pts within 5 s; our plan) the bots are sold
into before they sell. Bots can't tell such a dev apart beforehand; the total return on the spec says whether buying it still pays them.
Last column: the total without the coin where the bots lost the most SOL (a day carried by one crash is not a change of habit).

| coins | launches with settled bots | settled pairs | bots' win rate | median return | total return (net / SOL in) | total without the worst coin |
|---|---|---|---|---|---|---|
| the spec | 0 | 0 | 0.0% | – | – | – |
| … dev sold within 3 slots of the trigger (our plan) | 0 | 0 | 0.0% | – | – | – |
| … dev sold later, or before the trigger | 0 | 0 | 0.0% | – | – | – |

## The round-amount effect by day (real devs, closed, no linked early buyer, 2–5 SOL)

| created (IST day) | round: launches | win rate | other: launches | win rate |
|---|---|---|---|---|
| 2026-11-29 | 1 | 0.0% | 2 | 50.0% |

## Operators (bots last funded by the same wallet)

None found (funding is checked only for the 12 largest early buyers of each coin).
