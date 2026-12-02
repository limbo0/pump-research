# Playbook: how a Pump.fun deployer becomes profitable (what we know so far)

The current answer in one place, rewritten as the data grows (by `/new-run`). The history and the evidence behind each line: `FINDINGS.md`.
Every number says whether it is an **on-chain fact** (what real deployers actually got, from the ledger) or a **simulation** (our dev replayed into
recorded coins, `npm run backtest`). Facts outrank simulations; neither is a promise for the next launch. A **win** = more SOL back than the dev buy cost.

**Last updated:** 2026-12-02 · 6 runs (7,866 plain SOL coins of 24,401 recorded), 5 ledgers (17,003 real launches) ·
reports: `reports/deployers-20261202-0443.md` (facts), `reports/20261202-0413.md` and `-0414-real.md` (simulation).

## The answer so far
1. **Buy big at launch: 2.5–5 SOL.** The single strongest lever, in facts and in simulation. Real plain SOL devs who bought 2–5 SOL won **82%** of their
   closed launches (78% without a bundle in the create tx), against 43% at 0.5–2 SOL and 7% under 0.5 SOL. 70% of the top 10% of deployers buy 2–5 SOL. *(facts)*
2. **Sell within seconds, in parts.** The top 10% of deployers make their first sell a median **3 s** after the create and sell everything in a single sell
   only 31% of the time; unsuccessful deployers wait 23 s and dump it all at once 81% of the time. *(facts)* The best simulated plan for a copied 2–5 SOL buy is
   a 3-step ladder: sell a third at 15%, 20% and 25% curve progress: **78%** win rate, 76% out of sample, #1 of 281 plans. *(simulation)*
3. **Don't count on the bundle.** Bundling (other wallets buying inside the create tx) is rare among profitable deployers (1–3% of their launches). Where it is
   used (most launches at exactly 3–3.5 SOL), the dev wallet's "win" can hide the bundle wallets' losses: in the test coins, 2 dev-wallet wins became
   1 win and 1 loss once the bundle's own wallets were counted. *(facts; the full early-buyers run is under way)*
4. **The outcome is decided in the first ~11 seconds.** For 2–5 SOL launches without a bundle in the create tx: when other wallets bought < 10% of the curve
   by the first poll, real devs won only **55%**; when they bought ≥ 10%, **91–96%**. *(facts)* That buying can't be chosen at launch, so the open question is
   *who* those fast buyers are: bots that buy after any big dev buy (they would buy ours too) or the deployer's own wallets (we wouldn't have them).
5. **Fast buying responds to the dev buy size, from about 2.5–3 SOL.** On each deployer's *first* coin in our data (no repeat operator, no followers of
   one): other wallets bought ≥ 10% of the curve by ~11 s in 33% of first coins at 2–2.5 SOL, 58% at 2.5–3, 77% at 3–3.5, 75% at 4–4.5. First coins with
   that fast buying won **88%**, without it 50%. Round amounts (exactly 3.00, 4.00, 5.00 SOL) did better than odd ones (77% vs 68%). *(facts; small groups,
   correlation)* This looks like a trigger: something buys fast after a big enough dev buy, whoever the deployer is. Whether it is bots that would buy ours
   too is the early-buyers question.
6. **Launch when you haven't just launched.** Deployers with no coin in the previous 60 min won 72.8% at 2–5 SOL (no bundle), those with 1+ won 80.2%:
   repeat launchers do *better*, likely because they have a following or tooling we don't. *(facts; correlation, not cause)*

**Expected win rate for a deployer like us** (one launch, 2.5–5 SOL, no bundle, fast laddered sell): about **70–80%** by the facts above (first coins of
  new deployers at 2–5 SOL: 70% overall; the established-deployer numbers are higher). Real, but not the
~100% goal. The rest of the gap is the fast-buyer question (item 4).

## Profitable deployers: what they look like (facts)
From `reports/deployers-<latest>.md` → "What successful deployers do" (deployers with ≥ 3 closed launches):

| | successful (net > 0) | not successful | top 10% by net SOL |
|---|---|---|---|
| deployers / launches | 272 / 2,989 | 447 / 6,574 | 72 / 1,030 |
| win rate | 68.5% | 31.9% | 82.4% |
| median dev buy | 1.00 SOL | 0.15 SOL | 3.24 SOL |
| dev buy 2–5 SOL | 36% | 3% | 70% |
| median first sell | 8 s | 23 s | 3 s |
| sold all in one sell | 54% | 81% | 31% |
| bundle in the create tx | 1.2% | 0% | 3.1% |
| median result per SOL spent | +0.20 | −0.16 | +0.26 |

**Named examples** (addresses shortened; full lists in the report): `AufH…JC6u` 63 wins / 1 loss at 3.0 SOL, first sell 2 s; `time…Lsyn` 31 / 0 at 5.0 SOL, 4 s;
`5FqU…y17z` 44 / 6 at ~7 SOL, +183 SOL. They launch many coins at a fixed size and sell within seconds.

**A different game: instant migration.** `FcSC…4G58` bought the *entire* curve in the create tx (793.1M tokens for ~85 SOL), so the coin migrated to the
PumpSwap AMM at once, then sold there in dozens of pieces: +615, +1,380 and +1,434 SOL on its 3 coins. *(facts; 3 launches: a lead, not a finding; needs
~85 SOL per launch, and it happens after migration, outside our sell-before-migration scenario.)*

## Strategies: which sell plans work (simulation)
| scenario | best plan by win rate | win rate | out of sample | report |
|---|---|---|---|---|
| copy a 2–5 SOL dev buy | ladder 15%/20%/25% | 77.8% (76–80%) | 76.2%, #1 | `reports/20261202-0414-real.md` |
| 1 SOL dev buy on every coin | all-at 10% (sell all at 10% progress) | 31.4% | 31.3% | `reports/20261202-0413.md` |
| any plan, perfect hindsight, 1 SOL | best single sell | 46.3% (4 runs) | not achievable | – |

Sell timing alone can't reach the goal (≤ 46% even with hindsight); the launch side (buy size, timing, the fast buyers) decides it. Full catalogue: `docs/strategies.md`.

## Not yet known (and how we'll find out)
- **Who the fast buyers are**: the `early-buyers` run (all 2–5 SOL coins, started 2026-12-02) labels each early buyer linked to the deployer or not. If most
  fast buying is unlinked bots, the ~78% is achievable for us and the "≥ 10 points by 11 s" group shows what to aim for; if it is bundles, it isn't.
- **The bots themselves**: `npm run bots` keeps a registry of wallets that buy early across unrelated deployers: what triggers them (dev-buy size),
  how fast they enter, how they exit and what they make (`reports/bots-<latest>.md`). A launch rule that reliably attracts profitable-for-us bots is the
  most promising path above ~80%.
- **Selling as fast as real devs**: our 15 s samples can't simulate a 3 s sell; the fast lane (poll new coins every 2 s) is next on the roadmap.
- **Levels relative to the bag**: today's ladder uses absolute curve levels, so it fails above 5 SOL (real devs win 77% there, the ladder simulates far less).
- Plans and order: `docs/roadmap.md`.
