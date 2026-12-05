# What the research needs from the owner

The one place to check. Kept current by every session and by the scheduled research agent (`docs/log.md` has the details of each run).
Blocking items first; everything else runs without you.

**Last updated:** 2026-12-05 22:45 IST (all times here are India Standard Time, UTC+05:30)

## Blocking
Nothing. The research runs on its own: collector, ledger, early-buyers and bots jobs on GitHub Actions; the research agent twice a day (09:00 and
22:00 IST); local sessions when you open one.

## Decisions only you can make (not blocking; the default holds until you say otherwise)
1. **Helius plan.** Free plan: 1,000,000 credits a month; **81.1% used by 2026-12-05** (cycle to 2026-12-29). Every job keeps 20% of the plan in
   reserve, so from now on no job uses Helius until the cycle resets. Alchemy (30M CU, 38.5% used) and Chainstack carry everything; it works, only
   slower (Alchemy rate-limits; 5 of 29 coins failed in the last early-buyers run and are being re-run). An upgrade would only speed up history jobs;
   it isn't needed for the findings. Default: stay on the free plan.

   **Second Helius account: live (2026-12-05 10:14 IST).** `SOLANA_RPC_URL_4` (its Gatekeeper URL, `beta.helius-rpc.com`, a regenerated key) is a
   secret and `HELIUS_PROJECT_ID_2` a variable. The `rpc-check` workflow (manual, new) confirmed it: http, history and websocket ok; 999,966 of 1,000,000
   credits left (cycle to 2027-01-05), so a bulk job may now use ~65,000 credits. The key once stored as a plain variable was deleted from the repo,
   and that key was regenerated. Alchemy's websocket failed in that check (http and history ok); the collector also listens on the other three.
2. **Which tool to launch with (new, 2026-12-02 19:57 IST).** In the facts, coins launched from **Axiom** win far more than coins from pump.fun's own
   site: 2–5 SOL round amounts 91.7% (300) vs 56% (25); buying arrives within 10 s on 97% vs 72%. Your `token-launch` script uploads its own metadata, so
   its coins would look like the pump.fun-site group. The research can't launch for you; if you test live, launching through Axiom is the evidence-backed
   choice (why it works isn't known: Axiom's traders, or bots watching Axiom launches). Default until you decide: the spec below assumes Axiom.
