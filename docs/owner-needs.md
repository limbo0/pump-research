# What the research needs from the owner

The one place to check. Kept current by every session and by the scheduled research agent (`docs/log.md` has the details of each run).
Blocking items first; everything else runs without you.

**Last updated:** 2026-12-02 10:30 UTC

## Blocking
Nothing. The research runs on its own: collector, ledger, early-buyers and bots jobs on GitHub Actions; the research agent twice a day (03:30 and
16:00 UTC); local sessions when you open one.

## Decisions only you can make (not blocking; the default holds until you say otherwise)
1. **Helius plan.** Free plan: 1,000,000 credits a month; 42% was used in the first 4 days of the cycle (to 2026-12-29), mostly by this week's
   one-off bulk jobs. Default: every bulk job keeps within 2 days' even share and leaves 20% for the collector; Alchemy (30M CU, 15.5% used) and
   Chainstack carry the rest. An upgrade would only speed up history jobs; it isn't needed for the findings.
2. **A live test, when you want one.** This repo never signs or sends transactions, and selling for real is out of scope here. Every number is
   on-chain facts about *other* deployers, or a simulation. The only way to know what *your* launches get is to launch with `token-launch`. When the
   findings are stable, this file will hold a launch spec (dev buy, sell plan, when to launch), and you decide if, when and with how much.
   Current spec (2026-12-02, facts): dev buy **exactly 3.00 SOL** (or 5.00), no bundle, sell in parts within ~5–10 s. Real devs who did that: 85–95%
   wins. Not yet a promise for yours: bots could adapt (see `docs/roadmap.md` → Game plan).

## Good to know (no action)
- GitHub sometimes skips a scheduled run (the 2026-12-02 07:00 collect never fired). The sessions start missed runs by hand.
- `HELIUS_PROJECT_ID` is a repository variable (2026-12-02); the workflows read the secret or the variable.

## Done (newest first)
- 2026-12-02: `HELIUS_PROJECT_ID` set (as a variable); budgets live for Helius and Alchemy.
- 2026-12-02: GitHub token with the workflow scope (`gh auth refresh`); the scheduled research agent; 3 RPC endpoints.
