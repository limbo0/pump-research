# Playbook: how a Pump.fun deployer becomes profitable (what we know so far)

The current answer in one place, rewritten as the data grows (by `/new-run`). The history and the evidence behind each line: `FINDINGS.md`.
Every number says whether it is an **on-chain fact** (what real deployers actually got, from the ledger) or a **simulation** (our dev replayed into
recorded coins, `npm run backtest`). Facts outrank simulations; neither is a promise for the next launch. A **win** = more SOL back than the dev buy cost.

**Last updated:** 2026-12-05 22:40 IST (market gate on every collected coin, simulation: on 5 Dec it splits the day by the hour, 78.9% (142) vs 54.9% (82) on 2–5 SOL coins, spec coins 90.5% vs 45.5% (~20 each); on the other days it almost never closes (30 of 2,109): plan step 5, a lean; `reports/backtest/20261205-2223-real.md`); 20:04 IST (shadow session 8: 5 Dec evening 8 of 9 drew the buying vs the night's 44 of 59; on first coins (our launch) only ticker ≤ 8 moves the buying, the other misses are base risk, each capped at about −4.8% (estimate); `reports/plan/20261205-2004.md`); 17:25 IST (**following every rule** (ticker ≤ 8, a fresh wallet per series retired at its first miss): buying 97.1% (482), risk replay 95.2%; our first launch 93.7% / 90.1%, later coins of a series 98.5% / 97.4%, forward-test first coins 75.8% (33, estimate); prefer 12–24 IST (a lean, free); `reports/plan/20261205-1724.md`); 17:15 IST (wallet history: no gap for one-off launchers like ours; win-factor register, `docs/win-factors.md`: **a ticker of ≤ 8 characters** drew the buying 95.9% vs 78.1% for longer ones, in every slice (facts); deployer wallets with < 1,000 earlier txs 77.8% (27) vs 94.8%; 3 vs 4–5 SOL no clear difference now; `reports/plan/20261205-1524.md`); 2026-12-05 09:25 IST (5 Dec night run `20261204-2150`: the weakest day on record: simulated `mkt-all-at +2pt` 70.3% of 229 2–5 SOL coins, Axiom round 69.6% of 46, vs 92–97% on 12-02…12-04; facts: buying 71.9% (32), new wallets' first coins 5 of 9; one night so far, not the hours; ledger and early facts of the run pending; FINDINGS "5 Dec night run"); 2026-12-04 22:14 IST (today's run's ledger: spec sellers 342 of 343, 4 Dec 20 of 20; forward test 142: buying 93.0%, risk 92.3% (estimate), first coins 14 of 19; bots lost −10.2% on 4 Dec spec coins, not one crash: watch whether 5 Dec repeats; FINDINGS "Today's run's ledger"); 2026-12-04 14:29 IST (deployer wallets funded within the hour before launching drew the buying 99.2% vs 97.0%, per wallet a lean; FINDINGS "How the deployer wallet got its SOL"); 2026-12-04 14:24 IST (one wallet, many launches: no penalty for dumping fast, 57 of 57; retire a wallet after its first miss: next coin 40% vs 99%; 12-03 dip = new wallets, FINDINGS "One wallet, many launches"); 2026-12-04 09:10 IST (0834 run's ledger + early facts: sellers into the buying won 322 of 323; risk later-half new wallets 83.7% (86) → ours ≈ 84–88%; the 12-03 dip is not the hours it covered: same hours on earlier days 98.4% vs 91.8%; FINDINGS "The 0834 run's ledger"); 2026-12-03 22:12 IST (run `20261203-0834` + shadow session 3: live and fact triggers agree 101 of 103; risk per IST day: today 90.1%, later-half new wallets 81.6% (87) → ours ≈ 82–88%, a downward drift to watch; FINDINGS "Run `20261203-0834`"); 2026-12-03 15:26 IST (shadow: 66 live spec launches, live and fact triggers agree 65 of 66; risk refreshed on 412 coins: k = 3 94.4%, one-off wallets 86.4%, today's buying 90.0% of 50: watch, FINDINGS "Shadow session 2"); 2026-12-03 14:17 IST (risk: our launch replayed on 362 spec coins, loss capped at ~5%, mean +30%, one-off wallets 89.8%; FINDINGS "Risk"); 2026-12-03 11:57 IST (shadow mode: trigger seen ~0.5 s after the create on 44 live launches, FINDINGS "Shadow mode, first session"); 2026-12-03 09:10 IST (run `20261202-1351` added: spec 96.9% on 381 coins, later half 142 of 142 sellers won; wallets not seen in the earlier half 90.9% (77), ours ≈ 90–92%; leave-one-day-out keeps +3 pts within 5 s, `reports/plan/20261203-0909.md`); 2026-12-03 00:09 IST (deployer wallets: one-off launchers ≈ 91%, ours ≈ 89–90% with a 1–2 s reaction); 2026-12-02 23:44 IST (reaction time: the sell must land within ~1 s; first-coin row 92.1% of 42); 22:12 IST (trigger grid out of sample: +3 pts within 5 s stays; sell at 5 s if it hasn't come, `reports/plan/20261202-2212.md`); 20:00 IST (the plan measured on Axiom launches: 99.5% / ≈ 96%); 19:57 IST (launch tool: Axiom, `reports/launch-rules/20261202-1957.md`); 19:41 IST (answer rewritten as a plan); 19:35 IST (selling into buying, facts: `reports/early/20261202-1934.md`; ledger sweep fix: `reports/deployers/20261202-1930.md`); 19:05 IST (fast lane: `reports/backtest/20261202-1903-real.md`); 17:05 IST (exit race with every bot pair, `reports/bots/20261202-1702.md`; times are IST from here on); 10:30 UTC (exit race, `reports/bots/20261202-1023.md`); 09:25 UTC (round-amount trigger: `reports/early/20261202-0918.md`, `reports/bots/20261202-0918.md`); (early buyers: `reports/early/20261202-0842.md`; launch rules: `reports/launch-rules/20261202-0708.md`; the rest 05:10 UTC) · 6 runs (7,866 plain SOL coins of 24,401 recorded), 6 ledgers (21,880 real launches) ·
reports: `reports/deployers/20261202-0458.md` (facts), `reports/backtest/20261202-0500.md`, `-0501-real.md` and `-0501-real-2.md` (simulation, 324 plans).

## The answer so far (rewritten 2026-12-02 19:41 IST; the history is in FINDINGS.md)
**The plan**
1. **Launch from Axiom with a dev buy of exactly 5.00 SOL (or 4.00)**; 3.00 works but drew the buying less often (later half 93.6% vs 97.3% for
   4–5 SOL; ahead in both halves and for one-off launchers, intervals overlapping: a lean, 2026-12-03 00:37 IST). Plain SOL coin, **no bundle**; keep the launch's extra costs
   (rent, priority fees, tips) near 0.02 SOL. **Ticker of 8 characters or fewer** (2026-12-05, facts: 95.9% of 517 vs 78.1% of 64 longer; 9–10 characters 82%, 11+ 69%; holds per wallet, without 5 Dec and on first coins). The amount: the factor register now shows no clear difference between 3.00 and 4–5 SOL (94.6% vs 93.4% of 581, the halves near 0). The launch tool matters more than the amount: Axiom round launches won 91.7% (300), the pump.fun site's 56% (25).
2. **Watch other wallets' net buying and sell everything at once when it reaches +3 curve points** (≈ 0.82 SOL after a 3.00 SOL buy; +2 pts ≈ 0.54 SOL
   also works when costs are low). That is usually **2–3 s** after the create. Not on a clock, not in parts. **Land the sell within ~1 s of seeing
   the trigger:** the buying overshoots (median +15.6 pts when it fires) but a few coins collapse fast; still ≥ +2 pts at 0 s on 99.0%, 1 s 97.3%,
   2 s 96.0%, 5 s 94.9% (facts, 297 Axiom round coins; `reports/plan/`, "Reaction time").
