# What the research needs from the owner

The one place to check. Kept current by every session and by the scheduled research agent (`docs/log.md` has the details of each run).
Blocking items first; everything else runs without you.

**Last updated:** 2026-12-04 09:12 IST (all times here are India Standard Time, UTC+05:30)

## Blocking
Nothing. The research runs on its own: collector, ledger, early-buyers and bots jobs on GitHub Actions; the research agent twice a day (09:00 and
22:00 IST); local sessions when you open one.

## Decisions only you can make (not blocking; the default holds until you say otherwise)
1. **Helius plan.** Free plan: 1,000,000 credits a month; 42% was used in the first 4 days of the cycle (to 2026-12-29), mostly by this week's
   one-off bulk jobs. Default: every bulk job keeps within 2 days' even share and leaves 20% for the collector; Alchemy (30M CU, 15.5% used) and
   Chainstack carry the rest. An upgrade would only speed up history jobs; it isn't needed for the findings.
2. **Which tool to launch with (new, 2026-12-02 19:57 IST).** In the facts, coins launched from **Axiom** win far more than coins from pump.fun's own
   site: 2–5 SOL round amounts 91.7% (300) vs 56% (25); buying arrives within 10 s on 97% vs 72%. Your `token-launch` script uploads its own metadata, so
   its coins would look like the pump.fun-site group. The research can't launch for you; if you test live, launching through Axiom is the evidence-backed
   choice (why it works isn't known: Axiom's traders, or bots watching Axiom launches). Default until you decide: the spec below assumes Axiom.
3. **A live test, when you want one.** This repo never signs or sends transactions, and selling for real is out of scope here. Every number is
   on-chain facts about *other* deployers, or a simulation. The only way to know what *your* launches get is to launch with `token-launch`. When the
   findings are stable, this file will hold a launch spec (dev buy, sell plan, when to launch), and you decide if, when and with how much.
   Current spec (2026-12-02 20:00 IST): **launch from Axiom** (axiom.trade) with its **5.00 SOL** preset (or 4.00; 2026-12-03 00:37 IST: 4–5 SOL drew the buying more often than 3.00 in both halves, 97.3% vs 93.6% on the later half, and for one-off launchers 96% vs 88%; overlapping intervals, a lean), no bundle, small
   priority fees/tips; watch other wallets' net buying and **sell everything once it reaches ~0.8 SOL (+3 curve points)**, landing the sell **within ~1 s** of seeing it (each second later loses ~1 point of win rate, 23:44 IST), usually 2–3 s after the
   create; if it hasn't come by 5 s, sell then (the loss case, ~−3%; waiting longer didn't bring buyers on any of 10 such coins, and their devs who held lost a mean 13%). Facts behind it: Axiom round devs who sold into ≥ 3 pts within 5 s won
   99.5% (213 of 214, mean +49%); that buying came within 5 s on 96.4% of Axiom round launches. Together ≈ 96% wins (estimate), but for a launch like yours (a wallet launching once) **≈ 89–90%** with a 1–2 s reaction (2026-12-03 00:09 IST: one-off wallets got the buying on 91.2% of 57 launches; 09:10 IST: 93.2% of 59, and 90.9% of 77 for wallets not seen in the earlier half); **≈ 92% for a deployer's first coin** (42 coins, 2026-12-02 23:41 IST; was ~90% from a local-only count)
   **2026-12-03 22:12 IST (estimate, risk replay on 456 spec coins): for a launch like yours ≈ 82–88%** (later-half wallets never seen before 81.6% of 87; one-off wallets 87.5% of 56; today 90.1% of 71): drifting down, loss still capped at ~5%; wait a few more days before a live test. **2026-12-04 09:10 IST:** with the 0834 run's facts ≈ 84–88%; 12-03's lower day is not the hours it covered (same hours on earlier days 98.4%): a day or wallet-mix effect; the default stays "wait".
   (like yours; 33 coins, wide interval): most of these launches come from serial deployers. Not a promise for
   yours: bots and Axiom's traders could change, and only a live test shows it.
4. **24/7 local collecting: on hold (owner, 2026-12-02 23:28 IST).** Designed, not built. The plan:
   - A local scheduler fills the time GitHub doesn't collect: 133 h a week, ~19 h a day.
   - It hands over to GitHub runs (option B): the local run stops discovering ~5 min after a GitHub run starts and starts again ~5 min before
     GitHub stops discovering. That covers every hour of the day.
   - **Focus mode** for local runs: fast sampling only for plain SOL coins with a dev buy of 2 SOL or more, 30–60 s for the rest. Ledger on plain SOL only.
     At today's sampling, 24/7 would need 3–4× the RPC plans' credits.

   Before it can be built, you'd need to:
   - **free disk space** (`/home` was 99% full, 1.3 GB free);
   - **choose how a background job pushes** to `data`: a deploy key for this repo, or HTTPS with your `gh` login;
   - **decide on `loginctl enable-linger`** (whether to run while you're logged out);
   - keep the laptop on mains power;
   - put the RPC URLs in a private env file, e.g. `~/.config/pump-research/env` (chmod 600).

   Details are in `docs/roadmap.md` → Data collection.

## Good to know (no action)
- GitHub sometimes skips a scheduled run (the 2026-12-02 12:30 IST collect never fired). The sessions start missed runs by hand.
- `HELIUS_PROJECT_ID` is a repository variable (2026-12-02); the workflows read the secret or the variable.

## Done (newest first)
- 2026-12-02 19:20 IST: faster sampling (1 s first 2 min, 5 s plain SOL coins to 30 min, 15 s the rest); ~50% more RPC calls per run, kept within the credit budgets.
- 2026-12-02 17:05 IST: the project uses IST (reports, logs, docs, the cloud agent); stored data and run ids stay UTC on purpose.
- 2026-12-02: `HELIUS_PROJECT_ID` set (as a variable); budgets live for Helius and Alchemy.
- 2026-12-02: GitHub token with the workflow scope (`gh auth refresh`); the scheduled research agent; 3 RPC endpoints.
