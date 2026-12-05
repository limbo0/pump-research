
**Spec:** launch tool **any**, round dev buy (x.00) of 2–5 SOL, no bundle; sell everything once unlinked wallets' net buying reaches **+3 curve points**
within **5 s** of the create. 2 coins of the spec with early data covering 5 s (5 early coins, 5 ledger coins).
Both halves are on-chain facts about other deployers; the combined number is an estimate from them. A live launch is the only test of ours.

| group | 1. the buying comes (no linked buyer) | 2. devs who did it: won | their mean result per SOL | estimate (1 × 2) |
|---|---|---|---|---|
| all | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| earlier half (by create time) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| later half | – | – | – | – |
| later half, wallets not seen in the earlier half | – | – | – | – |
| created after the spec was fixed (2026-12-02 22:12 IST): forward test | – | – | – | – |
| 2026-11-29 (IST) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| hour 08–12 IST | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| 2026-11-29 (latest day), its hour bands only | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| earlier days, the same hour bands (08–12 IST) | – | – | – | – |
| dev buy 3.00 SOL | – | – | – | – |
| dev buy 4.00 SOL | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| deployer's first coin in our data (like ours) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| deployer with earlier coins | – | – | – | – |
| deployer wallet funded < 1 h before the create | – | – | – | – |
| deployer wallet: no SOL in within the hour before (none found or older) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| deployer wallet: SOL came in among its last 3 txs before the create | – | – | – | – |
| … and its first spec coin in our data | – | – | – | – |
| deployer wallet: no SOL in among its last 3 txs (its own activity) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| … and its first spec coin in our data | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| wallet with one launch of the spec here (one-off) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| wallet with 2+ launches of the spec | – | – | – | – |
| following every rule: ticker ≤ 8, the wallet's first spec coin or all its earlier ones drew the buying | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| … the wallet's first spec coin (a launch of ours) | 0.0% (0 of 1; 90% CI 0–73%) | – | – | – |
| … a later coin of the series (all earlier ones drew the buying) | – | – | – | – |
| … created after the spec was fixed (forward test) | – | – | – | – |
| … launched 12–24 IST (a lean, free to choose) | – | – | – | – |

Deployer wallet rows (facts): 0 coins with the deployer wallet's history fetched, 2 without (`npm run early-buyers -- --deployer-history`).

Launches per wallet: 2 launches from 2 deployer wallets (0 with 5 or more; the most 1).
Up to 3,000 transactions before the create are counted; the age is the oldest counted one's. A wallet with more than that is at least that old: it is in an age row only once its counted transactions already span 30 days.

Losses of the plan come from launches where the buying never reaches the trigger (the dev sells into nothing: fees and costs, a few %),
and from bots or the tool's traders changing their habits: watch the later-half and per-day rows.

