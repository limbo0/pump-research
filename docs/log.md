# Research log

What each run of the scheduled research agent did, newest first. Short and factual; facts (ledger, early, bots) and simulation (backtest) labelled.

## 2026-12-06 00:06 IST (local session)
- Factor register: launch tool row (shown with `--tool any`): Axiom 94.1% (609) vs pump.fun site 69.7% (33); known bots buy both (84% vs 78% within 2 s).
  A token-launch script launch with Pinata metadata is untested ("other host", 1–3 coins): decision for 6 Dec.

## 2026-12-06 00:02 IST (local session)
- Factor register: Bayesian market gate (beta-binomial, exponential forgetting): no gain over the simple gate (both close only in the 5 Dec dip).
  Risk: gate closed, launching anyway 83.8% / +18.0% vs open 93.9% / +32.1% (estimate). `reports/plan/20261206-0002.md`.

## 2026-12-05 23:59 IST (local session)
- `npm run plan` risk: "Dynamic exit" (optimal stopping on slots, chosen on the earlier half): selling at the trigger keeps the most wins; holding
  ~8 s: later half 87.3% / +44.4% vs 90.1% / +29.3% (a mean-vs-wins trade-off; same direction where the real dev still held). `reports/plan/20261205-2359.md`.
- `npm run json` (formatted view of data files through jq); `data/` test runs and old logs deleted; collect run started by hand 23:14 IST (schedule late).