3. **If the buying hasn't come by 5 s, sell then:** that is the loss case (fees and costs, about −3%). Waiting doesn't help: on the 10 Axiom round coins
   where +3 pts hadn't come within 5 s, it came within 10 s on none; their real devs held and lost a mean 13% (facts, 10 coins; `reports/plan/20261202-2212.md`).
4. **One fresh wallet per series; retire it after its first miss** (2026-12-04): a wallet's next coin drew the buying on 99.0% after a coin that drew it
   (294) and 40% after one that didn't (10); dumping within ~2 s cost nothing (next coin 57 of 57), so the buyers don't learn against the plan
   (facts, `reports/plan/20261204-1424.md`; later coins are survivors). How the wallet is funded makes no clear difference (corrected 2026-12-05: the
   earlier 99.2% vs 97.0% lean was a selection artefact; with every coin's funding checked, funded < 1 h before 95.6% (158) vs 94.9% (391), first coins
   funded among their last 3 txs 94.7% (57) vs 90.7% (97), CIs overlap; facts, `reports/plan/20261205-0551.md`). Funding just before launching is harmless. **The wallet's history** (2026-12-05 17:15 IST, facts): wallets under the history count's cap (< 3,000 earlier transactions) drew the buying 67.3% (49 coins, 36 wallets) vs 96.4% (532), but **among one-off launchers, the group like ours, there is no gap: 88.9% (27) vs 87.8% (41)**. The gap is light wallets that keep launching after misses (two wallets: 8 misses in 9 coins), which the retire rule stops. A fresh wallet is fine: `docs/win-factors.md`.