## Factor register: what known before the launch moves "the buying comes" (1 coins without a linked buyer)
Facts about other deployers' coins, each factor a split: A (named) vs the rest. Δ = A's rate − the rest's, in points (coins A/rest).
Status: **holds** = same sign in the earlier half, the later half, the forward test and without the latest day, and chance < 0.05 on all coins and without the latest day; **lean** = same sign in both halves,
chance < 0.2; **flips** = the halves disagree (no stable effect); otherwise no clear difference. Chance = two-sided, two-proportion test (launches
of one wallet aren't independent, so it is optimistic). Correlations, not causes. The full list with costs and timing: `docs/win-factors.md`.

| factor | kind | Δ earlier half | Δ later half | Δ forward test | Δ without the latest day | all: A vs rest | chance | status |
|---|---|---|---|---|---|---|---|---|
| launch tool Axiom (metadata on j7m.io; vs every other tool) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| market gate: the buying came on ≥ 80% of the spec launches in the hour before (≥ 3 of them; vs fewer) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| Bayesian market gate: posterior P(buying) ≥ 0.85, recent spec coins weighted exp(−age/1 h) (vs below) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| Bayesian market gate: posterior P(buying) ≥ 0.85, recent spec coins weighted exp(−age/3 h) (vs below) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| new ticker: no coin of any type used it in the 60 min before (vs a copy) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| topical: a word of the name used by ≥ 3 coins of other deployers in the 60 min before (vs not) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| metadata: a description of any length (vs empty) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| metadata: links a tweet (x.com/…/status/…; vs a profile or nothing) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| deployer wallet with ≥ 1,000 earlier transactions (vs fewer) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| deployer wallet at the history count's cap, ≥ 3,000 earlier transactions (vs fewer; cut chosen after seeing the data) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| … among one-off launchers only (like ours) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |

### The same on each wallet's first spec coin only (1 coins): the launch ours would be, and its weak point
A fresh wallet launches only first coins, so what moves the buying there is what matters for our launch. Halves and slices are
re-cut on these coins; the rest as above. Factors that are one-sided here are left out.
Status: **holds** = same sign in the earlier half, the later half, the forward test and without the latest day, and chance < 0.05 on all coins and without the latest day; **lean** = same sign in both halves,
chance < 0.2; **flips** = the halves disagree (no stable effect); otherwise no clear difference. Chance = two-sided, two-proportion test (launches
of one wallet aren't independent, so it is optimistic). Correlations, not causes. The full list with costs and timing: `docs/win-factors.md`.

| factor | kind | Δ earlier half | Δ later half | Δ forward test | Δ without the latest day | all: A vs rest | chance | status |
|---|---|---|---|---|---|---|---|---|
| launch tool Axiom (metadata on j7m.io; vs every other tool) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| market gate: the buying came on ≥ 80% of the spec launches in the hour before (≥ 3 of them; vs fewer) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| Bayesian market gate: posterior P(buying) ≥ 0.85, recent spec coins weighted exp(−age/1 h) (vs below) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| Bayesian market gate: posterior P(buying) ≥ 0.85, recent spec coins weighted exp(−age/3 h) (vs below) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| new ticker: no coin of any type used it in the 60 min before (vs a copy) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| topical: a word of the name used by ≥ 3 coins of other deployers in the 60 min before (vs not) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| metadata: a description of any length (vs empty) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| metadata: links a tweet (x.com/…/status/…; vs a profile or nothing) | choice | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| deployer wallet with ≥ 1,000 earlier transactions (vs fewer) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| deployer wallet at the history count's cap, ≥ 3,000 earlier transactions (vs fewer; cut chosen after seeing the data) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |
| … among one-off launchers only (like ours) | condition | – (0/0) | – (0/0) | – (0/0) | – (0/0) | – vs – | – | too few |

Ticker known for 1 coins (run files and shadow sessions); market heat for 1 (a run recorded the 10 minutes before; shadow-only coins lack it).

## One wallet, many launches: does the buying fade? (1 coins without a linked buyer, 2 deployer wallets)
Facts: each wallet's spec coins in create order. Do the buyers learn to avoid a wallet that keeps dumping on them, and does its previous coin tell
how the next goes? (A wallet's later launches are survivors: wallets whose coins drew nothing may have stopped launching.)

| the coin is the wallet's … | the buying comes |
|---|---|
| 1st spec coin in our data (like ours) | 0.0% (0 of 1; 90% CI 0–73%) |
| 2nd | – |
| 3rd–5th | – |
| 6th or later | – |
| previous coin: the buying came | – |
| previous coin: it didn't | – |
| previous coin: its dev sold within ~2 s (5 slots) | – |
| previous coin: its dev sold later, or not in the window | – |
| previous launch < 10 min before | – |
| previous launch ≥ 1 h before | – |

## Which trigger: chosen on the earlier half, scored on the later half (1 / 1 coins of the spec)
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

## When the trigger doesn't come (+3 pts within 5 s; 1 coins of 1 without a linked buyer)
- reaches +3 pts within 10 s after all: 0.0% (0 of 1; 90% CI 0–73%)
- reaches +3 pts within 15 s after all: 0.0% (0 of 1; 90% CI 0–73%)
- the real devs of these coins (closed, one buy, no co-buyers): won 0.0% (0 of 1; 90% CI 0–73%), mean result -4.5% per SOL (facts; they chose their own sells)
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

By IST day: share of coins still ≥ +2 pts that many slots after the trigger slot. A weak day (less buying) whose buying also fades sooner would need a faster sell.

| day | 1 (~0.4 s) | 3 (~1.2 s) | 5 (~2.0 s) | 8 (~3.2 s) | 13 (~5.2 s) |
|---|---|---|---|---|---|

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

## Risk: what a launch of ours makes or loses, replayed on the facts (1 coins of the spec without a linked buyer)
**Estimate built from facts.** Each coin's real trades replayed with our dev in its dev's place: we buy what it bought in the create tx (same tokens, same
cost), every other wallet's trades stay as they were (up to our sell they are the trades they really made after the same create and dev buy), and we
sell everything k slots after the trigger's slot, or at 5 s (+ k slots) if it didn't fire, at the worse of landing first or last in that slot.
Exact curve math (`curve.ts`) on each run's parameters. Win = result > 0 after the launch overhead. Creator fees (ours to claim) are not counted.

- Launch overhead (the real spec devs' measured cost beyond their Pump trades: create rent, tx and priority fees, tips, the launch tool's fee, rent back; 1 clean closed launches): median 0.0834 SOL per launch; it scales with the SOL traded: median 1.0% of buy + sells (10th–90th pct 1.0%–1.0%). Charged at the median rate on each replayed launch's buy + sell (stressed: the 90th pct).
- Creator fees we could claim (our own buy and sell + the others' trades before our sell; not in the results): mean 0.0247 SOL per launch (k = 3).
- Left out: 0 without run parameters; at k = 3, 0 whose dev buy is missing from the facts or whose early window doesn't cover the sell.

**The replay checked against real sells** (3 dev sells in 1 coins' windows, each priced from the curve state rebuilt from all earlier trades
vs what it really returned): error per SOL bought median 0.000%, 90th pct 0.000%, largest 0.000%; mean signed -0.000% (positive = the replay is optimistic).

| sell lands after the trigger slot | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per 5.00 SOL launch (n) |
|---|---|---|---|---|---|---|---|---|
| 1 slot (~0.4 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| 3 slots (~1.2 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| 5 slots (~2.0 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| 8 slots (~3.2 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| 3 slots, creator fees claimed (ours, counted) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -2.8% | -2.8% | -2.8% | -2.8% | -2.8% | – |

Where the overhead is paid (facts, the same 1 launches' transactions): the create + buy tx 0.7% of its SOL (median, 1 txs; create rent included), each sell 1.3% of its SOL (1 txs; 0 sent straight to Pump, the rest through routers that take their own fee, plus tips).
A sell sent straight to Pump skips the router's fee (scenario, estimate: the create tx's rate on our buy, a 0.01 SOL tip on the sell, assumed):

| 3 slots, sell straight to Pump (0.01 SOL tip) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -2.4% | -2.4% | -2.4% | -2.4% | -2.4% | – |
| 3 slots, straight to Pump + creator fees claimed (the launch as we'd run it) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| … where the trigger didn't fire (a miss, sold at 5 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| … following every rule, the wallet's first spec coin (our launch) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| … the same, forward test (created after the spec was fixed) | 0 | – | – | – | – | – | – | – |

**Dynamic exit** (optimal stopping on slots, estimate, as we'd run it): hold while the others' net buying rises, sell when it falls d pts below its
peak or C slots after the trigger; the sell lands 3 slots after the decision. 1 coins whose early window covers 20 slots after the trigger;
(d, C) chosen on the earlier half (most wins, then the highest mean). Earlier half, top 5 of 31: 0.5 pts / 2 slots 0.0% 0.0%; 0.5 pts / 5 slots 0.0% 0.0%; 0.5 pts / 8 slots 0.0% 0.0%; 0.5 pts / 13 slots 0.0% 0.0%; 0.5 pts / 20 slots 0.0% 0.0%.
Highest mean on the earlier half instead: sell when 0.5 pts below the peak, at most 2 slots after the trigger: 0.0% wins, mean 0.0% (what chasing the upside costs in wins).

| exit rule | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per 5.00 SOL launch (n) |
|---|---|---|---|---|---|---|---|---|
| later half: fixed: sell at the trigger (lands 3 slots later) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| later half: sell when 0.5 pts below the peak, at most 2 slots after the trigger (chosen) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| forward test: fixed: sell at the trigger (lands 3 slots later) | 0 | – | – | – | – | – | – | – |
| forward test: sell when 0.5 pts below the peak, at most 2 slots after the trigger (chosen) | 0 | – | – | – | – | – | – | – |
| market gate open (≥ 80% of the hour's ≥ 3 earlier spec launches drew the buying) | 0 | – | – | – | – | – | – | – |
| market gate closed (below 80%): launching anyway | 0 | – | – | – | – | – | – | – |

Hold length after the trigger, wins and mean result per SOL (earlier half → later half):

| hold | earlier half | later half | forward test |
|---|---|---|---|
| none (sell at the trigger) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |
| 2 slots (~0.8 s) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |
| 5 slots (~2.0 s) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |
| 8 slots (~3.2 s) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |
| 13 slots (~5.2 s) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |
| 20 slots (~8.0 s) | 0.0% / +0.0% | 0.0% / -1.8% | 0.0% / +0.0% |

| real dev still holding at the longer sell (1 coins): fixed: sell at the trigger (lands 3 slots later) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |
| … same coins: sell when 0.5 pts below the peak, at most 2 slots after the trigger | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -1.8% | -1.8% | -1.8% | -1.8% | -1.8% | – |

By group, landing 3 slots after the trigger slot (~1.2 s):

| group | launches | wins | mean result per SOL | median | 5th pct | worst | mean when losing | mean SOL per 5.00 SOL launch (n) |
|---|---|---|---|---|---|---|---|---|
| the trigger fired | 0 | – | – | – | – | – | – | – |
| … on buys in the create's own slot | 0 | – | – | – | – | – | – | – |
| … in a later slot | 0 | – | – | – | – | – | – | – |
| it didn't (sold at 5 s) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| earlier half (by create time) | 0 | – | – | – | – | – | – | – |
| later half | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| later half, wallets not seen in the earlier half | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| created after the spec was fixed (2026-12-02 22:12 IST): forward test | 0 | – | – | – | – | – | – | – |
| … and the wallet's first spec coin in our data | 0 | – | – | – | – | – | – | – |
| wallet with one launch of the spec here (one-off) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| the wallet's first spec coin in our data | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| deployer wallet funded < 1 h before the create | 0 | – | – | – | – | – | – | – |
| … and its first spec coin in our data | 0 | – | – | – | – | – | – | – |
| deployer wallet: SOL came in among its last 3 txs before the create | 0 | – | – | – | – | – | – | – |
| … and its first spec coin in our data | 0 | – | – | – | – | – | – | – |
| … and created after the spec was fixed (forward test), first coin | 0 | – | – | – | – | – | – | – |
| deployer wallet: no SOL in among its last 3 txs, first coin | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| the wallet's previous spec coin won here | 0 | – | – | – | – | – | – | – |
| the wallet's previous spec coin lost here | 0 | – | – | – | – | – | – | – |
| the wallet's 2nd spec coin, its 1st won here (a series of ours) | 0 | – | – | – | – | – | – | – |
| the wallet's 3rd–5th, all earlier ones won here | 0 | – | – | – | – | – | – | – |
| forward test: the wallet's previous spec coin won here | 0 | – | – | – | – | – | – | – |
| following every rule (ticker ≤ 8; first coin, or all earlier ones drew the buying) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| … the wallet's first spec coin (a launch of ours) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| … a later coin of the series | 0 | – | – | – | – | – | – | – |
| … forward test (created after the spec was fixed) | 0 | – | – | – | – | – | – | – |
| … forward test, the wallet's first spec coin | 0 | – | – | – | – | – | – | – |
| 2026-11-29 (IST) | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| hour 08–12 IST | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| 2026-11-29 (latest day), its hour bands only | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| earlier days, the same hour bands (08–12 IST) | 0 | – | – | – | – | – | – | – |
| dev buy 3.00 SOL | 0 | – | – | – | – | – | – | – |
| dev buy 4.00 SOL | 1 | 0.0% (0 of 1; 90% CI 0–73%) | -3.5% | -3.5% | -3.5% | -3.5% | -3.5% | – |
| dev buy 5.00 SOL | 0 | – | – | – | – | – | – | – |

**Execution (facts, real devs: closed, one buy, no co-buyers, no linked buyer):**
- Another wallet's sell earlier in the same slot as the dev's first sell (it sold ahead): –; for sells landing ≤ 5 slots after the trigger slot: –.
- Sandwiched (one wallet sold just before the dev's first sell and bought after it, same slot): –.
- A failed transaction paid by a dev wallet before its first sell landed (most likely a sell that didn't land): 0.0% (0 of 1; 90% CI 0–73%). Coins whose failed txs were too many to fetch (bots probing): 0.

**Bankroll over many launches of 5.00 SOL each** (estimate; results per SOL resampled, launches independent, 4,000 draws, seeded).
"Stressed": the buying comes only at the lower 90% bound for one-off wallets (0.0% of 1), every sell lands 5 slots late, overhead at its 90th pct rate.
"Series": up to 10 launches per wallet, a fresh wallet after a loss (first launches drawn from wallets' first spec coins, 1; later ones from coins after the wallet's previous one won, 0).

| launches | scenario | ending below the start | median total (SOL) | 5th pct total (SOL) | 95th pct worst drawdown (SOL) |
|---|---|---|---|---|---|
| 10 | series (k = 3) | – | – | – | – |
| 10 | as the facts (k = 3) | 100.0% | -1.73 | -1.73 | 1.73 |
| 10 | stressed | – | – | – | – |
| 20 | series (k = 3) | – | – | – | – |
| 20 | as the facts (k = 3) | 100.0% | -3.46 | -3.46 | 3.46 |
| 20 | stressed | – | – | – | – |
| 50 | series (k = 3) | – | – | – | – |
| 50 | as the facts (k = 3) | 100.0% | -8.65 | -8.65 | 8.65 |
| 50 | stressed | – | – | – | – |

If the buying stopped coming altogether (the edge gone: bots or the tool's traders change), every launch is a no-buyer launch: -3.5% each (the "didn't" row), so 10 / 20 / 50 launches of 5.00 SOL lose 1.73 / 3.46 / 8.65 SOL. The per-day rows and shadow sessions watch for it.

Under 20 coins: noise, shown for the record.
