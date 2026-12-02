# Strategies

How a dev sell strategy is tested, and the 344 strategies in the registry today. Source of truth: `src/strategies/` (`basic.ts` building blocks,
`index.ts` families and parameter grids). Results: `FINDINGS.md`. How to add one: `CLAUDE.md` → Adding a strategy.

## What a strategy is
Our dev buys 1 SOL at launch (`--dev-buy`). At every recorded poll (~15 s) of a real coin, the strategy sees a `TickState`
(`src/strategies/types.ts`): time since launch, curve progress with our bag in it, **market** (other traders' net buying only), their peaks,
market cap, tokens held, SOL received so far, and an exact `quote(tokens)` for selling now. It returns how many tokens to **hold**; the engine sells the rest.
Everything must be sold before migration (at the last pre-completion sample) or at the end of the recorded window.

Strategies are stateless and combine with `allOf(...)`, which holds the minimum any part wants, i.e. obeys whichever part wants to sell most.
Trailing stops use `market`/`peakMarket`, so our own sells don't trigger them.

Model limits that apply to every result: other traders don't react to our sells (optimistic for selling in parts or late), prices are seen only every ~15 s,
and the recorded market still contains other traders' reaction to the *original* dev's sells (pessimistic for holding). See FINDINGS.md → Model checks.

## Building blocks (`basic.ts`)
| Block | Does |
|---|---|
| `sellAtOnce` / `holdToEnd` | Sell on the first tick / never sell (the engine sells at the end) |
| `ladder(levels, weights)` | Sell parts as curve progress reaches each level (equal parts, or weighted) |
| `mcapLadder(mcaps)` | The same on market cap in SOL |
| `trailing(arm, drop)` | Once market progress reaches `arm`, sell all when it falls `drop` points below its peak |
| `stopLoss(ratio)` | Sell all if the remaining bag is worth less than `ratio` × its cost |
| `timeSlices(n, everyMin)` | Sell 1/n every `everyMin` minutes |
| `deadline(min)` | Sell everything `min` minutes after launch |
| `recoverCost(at)` | At progress `at`, sell just enough to get the dev buy back |
| `marketLadder(levels)` | Bag-relative: sell equal parts as **others'** net buying (`peakMarket`) reaches each level in curve points; independent of our bag size |
| `multipleLadder(multiples)` | Bag-relative: sell equal parts when the whole bag would fetch each multiple of its cost |
| `secSlices(secs)` | Sell equal parts at fixed seconds after the create (into the bot wave) |
| `secDeadline(sec)` | Sell everything `sec` seconds after the create (a cap for bag-relative plans) |

## Families (344 strategies)
Best mean SOL back per 1 SOL with a 1 SOL dev buy (simulation): on 6 runs (7,866 coins, `reports/backtest/20261202-0413.md`, 2026-12-02) and on 4 runs (4,548 coins,
`reports/backtest/20261130-1949.md`). The top plans are within ~0.01 of each other and their 90% intervals overlap, so this is not a ranking: see FINDINGS.md for the
out-of-sample checks. (The 806-coin leader of 2026-11-29, trail arm 20% drop 5pt at 1.331, was overfit: 1.204 on 4 runs.)
**Best by P(profit)** (the goal metric) on 6 runs, since 2026-12-02 the bag-relative `mkt-all-at +2pt`: 39.5% (out of sample 39.2%) with a 1 SOL buy;
**87.2%** (out of sample 87.8%, #1) like for like on 2–5 SOL dev buys (was `ladder 15%/20%/25%` 77.8%); 73.4% on > 5 SOL buys. Thin margins and very
sensitive to fill timing (2–5 SOL: 71.8% if filled one poll later): FINDINGS.md → Bag-relative sell levels. Which plans real profitable deployers use (facts): `docs/playbook.md`.

| Family | Count | What it does | Best, 7,866 coins (6 runs) | Best, 4,548 coins (4 runs) |
|---|---|---|---|---|
| baseline | 2 | Sell immediately (0.978) or hold to the end | hold-to-end 1.151 | hold-to-end 1.137 |
| single-target | 12 | Sell the whole bag the first time progress reaches p (10–95%) | all-at 10% 1.264 | all-at 10% 1.268 |
| ladder | 74 | Equal parts at progress levels (start 10–60%, step 5–20 pts, 2–5 parts) | ladder 10%/15% 1.263 | ladder 10%/15% 1.267 |
| ladder-weighted | 24 | Ladders that sell more early (3:2:1) or late (1:2:3) | ladder 10%/20%/30% w=3:2:1 1.261 | ladder 10%/20%/30% w=3:2:1 1.265 |
| trailing | 20 | Trailing stop: arm at 5–50% market progress, drop 2–20 pts | trail arm 5% drop 2pt 1.224 | trail arm 5% drop 2pt 1.215 |
| ladder+trailing | 44 | A ladder plus a trailing stop for the rest | ladder 50%/60%/70% + trail arm 10% drop 5pt 1.268 | ladder 50%/60%/70% + trail arm 10% drop 5pt 1.272 |
| time | 12 | 1/n of the bag every m minutes (n 2–6, m 1–10) | time 2×1min 1.225 | time 2×1min 1.222 |
| ladder+deadline | 44 | A ladder, with the rest sold at 5–60 min | ladder 20%/30%/40% + deadline 60min 1.256 | ladder 30%/40%/50% + deadline 60min 1.262 |
| deadline | 7 | Sell everything at 1–60 min | deadline 1min 1.238 | deadline 1min 1.234 |
| free-ride | 16 | Recover the dev buy at 15–40%, ride the rest (trailing stop or ladder) | recover-cost at 15% + ladder 50%/70%/90% 1.245 | recover-cost at 15% + ladder 50%/70%/90% 1.245 |
| mcap-ladder | 4 | Ladders on market cap (40–360 SOL; start ≈ 28, completion ≈ 411) | mcap-ladder 40/60/80/100 SOL 1.253 | mcap-ladder 40/60/80/100 SOL 1.260 |
| ladder+stop-loss | 22 | A ladder plus a stop-loss at 50% or 80% of cost | ladder 20%/30%/40% + stop-loss 50% 1.256 | ladder 30%/40%/50% + stop-loss 50% 1.262 |
| mkt-single | 7 | Sell all once others' net buying reaches +2, +3, +5 … +30 pts (bag-relative; added 2026-12-02) | mkt-all-at +5pt 1.264 | – |
| mkt-ladder | 27 | Equal parts at others' net buying levels (start +2/+5/+10 pts, step 2–10, 2–4 parts) | mkt-ladder +5pt/+7pt 1.264 | – |
| value-ladder | 10 | Equal parts when the whole bag is worth 1.1×–3× its cost | value-all-at 1.1x 1.263 | – |
| seconds | 19 | Equal parts at fixed seconds (3–30 s), or `mkt-*` with a deadline of 10–30 s (added 2026-12-02 19:25 IST; needs fast-lane samples) | – | – |

**Seconds family on the first fast-lane run** (simulation, 162 coins, 2–5 SOL like for like, 2026-12-02 19:25 IST): fixed-time slices 86–88%, `mkt-all-at +2pt`
capped at 10/20/30 s 90–93%, `mkt-all-at +2pt` uncapped **95.1%**. Trigger on others' buying, not on the clock: FINDINGS.md → Fast lane.

Strategy ideas not built yet are in `docs/roadmap.md`.