## 2026-12-05 22:45 IST (scheduled agent)
- **Data:** nothing new since the 21:38 IST session (12 runs, 12 ledgers, 12 early files + 8 shadow; shadow session 9 still local). Refresh reports
  duplicated the earlier ones: dropped. `gh`: no failures to retry (the 13:40 UTC early-buyers failure was the missing file, re-run ok). The daily
  12:00 UTC (17:30 IST) ledger cron had not started by 22:01 IST (4 Dec's started 8.5 h late); not dispatched: tonight's Sat 23:00 IST collect starts
  a ledger when it ends. No early-buyers or bots dispatch (every run has early data; bot pairs 27,230 of 27,234).
- **Built:** backtest section "Market gate" (simulation): before each create, the share of the hour's earlier coins of the population whose others'
  buying reached +3 pts within 20 s; cut chosen on the earlier half, scored on the later half, without the latest day, per day. `test/expected/backtest*.md`
  updated (new section only).
- **Simulation:** 12 runs 2–5 SOL (cut 0.7): 5 Dec open 78.9% (142) vs closed 54.9% (82); other days closed on 30 of 2,109 (90.0% vs 89.7%: no cost).
  Fast runs, spec coins (Axiom round): 5 Dec 90.5% (21) vs 45.5% (22). One dip event: market gate "untested" → "lean" (win-factors, playbook step 5).
  Reports `reports/backtest/20261205-2223-real.md`, `-2225-real.md`, `-2225-real-axiom-round.md`.
- **Next:** a gate column in `npm run shadow` (live, per spec launch); the Sat 23:00 IST collect's day rows (does 6 Dec dip, and does the gate split it).

## 2026-12-05 22:41 IST (local session)
- Shadow session 9 (20:10–22:10 IST): 19 spec launches, buying came on 19 of 19 (facts), live trigger 18. 5 Dec evening 27 of 28 vs night 44 of 59.
- Code-review fixes: ledger create tx without a dev buy no longer a "sweep" (20 of 39,678 launches win → loss; spec unchanged); collector budget
  reserve 0 + `budgetOutAt` flag; engine pending sells in `soldSol`; usage snapshot push / fetch merge; backtest first-coin split; exact LCG.
  `reports/deployers/20261205-2240.md`, `reports/plan/20261205-2241.md`, `reports/shadow/20261205-2240.md`.

## 2026-12-05 21:38 IST (local session)
- `npm run plan` risk: the launch as we'd run it (straight to Pump + creator fees claimed): 93.2% wins, mean +30.9%; a miss −2.6% (worst −4.1%) vs −4.4%
  (−5.8%) through a router; our launch (every rule, first coin) 91.7% (144), mean +28.1%, forward test 80.0% (35), mean +18.0% (estimate).
- Shadow session 9 running 20:10–22:10 IST (public RPC).

## 2026-12-05 20:04 IST (local session)
- Shadow session 8 (17:08–19:08 IST, public RPC): 9 spec launches (4.5 an hour, the fewest of 8 sessions), live trigger 8 of 9; joined with its facts
  (`early-buyers` run 47528871035): live and fact triggers agree 9 of 9. 5 Dec evening 8 of 9 vs the night's 44 of 59. `reports/shadow/20261205-2004.md`.
- Factor register also scored on wallets' first spec coins (our launch, 162): only ticker ≤ 8 keeps its sign (93.7% vs 75.0%); new factor "topical name"
  (a word ≥ 3 other deployers' coins used in the hour before): no effect overall, lean on first coins (95.8% vs 88.4%). `reports/plan/20261205-2004.md`.
- Fixes: `push-data` from Claude's shell needs `--remote gh` (SSH hangs; the first early-buyers run failed on the missing file); `early-buyers` refuses
  run files with `--deployer-history` (that run fetched nothing and still succeeded).

## 2026-12-05 17:25 IST (local session)
- `npm run plan` adds "following every rule" rows (spec + ticker ≤ 8 + series rule), facts and risk replay: buying 97.1% (482), replay 95.2%;
  first coins 93.7% / 90.1%, series coins 98.5% / 97.4%, forward-test first coins 75.8% (33). Launch 12–24 IST 226 of 228 (lean). `reports/plan/20261205-1724.md`.

## 2026-12-05 17:15 IST (local session)
- Factor register: name content (theme keyword no effect; memecoin ticker, test-looking, non-Latin too few among spec coins); bots' spec return the day
  before vs the next day's buying: 5 pairs, no signal (12-01 −4.9% → 96.4%; 12-04 −10.2% → 74.6%).
- **Wallet history:** < 3,000 earlier txs 67.3% (49) vs 96.4% (532), but one-off launchers 88.9% (27) vs 87.8% (41): no gap for a launch like ours;
  the gap is light wallets launching on after misses (retire rule). Register rows added (the 3,000 cut, and the one-off check).
- Metadata fetched for runs `20261204-0712` and `-2150` (346 of 349, HTTPS); register rows: a description 95.0% vs empty 90.6% (lean, fading: earlier half +7.8, later +0.6);
  a tweet link: 386 of 402 have one (too few without). `npm run plan --meta` (default the local cache; `--meta none` in `npm run check`).
- Shadow session 8 running 17:08–19:08 IST (public RPC): today's evening buying, more market-gate data.

## 2026-12-05 17:06 IST (local session)
- Ledger 47505111057 (run `20261204-2150`, 7,115 coins) done 17:00 IST; the second Helius account (`beta.helius-rpc.com`) took 51,178 requests,
  33,856 credits of its 65,358 job budget; Helius main 0 (no budget until 29 Dec). 12 ledgers, 52,107 launches (`reports/deployers/20261205-1703.md`).
- **Spec sellers 359 of 361** (5 Dec 17 of 18; forward test 83 of 84, facts). Both losses sold late (7 and 16 slots after the trigger); within 3 slots 36 of 36 won.
- `npm run plan` adds "by IST day" to the reaction-in-slots section: 5 Dec's buying, once it came, held as on other days (97.7% still ≥ +2 pts 3 slots
  after the trigger): a weak day lacks the buying, it doesn't lose it faster (`reports/plan/20261205-1706.md`).

## 2026-12-05 15:25 IST (local session)
- **Win-factor register** (owner: "keep every small element which will impact our wins"): `docs/win-factors.md` lists every element (launch choices,
  wallet, trigger and timing, costs, outside conditions) with status, evidence and source; `npm run plan` adds a "Factor register" section that re-scores
  each pre-launch factor every run (earlier half, later half, forward test, without the latest day). `reports/plan/20261205-1524.md`.
- **New: ticker ≤ 8 characters holds** (facts): 95.9% (517) vs 78.1% (64; incl. shadow sessions' coins, 15:40 IST); each wallet once 95.3% vs 82.4% (37 wallets); 9–10 chars 82.1%, 11+ 68.8%;
  without 5 Dec 97.1% vs 85.7%. **Deployer wallet < 1,000 earlier txs: 77.8% (27)** vs 94.8% (a condition; a fresh wallet like ours may draw less; small).
  Launch hour drops to a lean (it was 5 Dec). Market gate (the hour's earlier spec launches ≥ 80%): closed 80.0% vs open 94.8%, but only on 5 Dec: untested.
- Ledger run 47469918219 hit its 270-min cap re-checking old coins (Alchemy 9,895 of 14,357 rate-limited; started before the second Helius account),
  so `20261204-2150` got no ledger: started ledger 47505111057 on that run file alone.
- Laptop rebooted 14:39 IST; the drive auto-mounted (now `sdb`), no read errors since; the SMART check is waiting on the owner.

## 2026-12-05 11:13 IST (local session)
- Early-buyers 47470183485 (run `20261204-2150` + shadow 7) done. **5 Dec, 59 spec launches: buying 74.6%; seen wallets 85.7% (chance 0.010, low)**,
  new wallets' first coins 11 of 16: a market-wide dip, not only new launchers. Risk 69.5%, mean +15.5%, worst −5.8% (estimate). Forward 221:
  after a win 159/164. owner-needs "When": keep waiting. Reports: `plan/20261205-1113.md`, `shadow/20261205-1112.md`, `bots/20261205-1113.md`.
- Moved the repo to the 1.8 TB drive (`/mnt/hdd/pump-research`, old path a symlink; verified by checksum, git fsck, `npm run check`).

## 2026-12-05 10:14 IST (local session)
- **Second Helius account live:** `SOLANA_RPC_URL_4` = `beta.helius-rpc.com` (Gatekeeper), `HELIUS_PROJECT_ID_2`; new manual workflow `rpc-check`
  (endpoint test + plan usage, hosts only): 4 endpoints http/history ok, websockets ok except Alchemy's; the new account 999,966 credits left.
  The owner first set the URL as a variable: deleted, key regenerated, no trace in the repo, git history or Actions logs.
- Owner mounted a 1.8 TB drive at `/mnt/hdd` (ext4, fstab by label, `nofail`): checked; `/` is full (199 MB free).

## 2026-12-05 09:52 IST (local session)
- **Built:** a 4th RPC endpoint (`SOLANA_RPC_URL_4`) in the collect, ledger and early-buyers workflows, and several Helius accounts:
  `HELIUS_PROJECT_ID_2`, … (each key tries the project ids until its own answers). Budgets are now per endpoint, not per host, so two accounts on
  one host no longer share one. Test added (`test/rpc-pool.ts`). The owner has a second Helius account with unused credits: owner-needs lists the
  two secrets to add (its Gatekeeper URL `beta.helius-rpc.com`, its project id).
- My 08:42 refresh reports duplicated the agent's 09:08 ones: dropped.

## 2026-12-05 09:25 IST (scheduled agent)
- **Data:** new collect run `20261204-2150` (GitHub 47432388706, 5 Dec 03:20–08:20 IST, 7,115 coins, ok) → 12 full runs; shadow session 7
  (`shadow/20261205-0022`, 05:52–08:22 IST, 14 spec launches) on `data`. Still running at 09:25 IST: its ledger (47469918219) and early-buyers
  (47470183485); no workflow dispatched (both pending/running, today's Sat 23:00 IST collect not due). Bot pairs fetched 27,230 of 27,234.
- **Reports:** refresh `reports/backtest/20261205-0908.md`, `deployers/`, `launch-rules/`, `launch-model/`, `early/`, `bots/`, `plan/` `20261205-0908/0909`
  (ledgers and early data unchanged except 5 re-fetched shadow-6 coins); like for like `reports/backtest/20261205-0918-real.md` (12 runs, 2,405 coins)
  and fast-sampled runs `-0921-real.md` (1,162 coins); `reports/shadow/20261205-0909.md` (7 sessions: live vs facts agree 167 of 175, no false fire).
- **Simulation:** fast runs `mkt-all-at +2pt` 88.6% (was 92.5% of 790), out of sample 85.7% (was 91.9%). By IST day: 12-02 92.8%, 12-03 92.2%,
  12-04 96.5%, **12-05 70.3% (229)**; Axiom round 12-05 69.6% (46) vs 97–98%.
- **Facts:** 5 Dec buying 71.9% (23 of 32); drift check new wallets' first coins 5 of 9 (low), seen wallets 16 of 18 (ok). 4 Dec's first-coin row
  was ok, so not two days in a row; owner-needs "When" says keep waiting. Owner notified.
- **Built:** backtest section "By IST day of create (drift check, simulation)" (top plan + spec sell per day, wallet's first coin vs earlier coins);
  `test/expected/backtest*.md` updated (one new table, nothing else moved).
- **Next:** 22:00 IST run: the 2150 ledger + early facts → are 5 Dec's misses first coins or repeat dead launchers; Sat 23:00 IST collect → a second day?

## 2026-12-05 05:55 IST (local session)
- **Correction (facts):** the deployer's funding was only looked up when a big buyer's funding was checked, so 209 of 2,467 coins (mostly coins nobody
  bought) had none. Fixed (`early-buyers` always records it; `--deployer-funding` fills it in: 678 public-RPC requests; 17 early files pushed).
  With all checked, "funded < 1 h before" 95.6% (158) vs 94.9% (391); first coins funded among their last 3 txs 94.7% (57) vs 90.7% (97), forward
  9 of 13: no edge. The 4 Dec "99.2% vs 97.0%" lean is withdrawn (FINDINGS, owner-needs, playbook). New plan rows (`reports/plan/20261205-0551.md`).

## 2026-12-05 05:45 IST (local session)
- **Shadow 6** (01:43–04:13 IST, 29 spec launches, live fired 18) pushed; early facts (run 47440825592: 24 of 29 saved, 5 failed under Alchemy rate
  limits, re-run 47451878412). Live vs facts: 3 live misses with buying (a 3.2 s late first update, a dev selling at 0.4 s, linked sellers), 8 with
  none (one wallet's Cancercoin ×3, a TEST token, Artex, rope, AI, DINGER) (`reports/shadow/20261205-0533.md`).
- **Facts:** 5 Dec 00–08 IST buying 74.1% (20 of 27) vs 95.4% same hours earlier; seen wallets 14/15, new wallets 6/12 (first coins 5/8): the 3 Dec
  pattern again (`reports/plan/20261205-0534.md`). **Estimate:** forward test 189: risk k = 3 89.4%, after a win 142/144, first coins 24/33 (72.7%).
- Bots report refreshed (`reports/bots/20261205-0535.md`; no 5 Dec spec row: session coins aren't in a run file). **Helius 81.1% used**: no job
  gets Helius credits until 29 Dec (20% reserve); Alchemy + Chainstack carry on. owner-needs updated.
- **Next:** collect run in progress (since 03:19 IST) → early-buyers on it, refresh; is 5 Dec's dip new wallets only once the day is complete?

## 2026-12-05 01:42 IST (local session)
- **Shadow 5** (22:05–00:35 IST, 24 spec launches, live fired 21) pushed, early facts fetched; 5 sessions: live vs facts disagree 5 of 147, no false fire
  (`reports/shadow/20261205-0142.md`). 4 Dec: 50 of 53 drew buying; forward test 165: risk 92.7%, after a win 130/131 (`reports/plan/20261205-0142.md`).

## 2026-12-04 22:16 IST (scheduled agent)
- **Data:** no new collect, early or shadow file; new: the ledger of `20261204-0712` (already reported by the 22:00 IST local session; my duplicate plan/deployers reports dropped) (47332177835, success) → 11 ledgers, 44,992 launches. Bot pairs all
  fetched (26,314 of 26,317 entries); early-buyers already covered the 0712 run (47332600571). Workflows: all recent runs succeeded; none dispatched
  (a collect ran today, 07:12 UTC; GitHub's scheduled times don't match the cron lines: noted, not changed).
- **Facts:** spec sellers 342 of 343 (4 Dec 20 of 20, forward 66 of 66); buying 96.0% (502), forward 93.0% (142); plain SOL 2–5 SOL real devs 81.2%
  (1,875), no co-buyers 78.0%; round edge 4 Dec 85.2% vs 72.7%. **Bots on the spec 4 Dec −10.2%** (24 launches; first day below −2%).
- **Estimate:** forward risk k = 3 92.3% (142), first coins 14 of 19.
- **Built:** `npm run bots` spec table gains launch counts and "total without the worst coin": 4 Dec −10.0% without it, so not one crash
  (`reports/bots/20261204-2214.md`; `test/expected/bots.md` updated). Backtest unchanged (same runs): its duplicate report not kept.
- **Next:** the next collect run (Sat 23:00 IST cron) → is the bots' spec return below −2% a second day? (then owner-needs default → "wait").
  Early-buyers on it once its collect finishes.

## 2026-12-04 22:00 IST (local session)
- **Ledger of `20261204-0712`** done (GitHub run 47332177835): `reports/deployers/20261204-2200.md` (2–5 SOL real devs 81.2%, 78.0% without co-buyers: stable);
  plan `reports/plan/20261204-2200.md`: spec sellers 342 of 343, 4 Dec 20 of 20.

## 2026-12-04 18:33 IST (local session)
- **Collect run `20261204-0712`** finished (ok, 3,852 coins); refresh reports `reports/backtest/20261204-1759.md`, `deployers/20261204-1800.md` (ledger of today's run still running),
  `launch-rules/20261204-1800.md`, `launch-model/20261204-1801.md`; early-buyers on it (GitHub run 47332600571) → `reports/plan/20261204-1831.md`, `early/20261204-1831.md`, `bots/20261204-1831.md`.
- **4 Dec:** 30 of 33 drew buying, new wallets 3 of 5 ("low: watch") = one spam wallet (17 dead coins in an hour, 2 minutes old). Fresh wallets: no penalty
  among one-off launchers (Axiom 87.5% fresh = used, 24 each).

## 2026-12-04 17:19 IST (local session)
- **Shadow 4** pushed and its early facts fetched (GitHub run 47324163178): 20 spec launches, live fired 18; 4 sessions: live and facts agree 120 of 123 (`reports/shadow/20261204-1717.md`).
- **Built:** `npm run plan` reads shadow sessions (`--shadow data/shadow`): URI from the session, params from the nearest earlier run → 489 spec coins.
  4 Dec: 19 of 20 drew buying, drift ok. Forward test 129 coins: risk 93.0%, after a win 105/106, first coins 14/18 (`reports/plan/20261204-1719.md`).

## 2026-12-04 15:05 IST (local session)
- **Series caveat tested (estimate):** the 2nd coin won after small and large first wins alike (12/12, 23/24, 32/33); continuers' first wins were larger
  (+28.6% vs +18.8% median), so selection exists but doesn't drive the 2nd coin's result.

## 2026-12-04 15:08 IST (local session)
- **Fresh wallets (15:17 IST, facts):** spec launches are almost all from used wallets (430 of 435 ≥ 100 txs); fresh ones 5 of 5, < 24 h old 32 of 32;
  no fresh-wallet penalty on Axiom, mixed on other tools; first-coin misses were all old heavy wallets.
- **Forward series (15:15 IST, estimate):** after the spec was fixed, a wallet's coin after a win won 60 of 61 (98.4%): the series effect holds out of sample.
- **Series cap (15:12 IST, estimate):** share of launches won with a cap per wallet: 1 → 91.0%, 5 → 96.6%, 10 → 97.5%, 20 → 98.7% (thin past 10).
- **Built (15:11 IST):** a "creator fees claimed" row in the risk table: 94.9%, mean +30.9%, worst −4.2% (estimate).
- **Concentration (15:09 IST, facts):** 542 wallets buy up to the trigger, top 1 3.0%, top 10 16.2%; without the top 10 the trigger still fires 93.8%.
- **Built:** bankroll "series" scenario in `npm run plan` (up to 5 launches per wallet, a fresh wallet after a loss): 20 × 5 SOL median +30.2 SOL, 5th pct +22.2.

## 2026-12-04 15:04 IST (local session)
- **Built:** risk rows for a series from one wallet (`reports/plan/20261204-1504.md`, estimate): 2nd coin after the 1st won 95.8% (71), 3rd–5th after all won 99.0% (97),
  after a loss 46.2% (13) → a 5-launch series retired at its first loss ≈ 96.8% of launches won (in-sample; deployers' own choice to continue is a caveat).

## 2026-12-04 15:01 IST (local session)
- **Built:** forward-test rows in `npm run plan` (coins after the spec was fixed, 2026-12-02 22:12 IST): 75 coins, buying 92.0%, sellers 46 of 46, risk
  k = 3 90.7%, wallets' first coins 7 of 10 (`reports/plan/20261204-1501.md`). Plus 15:00 IST: metadata lean (ticker ≤ 8 characters).

## 2026-12-04 14:58 IST (local session)
- **Metadata (14:59 IST, facts):** tickers of 9+ characters 86.1% (36) vs 95.8–98.3%, both halves: a free lean (ticker ≤ 8). Link kind, website: no difference.
- **No market-heat rule (facts):** other wallets' recent misses don't predict the next launch (16 of 16 drew buying after one); busy vs quiet hours 96–100%.
- **Tested, no gain (estimate):** a trigger needing ≥ 2 (or 3) net-buying wallets: 94.5% (94.0%) vs 94.5% for the plain trigger, same in both halves.

## 2026-12-04 14:57 IST (local session)
- **Built:** `npm run bots` report gains the spec's own game: bots' return on spec coins, where the dev sold within 3 slots of the trigger vs later, and
  per IST day (`reports/bots/20261204-1457.md`; closed launches: spec +0.4%, our plan −4.7%, later sellers +0.8%; by day −0.5 / −4.9 / +0.8 / +3.6%).

## 2026-12-04 14:53 IST (local session)
- **Game (facts, bots.json):** bots' total return on spec coins +0.7% (5,429 positions), −4.7% where the dev sold within 3 slots of the trigger (our plan),
  by day −0.1 / −4.9 / +1.2 / +3.5%. Estimate: they'd break even on the spec at ~19% fast dumps (now ~6%): a few launches of ours are absorbed.

## 2026-12-04 14:52 IST (local session)
- **Facts:** the fastest real sells (≤ 3 slots after the trigger, 37, all through one router) paid the same tx fee (≈ 0.0001 SOL priority) and router
  fee + tips (~1.3–1.4%) as slow ones: speed = when the sell is sent, not fees (FINDINGS, owner-needs).

## 2026-12-04 14:48 IST (local session)
- **Built:** drift check at the top of `npm run plan` (`reports/plan/20261204-1448.md`): the latest IST day's buying vs the earlier days (binomial chance),
  all / wallets seen before / wallets new that day. 12-03: all 91.8% (chance 0.016, watch); seen wallets 98.0% (0.75, ok); new wallets 79.2% vs their
  earlier first coins 96.0% (0.002, watch; one wallet's 3 dead coins weigh in: per wallet 8 of 10). Hour bands: no launch-hour rule (93–100%, CIs overlap).

## 2026-12-04 14:41 IST (local session)
- **Built:** `src/risk.ts` `txOverhead` (per-tx overhead; test in `test/risk.ts`) and in `npm run plan` → Risk: where the overhead is paid and a "sell straight
  to Pump" scenario (`--tip`, default 0.01 SOL, assumed). Facts: create tx 0.9%, sells 1.4% (routers' fee; 3 sample sells fetched over the public RPC).
  Estimate (`reports/plan/20261204-1441.md`): mean +31.3% per SOL (was +29.7%), worst −3.7% (was −4.8%).
- **owner-needs:** the launch spec rewritten as one current recipe (14:36 IST).
- **14:43 IST, facts:** fast real sells went through one router (76 of the 79 landing ≤ 5 slots after the trigger; 2 direct sells in all): a direct sell's
  speed is unproven, so the recommendation is the router first, a direct sell tested on the no-buyer case (FINDINGS, owner-needs).

## 2026-12-04 14:31 IST (local session)
- **Built:** risk groups "the wallet's first spec coin" 91.8% (134), "funded < 1 h before" 97.6% (125), both 93.2% (44) (`reports/plan/20261204-1431.md`,
  estimate) → ours ≈ 84–93% by comparison group.

## 2026-12-04 14:29 IST (local session)
- **Built:** plan group rows by how the deployer wallet got its SOL (`reports/plan/20261204-1429.md`, facts): funded < 1 h before the create 99.2% (125) vs 97.0% (304);
  all 16 coins nobody bought came from wallets with no SOL in within the hour; per wallet a lean (first coins 97.7% vs 93.3%).

## 2026-12-04 14:24 IST (local session)
- **Drift (facts, scratch analysis then `plan`):** 12-03's dip (91.8%) is the wallets that launched, not the market: wallets seen on earlier days 98.0% (49)
  on 12-03 vs 95.9% before; wallets new that day 79.2% (24), 3 of the 5 misses one wallet. Each wallet's first spec coin: 94.8% (134), 12-03 8 of 10.
- **Metadata** (`npm run metadata`, 333 new coins fetched over HTTPS): socials, description and image host don't separate the coins nobody bought.
- **Built:** `npm run plan` → "One wallet, many launches" (`reports/plan/20261204-1424.md`): after a coin whose dev sold within ~2 s the next drew buying
  57 of 57 (no learning against fast dumpers); after a coin with buying 99.0% (294), after one without 40% (10): wallets stay as they start.
- **Running:** shadow session 4 (14:20–16:50 IST) beside the collect 47287322298.

## 2026-12-04 09:12 IST (scheduled research agent)
- **Data:** no new collect run (Friday's cron is 19:30 IST). New: ledger of `20261203-0834` (47117231529, success; the scheduled ledger 47129443092 too)
  → 10 ledgers, 41,152 launches; early-buyers 47153614622 (0834 run, success) → 2,277 early coins, 460 spec coins (most of the run's spec coins were in
  already via shadow session 3). Health: 0 ws gaps (the "many reconnects" flags as before). Backtests unchanged (same 10 runs): not re-reported.
- **Reports:** `deployers/`, `launch-rules/`, `launch-model/`, `early/`, `bots/20261204-0906.md`, `plan/20261204-0910.md`.
- **Facts:** devs who sold into the buying won 322 of 323 (12-03: 44 of 44); buying 96.3%, 12-03 91.8% (73). Round edge 12-03: 86.3% vs 59.8%: holds;
  bots' total return round +1.0% vs other +0.8% (no pressure on them to stop). Bots fetched 24,644 of 24,646.
- **Estimate (risk, k = 3):** later-half new wallets 83.7% (86; was 81.6%), one-off 87.5% → ours ≈ 84–88%.
- **Built:** `npm run plan` hour bands (IST) + "latest day vs the same hours on earlier days" (buying and risk tables; regression updated). Finding:
  12-03's dip isn't its hours: the same bands on earlier days 98.4% (127 of 129) vs 91.8%. Commit `346fb88`.
- **Workflows:** all recent runs succeeded; none started (no unfetched 2–5 SOL coins, bot pairs all but 2 fetched).
- **Next:** Friday's 19:30 IST run → ledger + early-buyers (dispatch at the 22:00 IST run if the collect is done) → does the lower level persist on 12-04?

## 2026-12-03 22:15 IST (scheduled research agent)
- **Data:** new collect run `20261203-0834` (16:00 IST cron, success; health: 0 ws gaps, reconnects only); its ledger 47117231529 still running (a
  scheduled ledger 47129443092 waits behind it), so deployers/launch-rules/model cover 9 ledgers. Early file of shadow session 3 (`shadow-20261203-0957`) added.
- **Reports:** `backtest/20261203-2207.md`, `-2210-real.md` (10 runs, 2–5 SOL like for like: `mkt-all-at +2pt` 89.3%, out of sample 91.0%; simulation),
  `-2211-real.md` (4 fast-sampled runs, 790 coins: 92.5%, out of sample 91.9%; simulation), `deployers/`, `launch-rules/`, `launch-model/`, `early/`,
  `bots/20261203-2208.md`, `plan/20261203-2212.md`, `shadow/20261203-2213.md`.
- **Facts:** shadow, 3 sessions: live and fact triggers agree 101 of 103; still ≥ +2 pts 1 s after the live trigger on 93 of 93. Plan: buying 96.3%,
  today 91.5% (71); sellers 305 of 306. Round edge 12-03: 86.0% vs 49.3%: holds.
- **Built:** risk table in `npm run plan` gains per-IST-day rows and "later half, wallets not seen in the earlier half" (regression updated).
  **Estimate:** k = 3 today 90.1% (71), new wallets 81.6% (87), one-off 87.5% (56) → ours ≈ 82–88% (was 86–92%): downward drift to watch.
- **Workflows:** early-buyers dispatched (default args) for the 0834 run's 2–5 SOL coins; bots all fetched (23,203 of 23,205). No failures.
- **Next:** the 0834 ledger + early facts → plan again; check whether 12-03's lower day repeats on 12-04 (Friday 19:30 IST collect).

## 2026-12-03 17:14 IST (local session)
- **Ledger 47067418140 done** (collect `20261203-0331`, success; 9 ledgers). Plan `reports/plan/20261203-1714.md`: devs who sold into the buying won 305 of 306;
  today's 27 of 27. Third shadow session running (15:27–17:57 IST) beside the scheduled collect 47067677854.

## 2026-12-03 15:26 IST (local session)
- **Facts in:** early-buyers 47068247781 (collect `20261203-0331`, success) and 47071657666 (shadow session `20261203-0629`, success); fetched.
- **Shadow, both sessions joined** (`reports/shadow/20261203-1525.md`): 66 spec launches, trigger fired on 59 at slot +2, seen 202 ms after its slot;
  live and fact triggers agree on 65 of 66 (the one difference: the real dev sold before any buying, where the live trigger stops by design).
- **Plan refreshed** (`reports/plan/20261203-1525.md`, 412 coins without a linked buyer): buying 96.4%; risk at k = 3 94.4% wins, worst −4.9%; one-off
  wallets 86.4% (59). Today's coins: buying 90.0% (45 of 50), 3 of the 5 misses one wallet: watch.
- **Running:** ledger 47067418140 (collect `20261203-0331`), scheduled collect 47067677854; its ledger and early-buyers follow by themselves.

## 2026-12-03 14:17 IST (local session)
- **Built:** risk section in `npm run plan` (`src/risk.ts`): our launch replayed on each spec coin's trades (exact curve math, worse of landing first/last in
  the slot), the replay checked against every real dev sell (1,430, error 0.000%), overhead measured as a rate (≈ 1.2% of SOL traded), execution facts,
  bankroll. `--tool any`, `--stake`. Check: plan regression now runs `--tool any` (2 fixture coins); new `test/risk.ts` (step 7d).
- **Estimate from facts** (`reports/plan/20261203-1417.md`): k = 3 slots 95.3% wins, mean +29.6% per SOL, worst −4.9%; one-off wallets 89.8% (59);
  create-slot fires 98.8% vs later-slot 84.2% (19). Execution facts: sells ahead in the same slot 8.7%, sandwiches 0, failed dev txs before the sell 2.0%.
- **Collect 47028293812 done** (success); its ledger started by itself (47067418140); early-buyers dispatched (47068247781). A scheduled collect (47067677854) is running.

## 2026-12-03 12:24 IST (local session)
- **Facts join** of shadow session `20261203-0410` (early-buyers 47049571464 on the session file, success; `reports/shadow/20261203-1224.md`): live and
  fact triggers agree on 44 of 44 (39 / 5; none carried by linked buyers); unlinked net buying ≥ +2 pts at trigger + 0.4 / 1 / 2 s on 39 / 39 / 38 of 39.
- **Running:** second shadow session (12:00 IST, 150 min); collect 47028293812 ends ~14:00 IST.

## 2026-12-03 11:57 IST (local session)
- **Shadow session** `20261203-0410` (09:40–11:50 IST, public RPC, processed, 0 ws gaps): 2,758 creates, 44 spec launches watched. Facts about our view:
  trigger fired on 39 (88.6%) at slot +1 (median, +0.3 s), its update seen 206 ms after its slot (p90 346, max 428); creates seen 214 ms after.
  The live curve (real dev's sells added back, linked buyers included) held ≥ +2 pts at trigger + 0.4 / 1 / 2 s on 39 of 39. 31 of 44 coins came from 6 repeat wallets.
- **Built:** `shadow-report` adds the live-curve-after-trigger table, deployer concentration and the real devs' first sell (regression updated).
- **Pushed** the session to `data` (`shadow/20261203-0410.json.gz`); early-buyers workflow 47049571464 dispatched on it (args: the session file) for the facts join.

## 2026-12-03 10:13 IST (local session)
- **Built:** `early-buyers` takes shadow session files (→ `early/shadow-<session>.json`); shadow coins now record `creator`. Tested on the smoke
  session with the public RPC: 1 of 2 coins in 15 min (648 requests; stopped by my timeout), joined: live and fact triggers agree. Regression 7c now covers the join
  (`test/fixtures/shadow-early/`).

## 2026-12-03 09:54 IST (local session)
- **Built:** `npm run plan` → "Reaction in slots" (others' net buying 1–25 slots after the trigger slot) and "Real devs' first sell, in slots after the
  trigger slot" (`unlinkedPath` returns a slot path too). Report `reports/plan/20261203-0954.md`. Regression `test/expected/plan.md` updated (new sections, 0 coins).
- **Facts:** still ≥ +2 pts 1 slot after the trigger 99.4%, 3 slots 98.6%, 5 slots 98.0%; real devs who sold after the buying won 279 of 280 at every
  delay; 11% landed within 3 slots (so ~1 s is achievable); sells landing in the trigger's slot before the buys won 1 of 11. Ours ≈ 90–92% (estimate).
- **Running:** shadow session (09:45 IST, 130 min, public RPC) beside collect 47028293812 (09:01 IST).

## 2026-12-03 09:36 IST (local session)
- **Devnet vs shadow mode (owner chose shadow mode only):** devnet can't test the win rate (no mainnet bots or Axiom traders there; 0.3 SOL virtual
  curves) and sending needs signing (token-launch). Built `npm run shadow` (live, read-only: spec launches' curve accounts + logs + slot times) and
  `npm run shadow-report` (lags, live trigger, join with early facts) → `reports/shadow/`; `push-data`/`fetch-data` carry `shadow/` on `data`.
  Shared code: `src/create-decode.ts` (collector's create decoder, unchanged behaviour: smoke-tested, same record fields), `src/spec.ts` (`plan` unchanged).
- **Smoke test (8 min, public RPC, processed):** 157 creates, 2 spec launches; updates arrived a median ~200 ms after their slot (max ~650 ms);
  the trigger fired at slot +1…+2 (+0.2…+0.5 s) with +9…+14 pts. The first slot after a create often already holds the buying, before a per-coin
  log subscription is open: the trigger reads the curve account. Regression: `test/fixtures/shadow/` → `test/expected/shadow.md` (check 7c).
- **Next:** a 2-hour session during today's 16:00 IST collect run, then its early-buyers job → the join.

## 2026-12-03 09:12 IST (scheduled research agent)
- **Data:** nothing new since the 02:43 IST refresh (8 runs to `20261202-1351`, 8 ledgers, 8 early files, bots fetched 19,845 of 19,848). The ledger
  re-check moved 18 launches from open to closed (33,712 launches). The 02:45 IST commit had added that refresh's reports without the write-up:
  done now (FINDINGS → "Run `20261202-1351` added", playbook, CLAUDE.md status). The refresh's duplicate reports were dropped.
- **Facts / estimate** (`reports/plan/20261203-0909.md`): spec 96.9% on 381 coins; later half 96.1% (sellers 142 of 142 won); one-off wallets 93.2% (59).
  Round edge per day holds (12-02: 91.7% vs 72.0%). **Simulation** (`reports/backtest/20261203-0908-real.md`, all 8 runs like for like 2–5 SOL):
  `mkt-all-at +2pt` 88.7%, out of sample 89.9%, #1.
- **Built:** `npm run plan` → leave-one-IST-day-out trigger choice (the spec picked on 2 of 3 days, never beaten) and "later half, wallets not seen
  in the earlier half" (the buying came on 90.9%, 77: ours ≈ 89–91% with a 1–2 s reaction). Commit `ab3e656`.
- **Workflows:** all recent runs succeeded. A collect was dispatched at 09:01 IST (47028293812, not by this agent; ends ~14:00 IST); Thursday's
  cron (16:00 IST) follows. No early-buyers/bots dispatch needed (all covered). Nothing started by this agent.
- **Next:** the 09:01 IST run → its ledger (workflow_run; check it fired) → early-buyers on its 2–5 SOL coins at the 22:00 IST run → plan on a 4th day.

## 2026-12-03 02:44 IST (local session)
- **Run `20261202-1351` processed:** early buyers (46945923360: 275 coins, 14.1k requests; bots 21,792 pairs, 1 failed) and the hand-dispatched ledger
  (46947365963: 6,055 coins, win 2,126 / loss 2,398 / open 380). Refresh: `reports/plan/20261203-0243.md`, `deployers/20261203-0242.md`,
  `launch-rules/20261203-0242.md`, `early/` and `bots/20261203-0243.md`, `backtest/20261203-0241.md`. Flags: reconnects only (0 ws gaps).
- **Facts:** the spec holds: later half the buying came on 96.1%, devs who sold into it won 142 of 142; one-off launchers 93.2% (59, was 91.2%);
  dev buy 4.00 / 5.00 SOL 100% / 98.4% vs 3.00 95.9%; top launch rule (later half) dev buy 3.5–5 SOL + Axiom 93.9%. **Ours ≈ 91–92%** (estimate).

## 2026-12-03 00:37 IST (local session)
- **Ledger of `20261202-1351`:** GitHub's `workflow_run` trigger didn't fire after the collect run (it did after the 13:54 run; same config). The
  backup dispatched it by hand (run 46947365963). The daily 17:30 IST cron is the backstop. Early-buyers for the run started at 00:30 IST (46945923360).
- **Dev buy (facts):** 4–5 SOL drew the buying more often than 3.00 in both halves (later 97.3% vs 93.6%) and for one-off launchers (96% vs 88%);
  overlapping intervals. The spec's default moves to 5.00 SOL (or 4.00). Wallet history among one-off launchers: no clear difference.

## 2026-12-03 00:28 IST (local session)
- **Simulation on both fast-sampled runs** (446 coins 2–5 SOL; 98 Axiom round): `mkt-all-at +2pt` 96.9% on Axiom round (93–99%), 92.8% on all;
  agrees with the facts. Reports `reports/backtest/20261203-0027-real*.md`. Ledger of `20261202-1351`: waiting for the workflow trigger.

## 2026-12-03 00:25 IST (local session)
- **First run with 1 s / 5 s lanes done** (`runs/20261202-1351`, 19:21 IST start, 5 h): 6,055 coins (33.6 creates a minute: the evening is busier,
  the 13:54 IST run had 18.1), 0 websocket gaps (155 reconnects, always one endpoint up), 86.8k requests (Helius 21.6k, Alchemy 34.8k, Chainstack 30.3k;
  my estimate was 60k: busier hours). fastPolls 9,657, plainPolls 2,327. Helius spent 18.3k of its 41k budget; Helius latency ~5.9 s under 429s.
- **Fix:** `collect.yml` lacked `ALCHEMY_MONTHLY_CU`, so the collector ran without an Alchemy budget ("no budget"); added as in ledger/early-buyers.

## 2026-12-03 00:09 IST (local session)
- **Deployer-history backfill done** (early-buyers run 46935727252: 1,632 coins, ~3,100 Helius credits; the bots step after it used ~4,900).
  Facts: the spec's 324 launches come from 117 wallets, 94 of them automated (3,000+ transactions in ~5 days, half failed); fresh wallets: 2 launches.
  One-off launchers 91.2% (57) vs repeat wallets 97.5%; each wallet once 94.2%; wallet-clustered 90% CI of the 96.3%: 94.0–98.6%.
  **Our realistic estimate: ≈ 89–90%** (one-off, 1–2 s reaction). Plan report: one-off/repeat rows, per-wallet line, clustered interval.

## 2026-12-02 23:47 IST (local session)
- **Trigger with a buyer-count condition (facts, rule picked on the earlier half):** collapses after the trigger are concentrated in 1–2-wallet buying
  (13% vs 2.7%), but waiting for ≥ 3 buyers loses more than it saves (later half 90.1% vs 92.9%). The spec stays. End to end ≈ 93.6% with a 1 s
  reaction, 92.2% with 2 s (estimate). FINDINGS → Reaction time.

## 2026-12-02 23:44 IST (local session)
- **Reaction time (facts, new section of `npm run plan`):** after +3 pts of unlinked buying within 5 s (297 Axiom round coins), others' net buying is
  still ≥ +2 pts on 99.0% at 0 s, 97.3% at 1 s, 96.0% at 2 s and 94.9% at 5 s. So the sell must land within ~1 s; with a 1–2 s reaction the estimate is
  ≈ 93–94%. Playbook, owner-needs spec and FINDINGS updated.

## 2026-12-02 23:41 IST (local session; the owner handed over fully again)
- **First-coin row, why the copies differed:** local `data/` had two finished 10-minute test runs from 2026-11-29 that are never pushed (< 30 min of
  discovery), so 7 first coins looked like repeats locally. `plan` now reads the full runs only (`pickFullRuns`, as `refresh`): 92.1% (42) everywhere.
  Other reports look back at most 60 min, and those test runs touch no ledger coin's window: unaffected.

## 2026-12-02 23:37 IST (the owner's local session, not the scheduled agent)
- **Deployer wallet history** (the owner asked why it matters, then to build it): our launch would come from our own wallet. If bots filter on the dev
  wallet's history, a new wallet gets less buying than the ~96% estimate assumes. "First coin in our data" was only a stand-in for "new".
  - **What the old data already showed** (facts): 314 of 319 spec launches came from deployer wallets with ≥ 20 earlier transactions, the old cap of the
    funding check; only 5 from fresh ones. Even "first coin in our data" launches used wallets with history (34 of 38). Winning Axiom launchers use
    active wallets, and a brand-new wallet would be an outlier that can't be scored yet.
  - **Built:** `deployerHistory` in early-buyers counts up to 3,000 transactions before the create, plus the oldest one's time (= the wallet's age):
    1–3 requests per coin. `--deployer-history` backfills the coins already fetched. The plan report gets rows by wallet transactions (< 20 / 20–999 /
    1,000+) and age (< 1 day / 1–30 days / ≥ 30 days).
  - Started the early-buyers workflow with `--deployer-history` for the backfill.

## 2026-12-02 23:28 IST (the owner's local session, not the scheduled agent)
- **24/7 local collecting designed, then put on hold by the owner.**
  - GitHub collects 35 h a week, leaving 133 h for local runs.
  - Chosen: handover (option B) plus focus mode.
  - Things to settle first: the disk (99% full), how a background job pushes, linger, mains power, the ledger's credit cost.
  - Written in `docs/owner-needs.md` item 4 and `docs/roadmap.md` → Data collection. Nothing built.
- **The "first coin" caveat, examined (facts, local data):**
  - First-coin launches of the spec: buying came on 33 of 35. Devs who sold into it won 22 of 23 (90.2% estimate; the cloud copy shows 92.1% on 42 coins).
  - The misses: two launches where the buying never came (−3.5%, −4.9%), and one dev who sold only ~10% at the trigger and the rest later (−1.1%).
  - No first-coin dev who sold everything into the trigger lost.
  - Next: tag truly fresh deployer wallets (few transactions before the launch) from the early-buyers data.

## 2026-12-02 22:58 IST (the owner's local session, not the scheduled agent)
- **Reports filed by type** (owner's request): `reports/<type>/<IST time>.md`, with folders `plan`, `deployers`, `launch-rules`, `launch-model`, `early`, `bots`
  and `backtest`. The existing 67 reports were moved with `git mv` and every link was rewritten. `reports/README.md` is the index: what each type answers,
  whether it is facts, a simulation or an estimate, and the order to read them in. Each report now has a "Report type" line under its title.
  `src/reports.ts` holds `writeReport()`; `refresh` finds the new and previous reports per folder.

## 2026-12-02 22:15 IST (scheduled research agent)
- **Data:** nothing new since 20:50 IST (same 7 runs, 7 ledgers, 7 early files, bots file). Collect 46894941138 (first 1 s / 5 s lanes) still running,
  ends ~00:30 IST; its ledger follows automatically. No failed workflow runs; no dispatch needed (early-buyers already covered the 0824 run).
  The refresh reproduced the 20:50 reports except the deployer-history rows (fresh checkout lacks the owner's local smoke files; noted in FINDINGS).
- **Built:** `npm run plan` → trigger grid (+1…+10 pts × 2…15 s; chosen on the earlier half, scored on the later, selection bias shown) and the loss case.
- **Facts/estimate** (`reports/plan/20261202-2212.md`): spec +3 pts within 5 s 95.4% on the later half (estimate); earlier-half pick +3 within 15 s 97.5% → 95.0%
  (bias 2.5 pts); +1…+3 flat, ≥ +4 worse. Trigger missed by 5 s: came within 10 s on 0 of 10, those real devs lost a mean 13% (noise-size group, one-sided).
  Spec now: sell at 5 s if the trigger hasn't fired (playbook, owner-needs).
- **Next:** the 1 s / 5 s run (~00:30 IST) → its ledger → early-buyers on its 2–5 SOL coins (dispatch at the 09:00 IST run if no one has) → plan grid on a 4th day.

## 2026-12-02 20:50 IST (the owner's local session, not the scheduled agent)
- **Data:** ledger 46891253619 (run 20261202-0824) and early-buyers 46899424211 (its 2–5 SOL coins; the job's bots step added pairs: 18,561 saved)
  finished 20:45 IST. Helius 47.1% used (471k of 1M), Alchemy 17.8%.
- **Refresh** (`reports/*-20261202-2049/2050`): plan holds (96.3%; later half 113 of 113 followers won; 12-02 105 of 105); new deployers 90.2% (35).
- **Built since 20:00:** `npm run plan` (spec scored on facts in refresh and check), bots' payoff by tool (Axiom round +0.2%: equilibrium),
  per-preset and deployer-history rows (5.00 SOL 98.1%, 3.00 94.6%).
- **Next:** the 1 s / 5 s collect run (ends ~00:30 IST) → its ledger and early buyers → plan report on a fourth day.

## 2026-12-02 20:00 IST (the owner's local session, not the scheduled agent)
- **Facts, the plan on Axiom launches:** round 2–5 SOL, no linked buyer: sold into ≥ 3 pts within 5 s 99.5% (213 of 214, mean +49%), ≥ 2 pts 98.1%;
  +3 pts of unlinked buying arrived within 5 s on 96.4% (276). Estimate ≈ 96% wins for "Axiom, 3.00 SOL, sell all at +3 pts (~0.8 SOL)".
  Axiom edge stable per day (91/96/91%) and per hour block; the 12–14 IST dip was the tool mix. Spec in owner-needs now uses +3 pts.

## 2026-12-02 19:57 IST (the owner's local session, not the scheduled agent)
- **Facts: the launch tool.** The metadata host identifies the tool: `j7m.io` = Axiom. Closed 2–5 SOL, no co-buyers: Axiom round 91.7% (300), other
  81.6% (103); pump.fun site round 56.0% (25), other 62.4% (178). Buying arrives (+2 pts unlinked in 10 s): Axiom round 97.1%, site round 72%.
  168 of 188 exactly-3.00-SOL launches were Axiom: the round edge is mostly an Axiom edge. Out of sample "2.5–5 SOL + Axiom" 90.8% (262; new
  deployers 87.1%). Not the socials (metadata of 1,034 coins); not visible in the create tx (Pump only, ~0.013 SOL more).
- **Built:** `tool` launch feature (features.ts; in deployers, launch-rules, launch-model, backtest tables); `npm run metadata` (public metadata JSON
  cache, gateways that answer scripts); launch model per tool (AUC 0.876 out of sample, was 0.855; 3.00 SOL via Axiom 92.6%, site 85.7%).
- **Owner-needs:** new decision "which tool to launch with" (token-launch's coins would look like the pump.fun-site group); spec now says Axiom.
- Also today 19:35–19:45: does the buying come (94.8% at 3.00 SOL); crowding no effect; 12–14 IST a lead; robustness without linked buyers 97.3%.

## 2026-12-02 19:35 IST (the owner's local session, not the scheduled agent)
- **Facts** (`reports/early/20261202-1934.md`, new section "Selling into buying"): win rate by others' net buying before the real dev's first sell:
  < 0.5 pt 5.8%, 0.5–2 pt 15%, 2–5 pt 76%, 5–10 pt 94%, ≥ 10 pt 99.8% (569). ≥ 2 pts and first sell ≤ 5 s: 97.4% (609); one sell there 97.9% (144).
  The ledger's "one sell at 0–2 s = 58%" was devs dumping before anyone bought.
- **Ledger fix:** txs that touch a dev's token account without trading the coin (wallet sweeps) no longer count in full (`sweptOut`). Same data:
  all closed plain SOL 36.1% → 38.0%, 2–5 SOL no co-buyers 78.1% → 78.6%. Rebuilt: `deployers/20261202-1930`, `launch-rules/-model/bots-…-1931`.
- **Costs:** real 2–5 SOL devs pay a median 0.020 SOL outside Pump trades (p75 0.081). Backtest `--launch-cost`: at 0.02 the +2 pt plan holds 94.6%,
  at 0.05–0.08 +3 pts is best (91.3%). Launch spec in owner-needs updated (sell at ~0.55 SOL of others' buying after a 3.00 SOL buy).
- **Facts (does the buying come?):** unlinked wallets' net buying reaches +2 pts within 10 s on 94.8% of exactly-3.00-SOL coins (172), round 2–5 SOL
  93.4%, other amounts 61.4%. Estimate for "3.00 SOL, sell all at +2 pts": ≈ 92% wins, small losses otherwise. New table in the early report.

## 2026-12-02 19:25 IST (the owner's local session, not the scheduled agent)
- **Owner:** "keep going until i say stop". Game plan 5 (best response in seconds):
- **Built:** engine `pollTicks` (fast-lane runs replay every poll, not only stored changes: a quiet poll = same state; `--tick-until 1800`), and the
  `seconds` strategy family (19: fixed-time slices 3–30 s, `mkt-*` with a 10–30 s cap). Regression: only the new rows (old runs have no lanes).
- **Simulation** (`reports/backtest/20261202-1925-real.md`, 162 coins of `runs/20261202-0824`, 2–5 SOL like for like): fixed-time slices 86–88%, capped +2pt 90–93%,
  `mkt-all-at +2pt` uncapped 95.1% (one poll ≈ 2 s late: 93.2%). Others reach +2 pts at a median 2 s (90th pct 7 s). Trigger on buying, not the clock.
- **Running:** collect 46894941138 (first with 1 s / 5 s lanes, ends ~00:30 IST); ledger 46891253619 (the 0824 run).

## 2026-12-02 19:20 IST (the owner's local session, not the scheduled agent)
- **Owner:** "Change the sampling from 15sec to faster". Collector lanes now: **1 s** for every coin's first 2 min (was 2 s), **5 s** for plain SOL
  coins until 30 min old (new; was 15 s), 15 s for the rest (other types, older coins). Each lane runs its own loop. ~60k requests per 5-hour run
  (was ~40k); the collector now keeps within each provider's credit share (`applyBudgets("collect")`; collect.yml passes the usage keys).
  Smoke test on the public RPC (31 coins): plain coins sampled every 5 s after the fast lane, Mayhem/holder-reward every 15 s, 1 s in the fast lane.
- **Why it matters (simulation, 19:05 entry):** on the same coins, 2 s vs 15 s sampling moved the best plan from 87% to 95%.
- **Started:** a collect run now (first with the new lanes) instead of waiting for tomorrow's 16:00 IST schedule.

## 2026-12-02 19:05 IST (the owner's local session, not the scheduled agent)
- **Data:** collect run 46840984557 finished 18:55 IST: `runs/20261202-0824` (3,256 coins of every type, 886 plain SOL, 0 websocket gaps, 23 reconnects
  covered by the other endpoints; flagged "many reconnects" by refresh, checked: no gap). First run with the fast lane: first change at a median 2 s
  (was 9 s). Its ledger (run 46891253619) is still running, so the real-dev reports don't include it yet.
- **Simulation** (`reports/backtest/20261202-1903-real.md`, round `-1904-real.md`): paired test on the same 162 2–5 SOL coins, 2 s vs resampled 15 s polls:
  `mkt-all-at +2pt` 95.1% vs 87.0%, one poll late 92.0% vs 73.5%; out of sample 95.1%. Round alone 34 coins: too few to separate. 1 SOL on 7 runs: 40.6%.
- **Built:** the backtest's "filled one poll later" text names the real poll gap (2 s in fast-lane runs) instead of a fixed 15 s.
- **Next:** the ledger of the 0824 run → refresh the real-dev reports; a sell-in-parts plan timed to the bots' first sells (game plan 5); more fast-lane runs.

## 2026-12-02 17:05 IST (the owner's local session, not the scheduled agent)
- **Owner:** "I want India standard time to be used for this project". From now on every time people read is **IST (UTC+05:30)**: report titles and
  file names (`reports/*-20261202-1702.md` = 17:02 IST), hour tables (`hour (IST)`, 4-hour IST bands), the per-day drift table (IST days), log lines,
  docs, this log and `docs/owner-needs.md`. New `src/time.ts`. Unchanged on purpose: stored data (unix seconds), run ids (`runs/YYYYMMDD-HHMM` = UTC
  start; they key ledgers and early files), GitHub cron lines (UTC only; IST added as comments). Entries above this one say UTC and stay as written.
  The cloud agent's prompt says the same; it runs at 09:00 and 22:00 IST.
- **Data:** bots-only run 46844145943 finished: 16,583 pairs saved, every bot pair fetched (14,657 of 14,659). **Facts** (`reports/bots/20261202-1702.md`):
  exit race holds (first bot < dev's first sell < median bot: 89.0% of 326; after the median bot 61.0% of 105); bots' total return round −0.1% vs other
  −2.1%; by IST day round beat other on 3 of 4 days (2026-11-29: 67.9% vs 73.2%, 28 vs 41 launches): the "every day" claim is corrected in FINDINGS.
- **Next:** collect run 46840984557 (first with the 2 s fast lane) ends ~19:00 IST → simulate the best response; Helius credit pacing for the collector.

## 2026-12-02 10:30 UTC (the owner's local session, not the scheduled agent)
- **Owner:** "take over completely and keep a report of what you need from me … use game theories". New: `docs/owner-needs.md` (the owner's list;
  keep it current), roadmap "Game plan" (exit race, stability of the round edge, crowding, when bots are richest, simulate the best response, model).
- **Helius budget live:** `HELIUS_PROJECT_ID` was set as a repository variable; workflows read secret or variable (`46ea2ca`). Free plan: 421,076 of
  1,000,000 credits used (42.1%) by 10:15 UTC, cycle ends 2026-12-29; jobs get ~43k each.
- **Built:** bots report → the game (exit race, bots' payoff round vs other, round effect per day). **Facts** (`reports/bots/20261202-1023.md`): devs that
  first sold after the first bot but before the median bot won 91.5% (189), before any bot 87.1%, after the median 68.6%; bots' first sell median 11 s;
  bots' total return on round coins +1.4% vs +1.8% (no pressure to stop: an equilibrium); round > other on each of 3 days.
- **Built (2):** `npm run launch-model` (L2 logistic regression, Newton, no dependency; check step 6c; in refresh). **Estimate:** out of sample AUC 0.855
  (rule 0.594), log-loss 0.458 vs base 0.652; predicted 90–100% won 82.4% (overconfident at the top). 3.00 SOL typical launch: 91.9% model, 88.2% real.
  Game items 3–4 first look: no crowding or hour effect on round launches yet. Cloud agent prompt updated for the takeover (10:24 UTC).
- **Next:** remaining bot pairs (bots-only run); fast-lane run → simulate the best response; Helius credit pacing for the collector.

## 2026-12-02 09:25 UTC (the owner's local session, not the scheduled agent)
- **Workflows:** 0.5–2 SOL control sample (run 46840386086): 300 coins, all via Helius getTransactionsForAddress, 29 requests/coin (was 305); bots step
  7,527 pairs (9,406 left). Queued: bots-only run 46844145943 (`bots_only` input; time left of the job). Collect run 46840984557 started by hand at 08:24
  (the 07:00 schedule never fired).
- **Facts** (`reports/early/20261202-0918.md`, `reports/bots/20261202-0918.md`): the trigger is the **exact round amount**: no linked buyer, 3.00 SOL →
  median 14 pts unlinked buying, 87% wins; 2.90–2.99 → 3.5 pts, 70%; 5.00 → 15 pts, 82%; 4.50–4.99 → 2.7 pts, 69%; 0.5–2 SOL 46.9%. Bots: 11.8 vs 8.1
  entries per coin, median 0.48 vs 0.30 SOL, round vs other. In FINDINGS, playbook.
- **Next:** remaining bot pairs; launch plan "3.00 / 5.00 SOL, sell into the bots within ~10 s" scored in the like-for-like backtest on the fast-lane run.

## 2026-12-02 08:25 UTC (the owner's local session, not the scheduled agent)
- **Workflow finished:** early-buyers 2–5 SOL, run 46808057895: 1,183 coins saved and pushed (`early/*.json.gz`), 361,004 requests (305/coin; Chainstack
  served getTransaction but refused getSignaturesForAddress). Report `reports/early/20261202-0842.md`.
- **Built:** label "operator pattern (one exact dev buy)" (`operatorWallets` in early-core.ts): wallets in ≥ 5 coins, ≥ 80% at one exact non-round dev buy,
  in ≥ 30% of all coins at it. Counted as linked in early-report and excluded from bots. Pass 2: wallets with ≥ 90% of coins in those series. Found 84 wallets on the 3.46 SOL series (112 deployers), 62 on 3.49 (largely the same).
- **Facts:** early SOL: 6.1% linked per coin, 18.1% operator pattern, 54.0% no link, 20.8% not checked. No linked buyer at 2–5 SOL: 75.7% wins; round 85.6%
  vs other 67.2%; unlinked buying < 10 pts 59.2%, ≥ 30 pts 98.4%. Bots (2,567 settled pairs): win 35.7%, median −3%, hold 11 s. In FINDINGS, playbook.
- **Helius path verified live** (run 46832005884): the 4 fixture coins came back identical (39/344, 4/6, 32/25, 130/490 trades/txs) at 9–44 requests per coin
  (before ~120–600). Chainstack answers it with HTTP 403 and is dropped for it.
- **Next:** 0.5–2 SOL control sample with the bots step (registry) once the Helius comparison run has started.

## 2026-12-02 07:15 UTC (the owner's local session, not the scheduled agent)
- **Built:** `npm run launch-rules` (`src/launch-rules.ts`; shared loader `src/launches.ts`, deployers.ts uses it; check step 6b; runs in `refresh`).
- **Facts** (`reports/launch-rules/20261202-0708.md`, 6 ledgers, 4,896 closed plain SOL launches without co-buyers): rules chosen on the earlier half lose
  ~11 points on the later half (top 10: 91.0% → 80.3%). Held: **dev buy > 2 SOL in a round amount (x.00)**: 87.8% → 86.8% (205), 83.3% for new deployers;
  round 2–5 SOL 86.5% vs 72.8% other amounts; round launches drew fast buying 72% vs 53%. In FINDINGS, playbook.
- **Running:** early-buyers 2–5 SOL (GitHub run 46808057895, ends ~08:35 UTC; started before the Bots step existed, so no bot registry from it).
  Then: the 0.5–2 SOL control sample (its Bots step builds the registry from all early data). Collector 07:00 UTC run uses the fast lane.
- **Built (2):** `npm run backtest -- --amount round|other`. **Simulation:** 2–5 SOL like for like, sells one poll late: "sell immediately" 87.5% round
  (424 coins; out of sample 92.0%) vs 82.3% other amounts (819). Reports `reports/backtest/20261202-0711-real-{round,other}-delay{0,1}.md`.
- **Built (3):** early-buyers and bots reports split 2–5 SOL coins into round (x.00) and other amounts (bots' entry share, win rate with/without).
- **Built (4):** early-buyers on Helius: one `getTransactionsForAddress` per coin for the window and per linked buyer for its outcome (10 credits per
  100 txs); the pool drops "unsupported method" endpoints at once (new pool test). Live comparison queued (same coins, with and without `--no-gtfa`).
- **Next:** test whether bots trigger on round dev buys (early-buyers data); score "round 3–5 SOL launch + sell plan" in the like-for-like backtest.

## 2026-12-02 05:45 UTC (the owner's local session, not the scheduled agent)
- **Built:** RPC usage and budgets (`411783d`): `npm run rpc-usage`; `ledger`, `early-buyers` and `bots` read each plan's usage at start and keep within a
  budget (20% reserve for the collector, at most 2 days' even share). Usage snapshots: `usage/history.json` on `data`.
- **Usage (fact, 05:40 UTC):** Alchemy 2,413,920 of 30,000,000 CU (8.0%), cycle ends 2027-01-01. Helius: unknown, see below. Chainstack: no usage API.
- **Decided:** ledger `--since-days 2` is the default (closed launches never changed after a day; ~3.5× fewer daily re-check requests).
- **Next (decided):** the fast lane in the collector (2 s polls for coins < 2 min old), since the simulation's edge is the first ~10 s.
- **Needs the owner:** the GitHub secret `HELIUS_PROJECT_ID` is **empty** (the workflow got a blank value): set it again with
  `gh secret set HELIUS_PROJECT_ID --body "<project id>"` (Helius dashboard → project). Until then Helius runs without a budget.

## 2026-12-02 05:15 UTC
- **Data processed:** runs `20261129-0540`, `-1846`, `20261130-0224`, `-1205`, `20261201-0443`, `-2153` (6 full, all healthy; same runs as the 04:13 reports).
  Ledgers: 6 (new: `20261201-2153`, from the ledger workflow of 02:53 UTC). Early-buyer files: none on `data` yet. Bots: none.
- **GitHub Actions:** last 15 runs all succeeded except two early collect failures on 2026-11-29 (already fixed then). `early-buyers` (2–5 SOL, started
  04:11 UTC by the owner's session) still in progress; not restarted.
- **Facts** (`reports/deployers/20261202-0458.md`, 21,880 launches): plain SOL 2–5 SOL real devs 81.0% (was 82.1%), 77.8% without co-buyers (was 78.3%);
  others < 10 pts by ~11 s 52.7%, ≥ 10 pts 92–96%. The new run's launches are partly still open (ledger ~3 h after its end).
- **Built:** bag-relative sell families `mkt-single`, `mkt-ladder`, `value-ladder` (43 plans, 324 total). **Simulation:** `mkt-all-at +2pt` is #1 by P(profit)
  everywhere, out of sample too: 2–5 SOL like for like 87.2% (out of sample 87.8%; previous best 77.8%), > 5 SOL 73.4%, 1 SOL 39.5% (was 31.4%).
  Caveat measured with a scratch check: filled one poll (~15 s) later it drops to 71.8% (2–5 SOL); 12% of its wins make < 5%. Not an achievable number yet.
- **Built (2):** `npm run backtest -- --fill-delay N` (sells filled N polls late) and a "filled 1 poll later" column in the top 10 by P(profit).
  **Simulation:** with late fills the best 2–5 SOL plan is "sell all at the first poll (~9 s)", 84.1% (out of sample 84.4%); at ~24 s 72%. The edge is timing.
- **Commits:** `b1c6b95` (strategies + reports + regression files), `797b857` (docs, log), then the fill-delay commit.
- **Workflows started:** none (early-buyers already running; no 0.5–2 SOL control until the 2–5 SOL run's results are in).
- **Next:** the early-buyers report once `early/*.json.gz` lands on `data` (the deciding question: are the first ~10 s buyers bots or bundles?);
  offline, a launch rule scored on real outcomes using only features known at launch.
- **Needs the owner:** nothing blocking. Worth a decision: the fast lane (2 s polls for coins < 2 min old, ~0.5 extra requests/s) now matters most for
  the simulation, since its results hinge on the first ~10 s. The open decisions in `docs/roadmap.md` stand (extra RPC endpoint, ledger `--since-days 2`, follow window 240/60).