5. **Market gate (lean, 2026-12-05 22:40 IST):** before launching, look at the spec-like launches (Axiom, round 2–5 SOL) of the hour before: if the
   buying (+3 pts within ~20 s) came on fewer than ~70–80% of them, wait. Simulation on every collected coin: on the 5 Dec dip the gate split the
   day (open 78.9%, closed 54.9% of 2–5 SOL coins; spec coins 90.5% vs 45.5%); on the other six days it closed on 30 of 2,109 coins (no cost).
   One dip event so far (FINDINGS "Market gate on every collected coin").

**Expected:** ≈ **96%** wins via Axiom (estimate from two facts: +3 pts of unlinked buying arrive within 5 s on 96.4% of Axiom round launches, and
Axiom round devs who sold into it within 5 s won 99.5%, 213 of 214, mean +49%; ~65–70% from the pump.fun site). **For a deployer's first
coin, like ours: ≈ 92%** (42 coins: buying 95.2%, plan followers 29 of 30); serial launchers do better; **with a 1–2 s reaction
≈ 93–94%** overall (the buying still ≥ +2 pts 1–2 s after the trigger on 96–97%). **The closest match to us, a wallet launching the spec once:
the buying came on 93.2% (59; 2026-12-03 09:10 IST, was 91.2% of 57), and on 90.9% (77) for later-half wallets never seen in the earlier half, so ≈ 89–91% for our launch with a 1–2 s reaction** (estimate; `reports/plan/20261203-0909.md`; the 1–2 s was an assumption; **shadow mode, 2026-12-03 11:57 IST, 44 live spec launches:** our trigger fires at slot +1, seen ~0.5 s after the create (update ~0.2 s after its slot, public RPC), and the live curve still held ≥ +2 pts 2 s later on 39 of 39 that fired; joined with the facts, live and fact triggers agreed on 44 of 44 and the unlinked buying held ≥ +2 pts 1 s after the trigger on 39 of 39; the send-to-land time is still assumed). **Risk (14:17 IST, estimate from facts, `reports/plan/20261203-1417.md`):** replayed exactly on 362 coins (the replay reproduces 1,430 real dev sells), landing 3 slots after the trigger: 95.3% wins, mean +29.6% per SOL, **worst −4.9%** (nobody buys: fees + ~1.2% overhead on the SOL traded); one-off wallets 89.8%. **15:26 IST refresh (412 coins, incl. both shadow sessions' coins):** 94.4% at k = 3, one-off wallets 86.4% (51 of 59), so ours ≈ 86–92%; today's coins drew buying on 90.0% (45 of 50) vs 96–100% on earlier days (3 of the 5 misses one wallet). A launch can't lose much; the risk is the buying going away (then ~−4.3% per launch), so keep watching the per-day rows and shadow sessions. **Slots (09:54 IST, facts):** the buying is still ≥ +2 pts 3 slots (~1.2 s) after the trigger on 98.6%; 11% of real devs land their sell that fast; send the sell only after seeing the trigger (sells landing in the trigger's slot before the buys won 1 of 11). The 96% is carried by
repeat wallets: 324 launches came from 117 wallets, most of them automated traders with 3,000+ transactions in the days before; the simulation of the
exact rule gives 91–95% (one fast-lane run, 162 coins). Not yet 100%: the misses are launches the buyers ignore (the 12–14 IST dip turned out to be fewer Axiom launches
at that hour, not the hour). **Update 2026-12-03 22:12 IST (estimate, risk replay):** later-half wallets never seen before win 81.6% (87), one-off wallets 87.5% (56), today 90.1% (71): **≈ 82–88% for ours**, drifting down; the loss stays capped at ~5%. **2026-12-04 09:10 IST:** with the 0834 run's facts, later-half new wallets 83.7% (86) → **≈ 84–88%**; the 12-03 dip isn't time of day (same hours on earlier days 98.4%). Not a promise for your launches: bots could adapt, and only a live test shows your own numbers (`docs/owner-needs.md`).

