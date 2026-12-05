# Win factors: every element that moves a win

The register of everything known to matter (or tested and found not to matter) for one launch of ours, each with its evidence, status and where
it is re-measured. A **win** = more SOL back than the dev buy cost. Kept current as data comes in; the history of each number is in `FINDINGS.md`,
the plan built on them in `docs/playbook.md`.

**Status words:** **rule** = part of the spec, held out of sample · **holds** = consistent in every slice, not yet in the spec or a condition we
can't choose · **lean** = same direction, not strong enough · **no effect** = tested, no clear difference · **flips** = the slices disagree ·
**watch** = an outside condition that changes over time · **assumed** = not measured yet.
Evidence is **fact** (on-chain, other deployers' coins), **simulation** (backtest) or **estimate** (built from facts, e.g. the risk replay).

**Auto-updated:** `npm run plan` → "Factor register" re-scores every pre-launch factor below marked *(register)* on each run: the earlier half,
the later half, the forward test (coins after the spec was fixed) and without the latest day, with the status computed the same way every time.

## How a launch wins (the chain)
1. **The buying comes:** wallets not linked to us net-buy ≥ +3 curve points within 5 s. **This is where wins are lost**: devs who sold into it
   won 99.4% (359 of 361, fact; the 2 losses sold 7 and 16 slots after the trigger, none of 36 within 3 slots lost); the buying came on 94.0% of spec coins (581), forward test 88.7% (221).
2. **We see it:** live detection (shadow mode).
3. **Our sell lands** while the buying is still there.
4. **Costs** (fees, overhead, router) stay below what the buying gives. When the buying doesn't come, the loss is capped at about −3 to −5%.

So the factors that matter most are the ones that move step 1, and anything that delays steps 2–3.

**Following every rule** (spec + ticker ≤ 8 + a fresh wallet per series, retired at its first miss; `npm run plan`, 2026-12-05 17:25 IST):
the buying came 97.1% (482), risk replay 95.2% (estimate); a wallet's first coin (our launch) 93.7% / 90.1%, later coins of a series 98.5% / 97.4%;
forward test first coins 75.8% (33, estimate). The first launch is the weak point.
On first coins alone (the register's second table, 162 wallets' first spec coins, 2026-12-05 19:20 IST) only **ticker ≤ 8** keeps its sign in every
slice (93.7% vs 75.0%, chance 0.005); a heavy wallet (≥ 3,000 txs) leans the same way (93.7% vs 83.3%) but flips among one-off launchers; every
other factor (market heat, funding, hour, size, name, metadata) flips or shows nothing. The rest of the first-coin misses are not predictable from
what we know before launching: base risk, each capped at about −4.8% (estimate).

## 1. Launch choices (known before launching)
| factor | status | evidence (latest) | source |
|---|---|---|---|
| Launch tool: **Axiom** (j7m.io) | **rule** | Axiom round launches won 91.7% (300) vs the pump.fun site's 56% (25); out of sample "2.5–5 SOL + Axiom" 90.8% (262), new deployers 87.1% (fact) | `reports/launch-rules/20261202-1957.md` |
| … why Axiom (2026-12-06 00:06 IST) | open | round 2–5 SOL, no linked buyer: Axiom 94.1% (609) vs pump.fun site 69.7% (33); the known bots buy both (84% vs 78% of coins within 2 s, 4.5 vs 3.5 per coin): not a host filter. A script launch with Pinata metadata is an untested "other host" (1–3 coins) (facts) | plan `--tool any` register, FINDINGS |
| Dev buy **round (x.00), > 2 and ≤ 5 SOL** | **rule** | the only launch rule that held out of sample: 86.8% of later launches (fact); independent buying ≥ 2 pts within 10 s: 3.00 SOL 94.8%, other 2–5 SOL amounts 61% (fact) | `reports/launch-rules/20261202-0708.md`, `reports/early/20261202-0918.md` |
| Which round amount: 3, 4 or 5 SOL | no effect *(register)* | 4–5 SOL vs 3: 94.6% vs 93.4%, the halves near 0 (fact) | `reports/plan/` Factor register |
| **Ticker ≤ 8 characters** | **holds** *(register)*, new 2026-12-05 | 95.9% (517) vs 78.1% (64; incl. shadow sessions' coins, 15:40 IST); each wallet once 95.3% (138) vs 82.4% (37); by length 1–4 95.5%, 5–6 97.6%, 7–8 97.3%, 9–10 82.1% (39), 11+ 68.8% (16); without 5 Dec 97.1% vs 85.7%; first coins 95.2% vs 76.5% (17) (fact) | `reports/plan/20261205-1524.md` |
| Ticker derived from the name (equal, a prefix, the initials) | flips *(register)* | 94.6% vs 94.3%; earlier half +3.1, later half −3.4 (fact) | Factor register |
| A new ticker vs copying one used in the hour before | flips *(register)* | 95.8% (67) vs 93.5% (264): copying a trending ticker costs nothing; 80% of spec coins with the hour covered reuse one (fact) | Factor register |
| Name content: a theme keyword (animal, AI, politics, celebrity, money, food) | no effect *(register)*, new 2026-12-05 | 96.0% (124) vs 94.1%; the earlier half +0.3, without 5 Dec −0.2 (fact) | Factor register |
| Name content: a known memecoin ticker, a test-looking name, a non-Latin or emoji name | too few *(register)* | 10, 6 and 4 of 581 spec coins: spec launchers almost never do these; nothing to learn yet (fact) | Factor register |
| Topical name: a word (≥ 4 letters) of the name used by ≥ 3 coins of other deployers in the hour before | no effect on all coins; **lean on first coins** *(register)*, new 2026-12-05 19:20 IST | all: 95.0% (330) vs 92.6% (chance 0.36); first spec coins 95.8% (48) vs 88.4% (43), same sign in every slice, chance 0.18 (fact). Trend words seen: quantum, Warren Buffett, Fortnite, Pepe, Santa, … | Factor register |
| Ticker all capitals | flips *(register)* | earlier half −0.3, later half +11.1 (fact) | Factor register |
| No bundle (no other buyer in the create tx), no linked buyers | **rule** | bundles and operator series ("97–100%" at 3.46/3.49 SOL) hide the operator's own wallets' losses (fact) | `reports/early/20261202-0842.md` |
| Launch hour (IST) | lean *(register)*: prefer 12–24 IST (free) | 12–24 IST 97.3% vs 00–12 91.3%, without 5 Dec 97.3% vs 95.0%; following every rule 12–24 IST 226 of 228 (99.1%), 10 of the 14 remaining misses at 01–06 IST; night hours covered on 3 days only (fact) | Factor register, plan "following every rule" |
| Market heat (creates of any type in the 10 min before) | flips *(register)* | below vs above the median: 94.1% vs 94.5% (fact) | Factor register |
| Another spec-like launch in the 60 s before | no effect *(register)* | 93.8% vs 94.4% (fact) | Factor register |
| **Market gate:** the buying came on ≥ 70–80% of the hour's earlier spec launches | **lean** *(register + backtest)*, 2026-12-05 22:40 IST (was untested) | facts: gate closed 80.0% (35) vs open 94.8%, 35 of 36 closed on 5 Dec. Simulation on every collected coin (12 runs, 2–5 SOL, cut 0.7): 5 Dec open 78.9% (142) vs closed 54.9% (82), spec coins 90.5% (21) vs 45.5% (22): it splits the dip day by the hour; other days it closed on 30 of 2,109 coins (90.0%, no cost). One dip event: a rule after a second dip day splits the same way | Factor register; backtest "Market gate" (`reports/backtest/20261205-2223-real.md`) |
| How the deployer wallet got its SOL (funded < 1 h before, or among its last 3 txs) | no effect *(register)*, corrected 2026-12-05 | 94.5% vs 93.8%; the earlier 99.2% lean was a selection artefact (fact) | FINDINGS "Correction: the deployer's funding" |
| Metadata: a description (any length) vs empty | lean *(register)*, 2026-12-05 | 95.0% (323) vs 90.6% (96); earlier half +7.8, later +0.6, forward +0.3: fading (fact). Free to add one | Factor register (`npm run metadata` cache) |
| Metadata: links a tweet (Axiom's launch-from-tweet flow) | too few *(register)* | 386 of 402 spec coins with metadata link a tweet: nothing to compare against; the norm, so do it too (fact) | Factor register |
| Extra launch costs (rent, priority fee, tips) ≤ ~0.02 SOL | holds (simulation) | at 0.05–0.08 SOL the +2 pt plan drops to 87–89%; +3 pts is then better (91%) | `reports/backtest/` |

## 2. The deployer wallet
| factor | status | evidence (latest) | source |
|---|---|---|---|
| Wallet history: ≥ 3,000 earlier transactions (the count's cap) vs fewer | **no effect for a launch like ours** *(register)*, 2026-12-05 17:15 IST | all coins: 96.4% (532, 130 wallets) vs 67.3% (49, 36 wallets), every slice (the cut chosen after seeing the 1,000–2,999 bucket at 54.5%); each wallet's first coin 93.8% vs 83.3%; but **one-off launchers 87.8% (41) vs 88.9% (27): no gap** (flips in the register). The gap is light wallets launching on after misses (two wallets, 8 misses in 9 coins), which the retire rule stops. Ticker ≤ 8 helps within heavy wallets too (96.2% vs 82.8%): independent (fact) | Factor register |
| The deployer's first coin in our data (like ours) | no effect *(register)* | 92.2% (51) vs 94.2% (fact) | Factor register |
| **Retire a wallet after its first miss** | **rule** | next coin drew the buying 99.0% after a coin that did (294), 40% after one that didn't (10) (fact) | `reports/plan/20261204-1424.md` |
| Dumping fast doesn't burn the wallet | holds | after a coin whose dev sold within ~2 s, the next drew buying 57 of 57 (fact) | `reports/plan/20261204-1424.md` |
| One wallet, many launches | holds | 2nd coin after a win 95.8%, 3rd–5th 99.0% (risk replay, estimate) | `reports/plan/20261204-1508.md` |

## 3. Trigger and timing
| factor | status | evidence (latest) | source |
|---|---|---|---|
| Trigger **+3 pts of unlinked net buying within 5 s** | **rule** | chosen on the earlier half, held on the later; leave-one-IST-day-out never beaten (fact) | plan "Which trigger" |
| **Sell at 5 s if the trigger hasn't come** | **rule** | where it hadn't come by 5 s, it came by 10 s on 0 of 10; their devs held and lost a mean 13% (fact) | `reports/plan/20261202-2212.md` |
| Sell everything at once, not in parts | **rule** | parts 91% vs at once 95% (simulation); one sell 97.9% (fact) | FINDINGS |
| **Reaction time** (trigger seen → sell lands) | **rule: ≤ ~1 s** | buying still ≥ +2 pts 0 s after the trigger on 99.0%, 1 s 97.3%, 2 s 96.0%, 5 s 94.9% (fact) | plan "Reaction time" |
| Landing slot | **rule: 1–3 slots after the trigger slot, never in it** | ≥ +2 pts 3 slots (~1.2 s) after on 98.6%; sells landing in the trigger's slot before the buys won 1 of 11 (fact) | plan "Reaction in slots" |
| The buying fading after the trigger on a weak day | no effect, new 2026-12-05 | still ≥ +2 pts 3 slots after the trigger: 5 Dec 97.7% (44), other days 96.5–100%; a weak day lacks the buying, it doesn't lose it faster (fact) | plan "Reaction in slots" → by IST day |
| Live detection lag | measured | shadow mode: trigger fires at slot +1, seen ~0.5 s after the create; 7 sessions, 190 spec launches: live fired 84.7%, no false fire (fact about our own detection) | `reports/shadow/` |
| Send-to-land time of our sell | **assumed** | this repo never sends; the estimate assumes it lands within ~1 s. Only a live launch (token-launch) measures it | `docs/owner-needs.md` |

## 4. Costs
| factor | status | evidence (latest) | source |
|---|---|---|---|
| Overhead beyond the Pump trades | measured | ≈ 1.2% of buy + sells; create tx ~0.9% (fact, real spec devs) | plan "Risk", `src/risk.ts` |
| **Sell straight to Pump, not through a router** | holds | router sells cost ~1.4% extra; a direct Pump sell skips it (fact) | plan "Risk" (`txOverhead`) |
| Priority fee / tip | scenario | `--tip` row in the risk section (estimate) | plan "Risk" |
| **Claim our creator fees** | holds (ours by protocol) | our own buy and sell + the others' trades before our sell: mean 0.046 SOL per launch; counted, the mean when losing −4.2% → −3.6% (estimate) | plan "Risk" |
| The loss case (no buying) | measured | through a router, fees unclaimed: −4.4% mean, worst −5.8%; **as we'd run it (straight to Pump + creator fees claimed): −2.6% mean, worst −4.1%** (36 misses, estimate, 2026-12-05 21:38 IST) | plan "Risk" |
| **The launch as we'd run it** (every rule, first coin, straight to Pump, creator fees claimed) | estimate | 91.7% wins (144), mean +28.1% per SOL, worst −3.1%; forward test 80.0% (35), mean +18.0%. Assumed: a direct sell with a 0.01 SOL tip lands as fast as a router's (unmeasured) | plan "Risk" |
| Market gate as a Bayesian model (beta-binomial, exponential forgetting τ 1 h / 3 h) | no gain over the simple gate *(register)*, 2026-12-06 00:02 IST | τ 3 h: closed 82.1% (28) vs open 94.6%; simple gate 81.1% (36) vs 95.0%; both one dip day. When closed, launching anyway still wins 83.8% with mean +18.0% (estimate): wait for the win rate, not for money | plan register + risk |
| Sell timing: hold after the trigger (optimal stopping on slots) | **sell at the trigger** for wins; holding is a mean-vs-wins trade-off *(plan risk)*, 2026-12-05 23:59 IST | later half: none 90.1% / +29.3%, 8 slots 89.8% / +34.3%, 20 slots 87.3% / +44.4%; no peak-drop rule beat selling at once on the earlier half (estimate) | plan "Dynamic exit" |

## 5. Outside conditions (not ours to choose: watch, and wait out)
| factor | status | evidence (latest) | source |
|---|---|---|---|
| **Day-to-day drift** | **watch** | 5 Dec: the buying came on 74.6% (59) vs 96.2% before (chance 0.000), on repeat wallets too (85.7%, chance 0.010): market-wide, not the hours (fact) | plan "Drift check" |
| Bots' recent profit on the spec (the day before) | watch: no signal yet, checked 2026-12-05 | bots' spec return on day d → the buying on d+1: 11-30 −0.6% → 100%, 12-01 −4.9% → 96.4%, 12-02 +0.7% → 93.5%, 12-03 +3.7% → 94.3%, **12-04 −10.2% → 76.5%** (5 Dec, 68 coins with the evening session); 12-05 −0.2% (27 coins, 20:06 IST) → 6 Dec: a normal day if the signal is real (a test written down before the day). Of the two days below −2%, one came before the dip, one before a normal day: 5 pairs, no signal (fact) | `reports/bots/20261205-2006.md`, plan per-day rows |
| Bots adapting to the plan | watch | no sign yet (dumping fast doesn't burn the wallet); the edge can vanish if bots change (risk: every launch becomes a −4.4% no-buyer launch) | plan "Risk" |

## Next to test
- **Ticker ≤ 8** into the spec (shadow mode should filter on it too) once the forward test keeps it; the register re-checks it each run.
- **Wallet history:** settled for one-off launchers (no gap, 2026-12-05); the register re-checks it. Only 6 spec coins came from wallets with < 20 txs (4 drew buying).
- **Market gate:** a lean since 2026-12-05 22:40 IST (splits 5 Dec within the day, simulation on every coin); needs a second dip day. Live, shadow mode can compute it for every spec launch (next build: a gate column in `npm run shadow`).
- **Bots' P&L as a leading signal:** 5 day pairs so far, no signal (2026-12-05); re-check as days come in. The same-day market gate is the better candidate.
- Name content: tested 2026-12-05 (theme, known memecoin ticker, test-looking name, script, ticker from the name, copied ticker): no effect or too few. Topical words of the hour (19:20 IST): a lean on first coins only (+7 pts, 91 coins): watch as first coins come in.
