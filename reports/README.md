# Reports: what each type is

Each folder holds one type of report. File names are the time the report was written, in IST (`20261202-2050.md` = 2 Dec 2026, 20:50 IST);
the newest is the last one by name. Reports written before 2026-12-02 17:00 IST used UTC in their file names and titles.
Every report opens with a line naming its type and what it's based on.

**What a report is based on matters most:**
- **on-chain facts:** what real deployers did and got, read from their own transactions. True as recorded, and about *other people's* coins.
- **simulation:** what *our* dev would have got with a sell plan, replayed on recorded price samples. It assumes other traders don't react to our sells.
- **estimate:** a number computed from facts (a model, or two fact rates multiplied). Not observed directly.

A live launch is the only test of our own result.

Read them in this order:

| folder | type | based on | answers | written by |
|---|---|---|---|---|
| [`plan/`](plan/) | **Launch plan (start here)** | facts + estimate | Does the current launch spec still work? It checks two things: does the buying come, and did devs who sold into it win? Also the combined estimate, plus per-day and later-half rows (drift), and the factor register (every pre-launch factor re-scored each run; `docs/win-factors.md`). | `npm run plan` (in `refresh`) |
| [`deployers/`](deployers/) | Real devs' wins and losses | facts | Win rate of closed launches by coin type, dev-buy size, bundle and launch feature; how winners traded vs losers; deployers who are net positive; data quality. | `npm run deployers` (in `refresh`) |
| [`launch-rules/`](launch-rules/) | Launch rules | facts | Which launch choices (dev buy, round amount, launch tool, …) hold up: each is picked on the earlier half of launches and scored on the later half and on new deployers. | `npm run launch-rules` (in `refresh`) |
| [`launch-model/`](launch-model/) | Launch model | estimate | P(win) for each candidate launch (dev buy, tool, …) from a model fitted on the facts, with its accuracy on later launches. | `npm run launch-model` (in `refresh`) |
| [`early/`](early/) | Early buyers | facts | Who bought in a coin's first seconds (linked to the dev or not, serial operators). Does buying arrive, and how did devs who sold into it do? | `npm run early-report` (in `refresh`) |
| [`bots/`](bots/) | Early-buying bots | facts | Wallets that buy early across unrelated deployers: who they are, when they enter and exit, their profit, and the game between the dev's first sell and theirs. | `npm run bots` (in `refresh`) |
| [`shadow/`](shadow/) | Shadow mode (our trigger, live) | facts about our own view; send times assumed | How late we see a spec launch's buying live, when our trigger would fire, and (joined with the early-buyers facts) whether it agreed and what a sell landing a little later would sell into. Nothing is sent. | `npm run shadow` (live, read-only) then `npm run shadow-report` |
| [`backtest/`](backtest/) | Sell-strategy backtest | **simulation** | How each of our sell plans (344 strategies) would have done on the recorded coins, with out-of-sample checks. | `npm run backtest` (in `refresh`) |

**Backtest file names:**
- `<time>.md`: a 1 SOL dev buy on every coin.
- `<time>-real.md`: like for like, where our dev buys what each coin's real dev bought.
- Other suffixes name the filter used, e.g. `-real-round-delay1` = round dev buys, sells filled one poll late.

How the numbers move over time is in [`FINDINGS.md`](../FINDINGS.md); the current answer is in [`docs/playbook.md`](../docs/playbook.md).