**Watch (2026-12-05 09:25 IST):** the 5 Dec night (03:20–08:20 IST) was the weakest day on record in both views: simulated `mkt-all-at +2pt`
70.3% (229 like-for-like 2–5 SOL coins; Axiom round 69.6% of 46) against 92–97% on each of 12-02…12-04, and the facts' buying 71.9% (32). Not the
hours (same hours earlier 95.4%). One night: the expected numbers above stand until a second day repeats it (`npm run backtest` → "By IST day").

**Why (evidence)**
1. **Size: 2–5 SOL.** Real plain SOL devs who bought 2–5 SOL won 81.3% of closed launches (78.6% without co-buyers in the create tx), 47.8% at 0.5–2 SOL (`reports/deployers/20261202-1930.md`). *(facts)*
2. **The exact round amount triggers the bots.** Dev buy > 2 SOL in a round amount was the only launch rule that held out of sample (86.8% of later
   launches, 83% for new deployers). With no linked buyer, exactly 3.00 SOL drew a median 14 pts of unlinked buying in 15 s; 2.90–2.99 SOL 3.5 pts.
   Independent buying of ≥ 2 pts within 10 s: **3.00 SOL 94.8%** (172), 4.00 94.7%, 5.00 90.8%, other 2–5 SOL amounts 61%. *(facts)*
3. **Sell into the buying.** Real devs whose first sell came after others had net-bought ≥ 2 pts, within 5 s: **97.4%** wins (609; 97.3% with no linked
   buyer at all; selling everything in one sell 97.9%). ≥ 10 pts: 99.8% (569). Below 2 pts: 6–15%. *(facts)* Devs who dumped in one sell at 0–2 s won
   only 58% because most sold before anyone bought.
4. **Speed.** On the same 162 coins, reacting ~2 s after the trigger instead of ~15 s lifts the plan from 87% to **95%** (one poll ≈ 2 s late: 93%).
   Fixed-time selling (3/6/10 s) 86–88%, a time cap 90–93%, selling in parts 91%. *(simulation)*
5. **The bots.** ~90% of 2–5 SOL coins get bot buys; bots hold a median 11–12 s and roughly break even on round amounts (−0.1%), so they have no reason
   to stop. Devs who first sold between the first and the median bot's sell won 89.0% (326), after the median 61.0%. *(facts)*
6. **The tool: Axiom.** Out of sample, "2.5–5 SOL + launched on Axiom" won 90.8% of later launches (262), 87.1% for new deployers; socials (a tweet
   link) don't explain it. *(facts)* Model: 3.00 SOL via Axiom 92.6%, via the pump.fun site 85.7%. *(estimate)*
7. **Don't copy bundles or series.** The 3.46/3.49 SOL "97–100%" series are an operator's own wallets; bundles hide the bundle wallets' losses. *(facts)*
8. **Costs matter at the margin.** Real 2–5 SOL devs pay a median 0.020 SOL outside the trades (75th pct 0.081). At 0.05–0.08 SOL the +2 pt plan drops to
   87–89% and +3 pts is better (91%). *(simulation with measured costs)*

**Model estimate** (`npm run launch-model`, out-of-sample AUC 0.855; its top predictions ran ~10 points high on later launches): a typical launch with
exactly 3.00 or 5.00 SOL scores ~92% for "win" with real devs' own selling. *(estimate)*

## Profitable deployers: what they look like (facts)
From `reports/deployers/<latest>.md` → "What successful deployers do" (deployers with ≥ 3 closed launches):

