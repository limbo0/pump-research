# What the research needs from the owner

The one place to check. Kept current by every session and by the scheduled research agent (`docs/log.md` has the details of each run).
Blocking items first; everything else runs without you.

**Last updated:** 2026-12-02 19:57 IST (all times here are India Standard Time, UTC+05:30)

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
   Current spec (2026-12-02 19:57 IST): **launch from Axiom** (axiom.trade) with its **3.00 SOL** preset (4.00 / 5.00 also work), no bundle; watch others' net buying and **sell everything once it
   reaches ~0.55 SOL (+2 curve points; ~0.8 SOL if your tx costs are above ~0.05 SOL)**, usually 2–3 s after the create; keep priority fees/tips small.
   Real devs who sold after ≥ 2 pts of buying within 5 s: 97.4% wins (609, facts); independent buying of that size came within 10 s on 94.8% of
   3.00 SOL launches (facts); together ≈ 92% wins (estimate; simulation of the exact rule 91–95%). If buying hasn't come by ~10 s, sell anyway:
   that is the loss case, ~−3%. Not yet a promise for yours: bots could adapt (see `docs/roadmap.md` → Game plan).

## Good to know (no action)
- GitHub sometimes skips a scheduled run (the 2026-12-02 12:30 IST collect never fired). The sessions start missed runs by hand.
- `HELIUS_PROJECT_ID` is a repository variable (2026-12-02); the workflows read the secret or the variable.

## Done (newest first)
- 2026-12-02 19:20 IST: faster sampling (1 s first 2 min, 5 s plain SOL coins to 30 min, 15 s the rest); ~50% more RPC calls per run, kept within the credit budgets.
- 2026-12-02 17:05 IST: the project uses IST (reports, logs, docs, the cloud agent); stored data and run ids stay UTC on purpose.
- 2026-12-02: `HELIUS_PROJECT_ID` set (as a variable); budgets live for Helius and Alchemy.
- 2026-12-02: GitHub token with the workflow scope (`gh auth refresh`); the scheduled research agent; 3 RPC endpoints.
