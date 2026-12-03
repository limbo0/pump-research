
**Spec:** launch tool **Axiom (j7m.io)**, round dev buy (x.00) of 2–5 SOL, no bundle; sell everything once unlinked wallets' net buying reaches **+3 curve points**
within **5 s** of the create. 0 coins of the spec with early data covering 5 s (5 early coins, 5 ledger coins).
Both halves are on-chain facts about other deployers; the combined number is an estimate from them. A live launch is the only test of ours.

| group | 1. the buying comes (no linked buyer) | 2. devs who did it: won | their mean result per SOL | estimate (1 × 2) |
|---|---|---|---|---|
| all | – | – | – | – |
| earlier half (by create time) | – | – | – | – |
| later half | – | – | – | – |
| later half, wallets not seen in the earlier half | – | – | – | – |
| deployer's first coin in our data (like ours) | – | – | – | – |
| deployer with earlier coins | – | – | – | – |
| wallet with one launch of the spec here (one-off) | – | – | – | – |
| wallet with 2+ launches of the spec | – | – | – | – |

Deployer wallet rows (facts): 0 coins with the deployer wallet's history fetched.

Launches per wallet: 0 launches from 0 deployer wallets (0 with 5 or more; the most 0).
Up to 3,000 transactions before the create are counted; the age is the oldest counted one's. A wallet with more than that is at least that old: it is in an age row only once its counted transactions already span 30 days.

Losses of the plan come from launches where the buying never reaches the trigger (the dev sells into nothing: fees and costs, a few %),
and from bots or the tool's traders changing their habits: watch the later-half and per-day rows.

## Which trigger: chosen on the earlier half, scored on the later half (0 / 0 coins of the spec)
Each cell: estimate (the buying comes × devs who did it won) on the earlier half → on the later half. Cells with < 20 devs who did it on the earlier half
can't be picked (shown in brackets). Facts in both factors; the product is an estimate.

| pts \ within | 2 s | 3 s | 5 s | 10 s | 15 s |
|---|---|---|---|---|---|
| +1 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +2 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +3 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +4 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +5 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +7 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |
| +10 | (– → –) | (– → –) | (– → –) | (– → –) | (– → –) |

No cell has ≥ 20 devs who did it on the earlier half: too few coins to choose.

## When the trigger doesn't come (+3 pts within 5 s; 0 coins of 0 without a linked buyer)
- reaches +3 pts within 10 s after all: –
- reaches +3 pts within 15 s after all: –
- the real devs of these coins (closed, one buy, no co-buyers): won –, mean result – per SOL (facts; they chose their own sells)
- under 20 coins: noise, shown for the record.

## Reaction time: the others' net buying 0–10 s after the trigger (+3 pts within 5 s; 0 coins where it fired)
What a sell landing that late would sell into. Facts: the other (unlinked) wallets' net buying in curve points, block times in whole seconds.
Devs who sold into ≥ 2 pts won ~97–99% (above); below ~0.5 pts the fees and costs aren't covered.

| sell lands after the trigger | coins covered | still ≥ +2 pts | ≥ +1 pt | below +0.5 pts | median net (pts) |
|---|---|---|---|---|---|
| 0 s | 0 | – | – | – | – |
| 1 s | 0 | – | – | – | – |
| 2 s | 0 | – | – | – | – |
| 3 s | 0 | – | – | – | – |
| 5 s | 0 | – | – | – | – |
| 10 s | 0 | – | – | – | – |

## Reaction in slots: the others' net buying 0–25 slots after the trigger slot (0 coins where it fired)
The same as above, by slot (~0.4 s each): what a sell landing that many slots after the trigger's slot would sell into. Facts. A sell sent after seeing the
trigger lands in a later slot, so after those buys; a sell landing in the trigger's own slot may land before them (see the devs' table below).

| sell lands after the trigger slot | coins covered | still ≥ +2 pts | below +0.5 pts | median net (pts) |
|---|---|---|---|---|
| 1 (~0.4 s) | 0 | – | – | – |
| 2 (~0.8 s) | 0 | – | – | – |
| 3 (~1.2 s) | 0 | – | – | – |
| 5 (~2.0 s) | 0 | – | – | – |
| 8 (~3.2 s) | 0 | – | – | – |
| 13 (~5.2 s) | 0 | – | – | – |
| 25 (~10.0 s) | 0 | – | – | – |

## Real devs' first sell, in slots after the trigger slot (0 closed launches, one buy, no co-buyers, no linked buyer)
How soon after the buying crossed the trigger the real devs' sells landed, and how they did. Facts; they chose their own timing (later sellers may have
watched the buying grow, so the later rows are not a safe plan for everyone). "Before the buying": the sell landed earlier in the trade order than
the trades that took the others' net to the trigger (same slot), i.e. it sold into less.

| first sell landed | devs (after the buying) | won | median result per SOL | worst | before the buying: devs, won |
|---|---|---|---|---|---|
| 0–3 slots (≤ ~1.2 s) | 0 | – | – | – | 0, 0 |
| 4–7 (~1.6–2.8 s) | 0 | – | – | – | 0, 0 |
| 8–12 (~3.2–4.8 s) | 0 | – | – | – | 0, 0 |
| 13–25 (~5–10 s) | 0 | – | – | – | 0, 0 |
| 26+ (> 10 s) | 0 | – | – | – | 0, 0 |

Share of these devs whose sell landed within 3 slots of the trigger: –; within 5: –.