3. **A live test, when you want one.** This repo never signs or sends transactions; every number below is on-chain facts about *other* deployers, or an
   estimate built from them. Only a launch with `token-launch` shows what *your* launches get. You decide if, when and with how much. The default is "wait"
   (see "When" below).

   **The spec (current 2026-12-04 14:36 IST; history in FINDINGS.md):**
   - **Series (2026-12-04, estimate):** up to ~10 launches per wallet, retired at its first loss: 2nd launch after a win 95.8% (71), 3rd–5th after all
     wins 99.0% (97), 6th–10th 98.5% (66), so ≈ 97.5% of launches won over a series of up to 10 vs ≈ 91–92% for one launch (in-sample; FINDINGS
     "A series from one wallet"). Out of sample (coins after the spec was fixed): after a win 98.4% (60 of 61).
   - **Fresh wallet (2026-12-04 18:40 IST, facts):** no penalty once matched: one-off launchers on Axiom drew the buying 87.5% from fresh and from used
     wallets alike (24 each). What a first launch lacks is a track record (series effect), not wallet age. Avoid looking like a spam launcher
     (many coins, same ticker repeated, from a wallet minutes old: one such wallet had 17 dead coins on 4 Dec).
     Rechecked 2026-12-05 17:15 IST by transaction count: one-off launchers 88.9% (27, < 3,000 earlier txs) vs 87.8% (41, ≥ 3,000): still no gap.
   - **Wallet:** a fresh wallet, funded with the launch SOL before launching (when doesn't matter: corrected 2026-12-05, the earlier "funded < 1 h
     before: 99.2%" lean was an artefact of which coins had their funding checked; with all checked, 95.6% vs 94.9%). Keep it for the next launch while its coins draw the buying; **retire it after its
     first coin that draws none** (a wallet's next coin drew the buying 99.0% after one that did, 40% after one that didn't, 10).
   - **Ticker:** 8 characters or fewer (holds in every slice since 2026-12-05: 95.9% of 517 vs 78.1% of 64 longer), and a short description (< 40 characters).
   - **Launch:** from **Axiom** (axiom.trade; pump.fun-site launches won ~56–70%), a round dev buy of **5.00 SOL** (or 4.00; 3.00 drew the buying a
     little less often), no bundle (no other buyer in the create tx).
   - **Trigger:** other wallets' net buying reaches **+3 curve points** (≈ 0.8 SOL after a 3.00 SOL buy) within **5 s**. Live, read it from the bonding
     curve account (`accountSubscribe`, `processed`): tokens sold by the curve − your own buy, in points of the curve's initial real token reserves.
     Measured here (shadow mode, 103 live launches): it fires a median ~0.3 s after the create, its update arrives ~0.2 s after its slot.
   - **Sell:** everything, in one sell, **sent as soon as the trigger is seen** (not earlier: sells landing before the buyers' trades lost), landing within
     ~3 slots (~1.2 s). Each later slot costs a little (k = 1 / 3 / 5 / 8 slots: 95% / 95% / 93% / 92% wins). If the trigger hasn't come by 5 s, sell then.
   - **How to send the sell:** real devs' sells through routers paid ~1.4% of the sell beyond Pump's fees; a direct Pump sell ~0 plus a tip
     (estimate: +1.6 points per launch, worst case −3.7% instead of −4.8%). But 76 of the 79 real sells that landed within 5 slots of the trigger went
     through one router; a direct sell's speed is unproven. So sell through the fast router at first, and try a direct sell with a tip where speed
     doesn't matter (the 5 s no-buyer sell) to measure it. Fast real sells paid no more than slow ones (≈ 0.0001 SOL priority fee, same router fee
     and tips): landing fast is about sending the sell the moment the trigger is seen.
   - **Expected (estimate, `reports/plan/20261204-1431.md`, risk replay on 435 coins):** for a launch like yours **≈ 84–93% wins** (a wallet's first spec coin
     91.8%; funded < 1 h before and first coin 89.6% (48; was 93.2%, see the correction above); wallets new in the later half 83.7%; one-off wallets 87.5%); mean ≈ +27–31% of the dev buy
     (≈ +1.3–1.5 SOL per 5 SOL launch). **Worst launch: −4.8%** (nobody buys: fees + ~1.2% overhead), i.e. ≈ −0.24 SOL on 5 SOL.
   - **Forward test (2026-12-05 05:34 IST, coins after the spec was fixed, `reports/plan/20261205-0534.md`):** risk k = 3 89.4% wins of 189 (estimate);
     after a win 142 of 144; **wallets' first coins 24 of 33 (72.7%, CI 59–83%)**. The first launch is the weak point: honestly, expect ≈ 73% for
     a first launch (not the 84–93% above, which mixes in older data); the series lifts it from the 2nd launch on. No launch choice found that lifts
     it beyond the ticker ≤ 8 lean. Real devs who sold into the buying: 66 of 66 (facts).
   - **5 Dec night (2026-12-05 05:40 IST, facts):** 00–08 IST launches drew the buying 74.1% (20 of 27; the same hours on earlier days 95.4%).
     Wallets seen before 14 of 15; wallets new that day 6 of 12 (first coins 5 of 8). Half of those misses were repeat dead launches (one wallet's
     Cancercoin ×3, a "TEST" token). The same pattern as 3 Dec: the market didn't stop buying repeat launchers; new launchers' first coins are what
     dip. Even that night, the mean per launch stayed positive (risk replay +14%, estimate) because a miss costs ≤ ~4.9%.
   - **Watch (2026-12-04 22:14 IST, facts):** the bots lost −10.2% on 4 Dec's spec coins (−10.0% without the worst coin; 24 launches), the first day
     below −2% (earlier days −4.9% to +3.7%). Still 20 of 20 4 Dec sellers won. If the next run's day is also below −2%, the bots have a reason to stop
     buying these launches, and the default becomes "wait" until the buying is seen to hold.
   - **Still assumed:** the send-to-land time (this repo never sends: 11% of real devs land within 3 slots of the trigger, so it's achievable, not
     measured for you), and that your launch draws the same buyers as the sample.

   **When, add-on (2026-12-05 22:45 IST): if you launch, check the hour before first (market gate, a lean).** On every collected coin (simulation),
   the share of the hour's earlier spec-like launches that drew the buying split the 5 Dec dip: gate open 78.9% vs closed 54.9% (2–5 SOL coins),
   spec coins 90.5% vs 45.5%; on other days it almost never closes. One dip event so far; the default stays "wait" until the next collect's day rows.
   **When (2026-12-05 11:13 IST): keep waiting; 5 Dec is now a market-wide dip, not only new launchers.** With the night run's early facts:
   the buying came on 74.6% of 59 spec launches (same hours earlier 95.0%); wallets seen on earlier days 85.7% (30 of 35, chance 0.010: low), new
   wallets' first coins 11 of 16. Risk replay that day 69.5% wins, mean +15.5% (estimate). It follows the bots' −10.2% on 4 Dec: consistent with
   bots buying these launches less after losing on them (a hypothesis, not shown). The next collect (Sat 23:00 IST) shows if it lasts.
   **Earlier note (09:25 IST):** The 5 Dec night (03:20–08:20 IST) was the weakest day on record: the buying came on 71.9% of
   spec launches (23 of 32, facts; wallets new that day: first coins 5 of 9), and the sell plan, replayed on that night's collect run, won 70.3%
   of 229 coins like yours (69.6% of 46 Axiom round launches; simulation) against 92–97% on each of the three days before. Not the hours (the same
   hours on earlier days: 95.4%). 4 Dec was normal, so it is one night so far; if the next run's day is also low, the edge may be fading.
   Earlier: the buying came less often on 2026-12-03 (91.8% vs 96–100% on earlier days); that dip was the wallets launching that day (repeat wallets 98.0%,
   wallets new that day 79.2%), not the market or the hours. Today's (12-04) runs show whether it holds. If you test, start small (a few launches): a
   launch can't lose much, and the real risk is the buyers changing habits, which the daily plan reports and shadow sessions watch.

4. **24/7 local collecting: on hold (owner, 2026-12-02 23:28 IST).** Designed, not built. The plan:
   - A local scheduler fills the time GitHub doesn't collect: 133 h a week, ~19 h a day.
   - It hands over to GitHub runs (option B): the local run stops discovering ~5 min after a GitHub run starts and starts again ~5 min before
     GitHub stops discovering. That covers every hour of the day.
   - **Focus mode** for local runs: fast sampling only for plain SOL coins with a dev buy of 2 SOL or more, 30–60 s for the rest. Ledger on plain SOL only.
     At today's sampling, 24/7 would need 3–4× the RPC plans' credits.

   Before it can be built, you'd need to:
   - ~~free disk space~~ a 1.8 TB drive is now mounted at `/mnt/hdd` (auto-mounts at boot, 2026-12-05); `/` and `/home` itself is full (199 MB free);
   - **choose how a background job pushes** to `data`: a deploy key for this repo, or HTTPS with your `gh` login;
   - **decide on `loginctl enable-linger`** (whether to run while you're logged out);
   - keep the laptop on mains power;
   - put the RPC URLs in a private env file, e.g. `~/.config/pump-research/env` (chmod 600).

   Details are in `docs/roadmap.md` → Data collection.

## Good to know (no action)
- GitHub sometimes skips a scheduled run (the 2026-12-02 12:30 IST collect never fired). The sessions start missed runs by hand.
- `HELIUS_PROJECT_ID` is a repository variable (2026-12-02); the workflows read the secret or the variable. **2026-12-05:** variables print in the public job logs: both project ids (`HELIUS_PROJECT_ID`, `_2`) are readable in the ledger job's log. A project id alone grants no access (the usage API also needs the key in the RPC URL), so this is optional: to keep logs clean, set them as secrets only (`gh secret set HELIUS_PROJECT_ID_2`) and delete the variables (`gh variable delete HELIUS_PROJECT_ID`, then the same for `HELIUS_PROJECT_ID_2`); the workflows already prefer the secret.

## Done (newest first)
- 2026-12-02 19:20 IST: faster sampling (1 s first 2 min, 5 s plain SOL coins to 30 min, 15 s the rest); ~50% more RPC calls per run, kept within the credit budgets.
- 2026-12-02 17:05 IST: the project uses IST (reports, logs, docs, the cloud agent); stored data and run ids stay UTC on purpose.
- 2026-12-02: `HELIUS_PROJECT_ID` set (as a variable); budgets live for Helius and Alchemy.
- 2026-12-02: GitHub token with the workflow scope (`gh auth refresh`); the scheduled research agent; 3 RPC endpoints.