| | successful (net > 0) | not successful | top 10% by net SOL |
|---|---|---|---|
| deployers / launches | 340 / 3,913 | 571 / 8,252 | 91 / 1,426 |
| win rate | 68.0% | 31.5% | 80.5% |
| median dev buy | 1.00 SOL | 0.14 SOL | 3.24 SOL |
| dev buy 2–5 SOL | 35% | 3% | 68% |
| median first sell | 8 s | 24 s | 3 s |
| sold all in one sell | 55% | 80% | 33% |
| bundle in the create tx | 0.9% | 0% | 2.2% |
| median result per SOL spent | +0.20 | −0.15 | +0.26 |

**Named examples** (addresses shortened; full lists in the report): `AufH…JC6u` 65 wins / 1 loss at 3.0 SOL, first sell 2 s; `time…Lsyn` 31 / 0 at 5.0 SOL, 4 s;
`FFdB…hfkF` 27 / 1 at 5.06 SOL, 2 s, +103 SOL; `5FqU…y17z` 44 / 6 at ~7 SOL, +183 SOL. Counter-example: `8s92…SJ98` is net +48 SOL from 1 win and 11 losses
(first sell 54 s): one big coin, not a method. They launch many coins at a fixed size and sell within seconds.

**A different game: instant migration.** `FcSC…4G58` bought the *entire* curve in the create tx (793.1M tokens for ~85 SOL), so the coin migrated to the
PumpSwap AMM at once, then sold there in dozens of pieces: +615, +1,380 and +1,434 SOL on its 3 coins. *(facts; 3 launches: a lead, not a finding; needs
~85 SOL per launch, and it happens after migration, outside our sell-before-migration scenario.)*

## Strategies: which sell plans work (simulation)
| scenario | best plan by win rate | win rate | out of sample | report |
|---|---|---|---|---|
| copy a 2–5 SOL dev buy | mkt-all-at +2pt (sell all once others hold ≥ 2 pts) | 87.2% (86–89%); 71.8% if filled ~15 s later | 87.8%, #1 | `reports/backtest/20261202-0501-real.md` |
| same, absolute levels | ladder 15%/20%/25% | 77.8% (76–80%) | 76.2% | `reports/backtest/20261202-0414-real.md` |
| copy a > 5 SOL dev buy | mkt-all-at +2pt | 73.4% (71–76%) | 81.0%, #1 | `reports/backtest/20261202-0501-real-2.md` |
| 1 SOL dev buy on every coin | mkt-all-at +2pt | 39.5% (39–40%) | 39.2%, #1 | `reports/backtest/20261202-0500.md` |
| any plan, perfect hindsight, 1 SOL | best single sell | 46.3% (4 runs) | not achievable | – |

Sell timing alone can't reach the goal (≤ 46% even with hindsight); the launch side (buy size, timing, the fast buyers) decides it. Full catalogue: `docs/strategies.md`.

## Not yet known (and how we'll find out)
- **Answered 2026-12-02 (early-buyers, 1,183 coins):** most fast buying is **not** the deployer's: 6% of early SOL is linked per coin, 11% is one
  operators' serial wallets (exact 3.46/3.49 SOL series), ~54% has no link. Without any linked buyer, 2–5 SOL devs won 75.7%; round amounts 85.6%.
- **Why round amounts draw more fast buying** (a bot filter? the Pump UI's presets?): the bot registry (`npm run bots`) will show which bots enter
  round launches and what they buy.
- **The bots themselves**: `npm run bots` keeps a registry of wallets that buy early across unrelated deployers: what triggers them (dev-buy size),
  how fast they enter, how they exit and what they make (`reports/bots/<latest>.md`). A launch rule that reliably attracts profitable-for-us bots is the
  most promising path above ~80%.
- **Selling as fast as real devs**: our 15 s samples can't simulate a 3 s sell; the fast lane (poll new coins every 2 s) is next on the roadmap.
- **How much of the bag-relative 87% survives real execution**: it lies between 72% (sell filled one 15 s poll late) and 87% (filled at the price seen).
  The fast lane (2 s polls) or the websocket trades would measure it; until then quote the range, not the top.
- Plans and order: `docs/roadmap.md`.
