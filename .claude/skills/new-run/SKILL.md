---
name: new-run
description: After a new collector run finishes (GitHub Actions or local), refresh the data, check run health, backtest, build the real-dev report from the on-chain ledgers, compare with the previous reports, and update FINDINGS.md and the CLAUDE.md status. Use when the owner says a run finished, asks to "update the findings", "check the new data", or "what changed".
---

# New run → findings

The mechanical steps are in `npm run refresh`; this skill adds the judgment: is the new data trustworthy, what changed, and how to write it down honestly.

## 1. Refresh
Run `npm run refresh`. It fetches the `data` branch (falls back to HTTPS when SSH isn't available), picks the full runs, prints a health table,
backtests them into a new report (simulation), builds the real-dev report from the ledgers (facts), and prints the new and previous report paths and which runs are new.

- **Ledgers lag the runs:** the `ledger` workflow starts when `collect` finishes and takes a while. If the newest run has no ledger yet
  (`data/ledgers/<run id>.json.gz` missing), say so: the real-dev numbers then cover only older runs. Don't run `npm run ledger` yourself (it needs the owner's RPC key).

- **Stop and tell the owner** before interpreting anything if a run is flagged (short, websocket gaps, no coins), or if "new runs since the last refresh" is "none"
  (then there's nothing to add; say so and offer to look at something else).
- **Unfinished local runs** are listed under "Left out": mention them; don't include them.
- **Mixed coin types:** GitHub runs up to `runs/20261129-0540` hold only plain SOL coins (the all-types collector reached GitHub in commit `0253cd3`,
  2026-11-29 15:02 UTC); later GitHub runs and local runs recorded with that code hold every type.
  The "Every coin type" and feature tables therefore mix populations: note it when comparing type counts.

## 2. Compare with the previous report
Read both reports (`reports/<type>/<new>.md` and the previous one in the same folder; `refresh` prints both paths, and `reports/README.md` says what each type is). Look at, in this order:
1. **Data volume:** coins, runs, hours of the day now covered (`hour (IST)` table; reports before 2026-12-02 17:00 IST used UTC bands, 5:30 apart). More hours covered matters more than more coins from the same hours.
2. **The goal metrics** (FINDINGS.md "How close we are to the goal"): share of launches where others' buying beat our bag; best strategy's P(profit); the hindsight ceiling
   (recompute only if the owner asks: the report doesn't print it).
3. **Strategy ranking:** is the top strategy the same? Do the top 10's 90% CIs still overlap (then there is no winner, whatever the order)?
   **The out-of-sample table is what counts:** a strategy that leads in-sample but drops on the later half is overfit. Say which ones held.
4. **Launch features:** which "others ≥ bag" gaps grew, shrank or flipped. Ignore groups under 20 coins. Only the **known at launch** features
   (`ticker used in the previous 60 min`, `deployer's coins in the previous 60 min`, dev buy, name/ticker, hour) can become launch rules; the ones marked
   *hindsight* count later coins (copycats of a coin that pumped) and only describe.
4b. **Like for like** (since 2026-11-30): run `npm run backtest -- <the full runs> --dev-buy real --min-dev-sol 2 --max-dev-sol 5` (→ `reports/backtest/<ts>-real.md`)
   and compare the top by P(profit) and its out-of-sample row with the previous `-real` report and FINDINGS.md → "Like for like".
   **Fast-lane runs separately** (2026-12-02 on: run files with `fastSec`; 1–2 s samples): `npm run backtest -- <only the fast-lane runs> --dev-buy real
   --min-dev-sol 2 --max-dev-sol 5 --launch-cost 0.02` (0.02 SOL = real devs' median cost outside the trades). Mixing them with 15 s runs makes "one poll
   late" mean 2 s in some coins and 15 s in others: don't compare across the two. Track `mkt-all-at +2pt` / `+3pt` there (FINDINGS → Fast lane) and the
   early report's "Selling into buying" and "Does the buying come?" tables (facts) as the plan's two halves.
4c. **Launch tool** (2026-12-02): the launch-rules / deployers "launch tool" rows (Axiom = `j7m.io` vs the pump.fun site = `ipfs.io`). Axiom round
   2–5 SOL launches won 91.7% vs 56% from the site: say whether that gap holds with the new data (FINDINGS → The launch tool). `npm run metadata`
   (HTTPS only, ~3 min, cached) refreshes the socials if you need them.
4d. **The plan report** (`reports/plan/<ts>.md`, refresh writes it): the current launch spec scored on facts. Its later-half and per-day rows are the
   drift check of the whole strategy: if "the buying comes" or "devs who did it: won" drops on a new day, say so first in FINDINGS and owner-needs.
   Start with its **"Drift check"** table (latest IST day vs earlier days, binomial chance): "low: watch" on "wallets new that day" matters most (check the "first coin only" row: if only "each one's coins" is low, it is likely one wallet launching many dead coins, as on 2026-12-04), since
   our launch is a new wallet; "low" only there while "wallets seen on earlier days" is ok means the dip is the wallets launching, not the market.
   A "low" on two days in a row on the new-wallet row → set the owner-needs default to "wait" with the numbers.
   Then the "forward test" rows (coins created after the spec was fixed): quote them first once they hold ~100 coins; they are out of sample by construction.
   Then the bots report's "The spec" table: the bots' total return on the spec by day. Two days below about −2% in a row means buying the spec stops
   paying the bots, the first sign they may adapt; say so in FINDINGS and owner-needs.
5. **Real dev behaviour** and completion rate: stable, or a shift (e.g. by time of day)?
6. **Real devs' wins and losses** (`reports/deployers/<new>.md`, on-chain facts): win rate of closed launches by coin type, how winners traded vs losers
   (first sell, dev buy, sells), win rate by launch feature, successful deployers (net positive over ≥ 3 closed launches) and what they have in common.
   Check its **Data quality** section first: the formula check must show 0 above 0 where closes are recorded (older txs: the largest gap no more than ~0.003 SOL,
   the rent of a few closed accounts), and unresolved launches should be few (33 of 13,018 on 2026-12-01). Open launches are not losses.
   Then the **Plain SOL: dev buy size and bundles** table: the real win rate by buy size with and without co-buyers in the create tx (a bundle).
   Compare it with the like-for-like simulation (step 4b): where they disagree, the facts win; quote the no-co-buyers rate as the achievable-side number.
   Then **launch rules** (`reports/launch-rules/<new>.md`, facts): which rules held on the later half (and for deployers not seen in the earlier half).
   Only out-of-sample rates count; a rule that holds across several reports counts more than one that tops one report.
7. **Early buyers** (`reports/early/<new>.md`, on-chain facts; only if `data/early` exists: `npm run early-buyers` is run by the owner's decision, never by you
   on full runs): check Coverage first (coins covered for fewer seconds than the window, share of early SOL whose buyers were checked). Then: the share of
   early buying that is linked, the real devs' win rate for launches with **no linked early buyer** (the number closest to what we could achieve) and by
   unlinked buying, the bundles' whole result vs the dev wallets' alone, and repeat early buyers across unrelated deployers (likely bots that would buy
   ours too). "No link found" is not proof of independence: say so whenever you quote it.

## 3. Write it down
- **docs/playbook.md** (the current answer to "how does a deployer become profitable"): rewrite the numbers, the "Profitable deployers" table (from the
  deployers report's "What successful deployers do"), the named examples, the strategy table and "Not yet known"; set "Last updated". Keep every number
  labelled fact or simulation. If a finding changed the answer (e.g. the early-buyers result), change "The answer so far", not only the numbers.
- **FINDINGS.md:** add a dated section under "Backtest results" (date, runs, coins, report path), with what changed and what held, in short tables.
  Real-dev numbers go under "Real devs: wins and losses (on-chain facts)", with the deployers report path and how many launches are still open.
  Update "How close we are to the goal" and "Learning from deployers" when their numbers change; mark replaced numbers as superseded with the date
  instead of silently overwriting them.
- **CLAUDE.md → Status:** runs collected so far, the latest report.
- **Honesty rules** (the owner's goal is an almost-100% win rate, so these matter most):
  - never present an in-sample or perfect-hindsight number as achievable; label which is which;
  - keep facts and simulation apart: real-dev outcomes come from the ledger (facts); strategy results are a simulation; say which a number is;
  - overlapping CIs mean "no winner yet", not a ranking;
  - feature groups are correlations from other people's coins, not causes; under 20 coins is noise;
  - the model's known biases (no reaction to our sells, 15 s polling, dev buys possibly bundled) still apply: repeat them when they affect a conclusion;
  - one run can mislead: P(profit) of the same plan ranged 29–45% between runs (2026-11-30). Compare per run before calling a change.

## 4. Verify and report
- Run `npm run check`. It doesn't use the new data, so it must still pass; if it fails, something in the code changed: report that first.
- Tell the owner in a few lines: run health, what changed, what held, and what to look at next. Link the report and FINDINGS.md sections.
- Don't commit unless asked. If asked, `npm run check` must pass first, and the pre-commit hook must accept the commit.
