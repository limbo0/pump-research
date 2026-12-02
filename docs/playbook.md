# Playbook: how a Pump.fun deployer becomes profitable (what we know so far)

The current answer in one place, rewritten as the data grows (by `/new-run`). The history and the evidence behind each line: `FINDINGS.md`.
Every number says whether it is an **on-chain fact** (what real deployers actually got, from the ledger) or a **simulation** (our dev replayed into
recorded coins, `npm run backtest`). Facts outrank simulations; neither is a promise for the next launch. A **win** = more SOL back than the dev buy cost.

**Last updated:** 2026-12-02 19:35 IST (selling into buying, facts: `reports/early-20261202-1934.md`; ledger sweep fix: `reports/deployers-20261202-1930.md`); 19:05 IST (fast lane: `reports/20261202-1903-real.md`); 17:05 IST (exit race with every bot pair, `reports/bots-20261202-1702.md`; times are IST from here on); 10:30 UTC (exit race, `reports/bots-20261202-1023.md`); 09:25 UTC (round-amount trigger: `reports/early-20261202-0918.md`, `reports/bots-20261202-0918.md`); (early buyers: `reports/early-20261202-0842.md`; launch rules: `reports/launch-rules-20261202-0708.md`; the rest 05:10 UTC) · 6 runs (7,866 plain SOL coins of 24,401 recorded), 6 ledgers (21,880 real launches) ·
reports: `reports/deployers-20261202-0458.md` (facts), `reports/20261202-0500.md`, `-0501-real.md` and `-0501-real-2.md` (simulation, 324 plans).

## The answer so far
1. **Buy big at launch: 2.5–5 SOL.** The single strongest lever, in facts and in simulation. Real plain SOL devs who bought 2–5 SOL won **81%** of their
   closed launches (78% without a bundle in the create tx), against 42% at 0.5–2 SOL and 7% under 0.5 SOL. 68% of the top 10% of deployers buy 2–5 SOL. *(facts)*
2. **Sell within seconds, in parts, while the bots still hold.** Round 2–5 SOL devs who made their first sell within 5 s won **88–95%**; after 30 s,
   0–33%. Bots sell a median 11 s after the create; devs who sold after the first bot but before half of them won **89.0%** (326), after half of them 61.0% (all bot pairs, 2026-12-02 17:05 IST). *(facts)* The top 10% of deployers make their first sell a median **3 s** after the create and sell everything in a single sell
   only 31% of the time; unsuccessful deployers wait 24 s and dump it all at once 80% of the time. *(facts)* The best simulated plan for a copied 2–5 SOL buy is now
   **bag-relative**: sell everything at the first moment other wallets hold ≥ 2 curve points net (`mkt-all-at +2pt`, ~10 s after create): **87%** win rate,
   88% out of sample, #1 of 324 (the absolute ladder 15%/20%/25%: 78%). It also works above 5 SOL (73%) where absolute ladders fail. *(simulation)* But its
   wins are thin (12% make < 5%) and it depends on selling at the price just seen: filled ~15 s later it drops to **72%**. With every sell one poll late, plain
   "sell everything at the first poll (~9 s)" wins **84%** (out of sample 84%), at ~24 s 72%: the edge is being out within ~10 s. So it says "sell into
   the first buyers, as fast as you can", not "87% is reachable".
   **Update 2026-12-02 19:05 IST (first fast-lane run, 2 s samples):** on the same 162 coins, reacting ~2 s after the trigger instead of ~15 s lifts
   `mkt-all-at +2pt` from 87% to **95%** (92% if every sell fills 2 s late; out of sample 95%). One run so far. *(simulation)*
   Others reach +2 pts at a median **2 s** after the create; selling on a clock (3/6/10 s) does worse (86–88%), and so does capping the wait
   (90–93%). So: sell everything the moment others' buying shows up. *(simulation)*
   **Confirmed in facts (19:35 IST):** real devs whose first sell came after others had net-bought ≥ 2 pts (≈ 0.54 SOL after a 3 SOL buy) within 5 s won
   **97.4%** (609), selling all at once 97.9% (144); ≥ 10 pts 99.8% (569); below 2 pts 6–15%. *(facts)* Keep the launch's extra costs (rent, fees, tips)
   near 0.02 SOL: at 0.05–0.08 SOL the +2 pt plan falls to 87–89% and +3 pts (≈ 0.82 SOL) is the better trigger (91%). *(simulation)*
   **Does the buying come?** Independent buying of ≥ 2 pts arrived within 10 s on **94.8%** of exactly-3.00-SOL launches (172), 61% for other 2–5 SOL
   amounts. *(facts)* Together: "3.00 SOL, sell all at +2 pts" ≈ **92%** wins, small (~−3%) losses otherwise. *(estimate from two facts)*
3. **The fast buyers are mostly not the deployer's** (1,183 coins, 2026-12-02): 6% of others' early SOL is tied to the deployer per coin, 18% to serial
   operators (the same wallets in every launch of one operator's exact dev buys: 3.46 and 3.49 SOL), ~54% has no link. With all linked buyers left out,
   2–5 SOL devs won **75.7%**, round amounts **85.6%** vs 67.2%; with ≥ 10 pts of unlinked buying in 15 s, 93–98%. *(facts)* The bots that buy early
   hold a median **11 s** and lose a median 3%: sell into them within seconds. *(facts)* Don't copy the 3.46/3.49 SOL series:
   their 97–100% is an operator's own wallets.
3b. **Don't count on the bundle.** Bundling (other wallets buying inside the create tx) is rare among profitable deployers (1–3% of their launches). Where it is
   used (most launches at exactly 3–3.5 SOL), the dev wallet's "win" can hide the bundle wallets' losses: in the test coins, 2 dev-wallet wins became
   1 win and 1 loss once the bundle's own wallets were counted. *(facts; the full early-buyers run is under way)*
4. **The outcome is decided in the first ~11 seconds.** For 2–5 SOL launches without a bundle in the create tx: when other wallets bought < 10% of the curve
   by the first poll, real devs won only **53%**; when they bought ≥ 10%, **92–96%**. *(facts)* That buying can't be chosen at launch, so the open question is
   *who* those fast buyers are: bots that buy after any big dev buy (they would buy ours too) or the deployer's own wallets (we wouldn't have them).
