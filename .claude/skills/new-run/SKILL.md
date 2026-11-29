---
name: new-run
description: After a new collector run finishes (GitHub Actions or local), refresh the data, check run health, backtest, compare with the previous report, and update FINDINGS.md and the CLAUDE.md status. Use when the owner says a run finished, asks to "update the findings", "check the new data", or "what changed".
---

# New run → findings

The mechanical steps are in `npm run refresh`; this skill adds the judgment: is the new data trustworthy, what changed, and how to write it down honestly.

## 1. Refresh
Run `npm run refresh`. It fetches the `data` branch (falls back to HTTPS when SSH isn't available), picks the full runs, prints a health table,
backtests them into a new report, and prints the new and previous report paths and which runs are new.

- **Stop and tell the owner** before interpreting anything if a run is flagged (short, websocket gaps, no coins), or if "new runs since the last refresh" is "none"
  (then there's nothing to add; say so and offer to look at something else).
- **Unfinished local runs** are listed under "Left out": mention them; don't include them.
- **Mixed coin types:** GitHub runs up to `runs/20261129-0540` hold only plain SOL coins (the all-types collector reached GitHub in commit `0253cd3`,
  2026-11-29 15:02 UTC); later GitHub runs and local runs recorded with that code hold every type.
  The "Every coin type" and feature tables therefore mix populations: note it when comparing type counts.

## 2. Compare with the previous report
Read both reports (`reports/<new>.md` and `reports/<previous>.md`). Look at, in this order:
1. **Data volume:** coins, runs, hours of the day now covered (`hour (UTC)` table). More hours covered matters more than more coins from the same hours.
2. **The goal metrics** (FINDINGS.md "How close we are to the goal"): share of launches where others' buying beat our bag; best strategy's P(profit); the hindsight ceiling
   (recompute only if the owner asks: the report doesn't print it).
3. **Strategy ranking:** is the top strategy the same? Do the top 10's 90% CIs still overlap (then there is no winner, whatever the order)?
   **The out-of-sample table is what counts:** a strategy that leads in-sample but drops on the later half is overfit. Say which ones held.
4. **Launch features:** which "others ≥ bag" gaps grew, shrank or flipped. Ignore groups under 20 coins.
5. **Real dev behaviour** and completion rate: stable, or a shift (e.g. by time of day)?

## 3. Write it down
- **FINDINGS.md:** add a dated section under "Backtest results" (date, runs, coins, report path), with what changed and what held, in short tables.
  Update "How close we are to the goal" and "Learning from deployers" when their numbers change; mark replaced numbers as superseded with the date
  instead of silently overwriting them.
- **CLAUDE.md → Status:** runs collected so far, the latest report.
- **Honesty rules** (the owner's goal is an almost-100% win rate, so these matter most):
  - never present an in-sample or perfect-hindsight number as achievable; label which is which;
  - overlapping CIs mean "no winner yet", not a ranking;
  - feature groups are correlations from other people's coins, not causes; under 20 coins is noise;
  - the model's known biases (no reaction to our sells, 15 s polling, dev buys possibly bundled) still apply: repeat them when they affect a conclusion.

## 4. Verify and report
- Run `npm run check`. It doesn't use the new data, so it must still pass; if it fails, something in the code changed: report that first.
- Tell the owner in a few lines: run health, what changed, what held, and what to look at next. Link the report and FINDINGS.md sections.
- Don't commit unless asked. If asked, `npm run check` must pass first, and the pre-commit hook must accept the commit.