5. **Fast buying responds to the dev buy size, from about 2.5–3 SOL.** On each deployer's *first* coin in our data (no repeat operator, no followers of
   one): other wallets bought ≥ 10% of the curve by ~11 s in 33% of first coins at 2–2.5 SOL, 58% at 2.5–3, 77% at 3–3.5, 75% at 4–4.5. First coins with
   that fast buying won **90%**, without it 46% (6 ledgers). *(facts; small groups, correlation)*
   **Buy a round amount (3.00, 4.00, 5.00 SOL).** The only launch rule that held out of sample so far (`npm run launch-rules`, 1,905 rules chosen on the
   earlier half of launches, scored on the later half): dev buy > 2 SOL in a round amount won **86.8%** of later launches (205; 83% for deployers not seen
   before), vs 72.8% for other 2–5 SOL amounts. Round 2–5 SOL launches drew fast buying 72% of the time vs 53%. *(facts; correlation, 122 deployers)*
   **It is the exact amount that triggers the bots:** with no linked buyer, exactly 3.00 SOL drew a median 14 pts of unlinked buying in 15 s and won 87%;
   2.90–2.99 SOL drew 3.5 pts and won 70%; 3.01–3.5 SOL 3.9 pts, 65%. Bots make 46% more and 60% bigger entries after a round dev buy. *(facts)*
   The other "best" rules lost ~11 points out of sample: in-sample 90%+ rules are noise. In the simulation (like for like, every sell one poll late),
   "sell immediately" wins **87.5%** of round 2–5 SOL coins vs 82.3% of other amounts. *(simulation)* This looks like a trigger: something buys fast after a big enough dev buy, whoever the deployer is. Whether it is bots that would buy ours
   too is the early-buyers question.
6. **Launch when you haven't just launched.** Deployers with no coin in the previous 60 min won 70.4% at 2–5 SOL (no bundle), those with 1+ won 79.4%:
   repeat launchers do *better*, likely because they have a following or tooling we don't. *(facts; correlation, not cause)*

**Model estimate** (`npm run launch-model`, out-of-sample AUC 0.855; its top predictions ran ~10 points high on later launches): a typical launch with
exactly 3.00 or 5.00 SOL scores ~92%, so expect ~80–88%. *(estimate)*

**Expected win rate for a deployer like us** (one launch, 2.5–5 SOL in a round amount, no bundle, fast laddered sell): about **70–80%** by the facts above (first coins of
  new deployers at 2–5 SOL: 70% overall; the established-deployer numbers are higher). Real, but not the
~100% goal. The rest of the gap is the fast-buyer question (item 4).

## Profitable deployers: what they look like (facts)
From `reports/deployers-<latest>.md` → "What successful deployers do" (deployers with ≥ 3 closed launches):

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
| copy a 2–5 SOL dev buy | mkt-all-at +2pt (sell all once others hold ≥ 2 pts) | 87.2% (86–89%); 71.8% if filled ~15 s later | 87.8%, #1 | `reports/20261202-0501-real.md` |
| same, absolute levels | ladder 15%/20%/25% | 77.8% (76–80%) | 76.2% | `reports/20261202-0414-real.md` |
| copy a > 5 SOL dev buy | mkt-all-at +2pt | 73.4% (71–76%) | 81.0%, #1 | `reports/20261202-0501-real-2.md` |
| 1 SOL dev buy on every coin | mkt-all-at +2pt | 39.5% (39–40%) | 39.2%, #1 | `reports/20261202-0500.md` |
| any plan, perfect hindsight, 1 SOL | best single sell | 46.3% (4 runs) | not achievable | – |

Sell timing alone can't reach the goal (≤ 46% even with hindsight); the launch side (buy size, timing, the fast buyers) decides it. Full catalogue: `docs/strategies.md`.

## Not yet known (and how we'll find out)
- **Answered 2026-12-02 (early-buyers, 1,183 coins):** most fast buying is **not** the deployer's: 6% of early SOL is linked per coin, 11% is one
  operators' serial wallets (exact 3.46/3.49 SOL series), ~54% has no link. Without any linked buyer, 2–5 SOL devs won 75.7%; round amounts 85.6%.
- **Why round amounts draw more fast buying** (a bot filter? the Pump UI's presets?): the bot registry (`npm run bots`) will show which bots enter
  round launches and what they buy.
- **The bots themselves**: `npm run bots` keeps a registry of wallets that buy early across unrelated deployers: what triggers them (dev-buy size),
  how fast they enter, how they exit and what they make (`reports/bots-<latest>.md`). A launch rule that reliably attracts profitable-for-us bots is the
  most promising path above ~80%.
- **Selling as fast as real devs**: our 15 s samples can't simulate a 3 s sell; the fast lane (poll new coins every 2 s) is next on the roadmap.
- **How much of the bag-relative 87% survives real execution**: it lies between 72% (sell filled one 15 s poll late) and 87% (filled at the price seen).
  The fast lane (2 s polls) or the websocket trades would measure it; until then quote the range, not the top.
- Plans and order: `docs/roadmap.md`.
