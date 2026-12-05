# Commands: what each does, when to use it, in what order

Everything here is read-only on Solana: no command signs or sends a transaction.
Commands marked **RPC** call mainnet and use `SOLANA_RPC_URL` from your shell (never paste the URL into chat or files). **Several endpoints:** also set
`SOLANA_RPC_URL_2`, `SOLANA_RPC_URL_3`, … (or put several URLs in `SOLANA_RPC_URL`, comma-separated): every command then shares its requests across
all of them (faster endpoints get more; a rate-limited or failing one is skipped until it recovers), and the collector listens on every websocket at once. Commands marked **offline** need no network.
Pass options after `--`, e.g. `npm run backtest -- --dev-buy 2`.

## Quick order

| When | Run, in this order |
|---|---|
| Once, after cloning | `npm ci` → `git config core.hooksPath .githooks` → `npm run check` |
| A GitHub run finished (the usual case) | `/new-run` in Claude Code (or by hand: `npm run refresh`, then read the reports) |
| GitHub Actions isn't running (between scheduled runs, or Actions is down/failing) | `npm run local` (does both workflows' jobs on your computer) → `/new-run` |
| Only the ledger part (e.g. the `ledger` workflow failed) | `npm run local -- ledger` → `/new-run` |
| Before every commit | `npm run check` |
| You changed results on purpose (strategy, feature, parser) | `npm run check` → review the diff → `npm run check -- --update` → commit with the new `test/expected/` files |
| You suspect the Pump fee or curve math changed | `npm run curve` |

## The data flow

```
GitHub Actions: collect ──► runs/<id>.json.gz ──► (triggers) ledger ──► ledgers/<id>.json.gz      (both on the `data` branch)
your terminal:  npm run collect ──► data/<start>.json ──► npm run push-data ──► runs/local-<id>.json.gz

npm run fetch-data   data branch ──► ./data/*.json.gz and ./data/ledgers/*.json.gz
npm run backtest     ./data runs ──► reports/backtest/<ts>.md            (SIMULATION of our strategies)
npm run deployers    ./data/ledgers + runs ──► reports/deployers/<ts>.md, data/deployers.json   (ON-CHAIN FACTS about real devs)
npm run launch-rules ./data/ledgers + runs ──► reports/launch-rules/<ts>.md   (ON-CHAIN FACTS: launch choices scored out of sample)
npm run launch-model ./data/ledgers + runs ──► reports/launch-model/<ts>.md   (MODEL ESTIMATE: P(win | launch choices), checked out of sample)
npm run early-buyers runs ──► data/early/<id>.json ──► push-data ──► early/<id>.json.gz   (by hand or the manual workflow: RPC-heavy)
npm run early-report ./data/early + ledgers ──► reports/early/<ts>.md   (ON-CHAIN FACTS: who bought in the first seconds)
npm run bots         ./data/early ──► data/bots/bots.json ──► reports/bots/<ts>.md   (ON-CHAIN FACTS: bots' entries, exits, P&L)
npm run refresh      fetch-data + health check + backtest + deployers + launch-rules (+ early-report and bots if early data exists), in one go
```

## Running the GitHub jobs on your computer: `npm run local`

When GitHub Actions isn't running (between the scheduled runs, Actions down or failing, or you want more data), one command does the same jobs
on your computer, in the same order, and puts the results on the same `data` branch:

| Command | Does (in order) | Takes |
|---|---|---|
| `npm run local` | collect → push the run → fetch → ledger → push the ledgers (both workflows) | ~5 h + the ledger |
| `npm run local -- collect` | collect → push the run (the `collect` workflow) | ~5 h |
| `npm run local -- ledger` | fetch → ledger → push the ledgers (the `ledger` workflow) | minutes to an hour |

**Before it starts**, it checks and prints: the RPC host (warns if `SOLANA_RPC_URL` isn't set: the public RPC drops coins and throttles the ledger),
whether a GitHub `collect` or `ledger` run is going on right now (via `gh`; overlapping is safe: duplicate coins are dropped and ledgers merge per coin,
it is just double work), and whether it can push to the `data` branch (your SSH key loaded). If it can't push, it stops before
recording for 5 hours; load your key (`ssh-add`) or pass `--no-push` and run `npm run push-data` later.

**While it runs:** keep the terminal open and the computer on power. The collector runs under `systemd-inhibit`, so the computer doesn't go to sleep
(closing a laptop lid may still suspend it, depending on your system settings).
**Ctrl-C once** stops collecting early: the run is saved as finished and the next steps (push, ledger) still run. A run stopped with less than 30 minutes
of discovery counts as a test run and isn't pushed or used. **Ctrl-C twice** aborts everything.

**Options:** `--collect-min 180`, `--follow-min 120` (same defaults as GitHub), `--no-push` (keep everything in `./data`),
`--ledger-args="--limit 50"` (extra options for `npm run ledger`; write it with `=`, since the value starts with `--`).

**Afterwards:** `/new-run` in Claude Code (or `npm run refresh`) builds the reports and updates `FINDINGS.md`, exactly as after a GitHub run.
Your run is stored as `runs/local-YYYYMMDD-HHMM.json.gz`; the GitHub `ledger` workflow also picks it up on its next run.

Example, a shorter 2 h + 1 h run in the evening: `npm run local -- --collect-min 120 --follow-min 60`.

## Every command

### `npm run refresh` (RPC-free, needs network for git): after a run finished
**Does:** fetches the `data` branch, picks the full runs (finished, ≥ 30 min of discovery), prints a health table (websocket gaps, short runs, no coins),
backtests them → `reports/backtest/<ts>.md`, builds the real-dev report if ledgers exist → `reports/deployers/<ts>.md`, and names the previous reports to compare with.
**When:** each time a collect run finishes (GitHub or local). `/new-run` runs it for you and then updates `FINDINGS.md`.
**Options:** `--no-fetch` (use what is already in `./data`), `--min-collect 30` (minimum discovery minutes for a run to count as full).

### `/new-run` (Claude Code skill)
**Does:** `npm run refresh`, then checks run health, compares the new reports with the previous ones, and writes what changed into `FINDINGS.md` and the CLAUDE.md status,
keeping facts (ledger) and simulation (backtest) apart.
**When:** after every finished run, ideally once the `ledger` workflow has also run for it (it starts automatically when `collect` completes).

### `npm run fetch-data` (offline on Solana, uses git): get the shared data
**Does:** copies every run file (`runs/*.json.gz`) and ledger (`ledgers/*.json.gz`) from the `data` branch into `./data` and `./data/ledgers`.
Uses your SSH remote, falls back to public HTTPS. Never writes to the branch.
**When:** before a manual `backtest`, `ledger` or `deployers` run. (`refresh` already does it.)

### `npm run local` (RPC + git): the GitHub jobs on your computer
See the section above. The commands below are its building blocks; use them on their own when you need one step.

### `npm run collect` (RPC): record new coins yourself
**Does:** watches mainnet for every new Pump coin (websocket), then polls each coin's curve and its dev's balance every second for its first 2 minutes (the fast lane), plain SOL coins every 5 s until they are 30 minutes old (the plain lane), and every 15 s after that. It keeps within each provider's credit share (Helius/Alchemy usage, like the bulk jobs). Writes `data/<start>.json`
(snapshot every 60 s, and on Ctrl-C).
**When:** to add data between the scheduled GitHub runs (IST: Mon 08:00, Tue 09:00, Wed 12:30, Thu 16:00, Fri 19:30, Sat 23:00, Mon 02:30; each ~5 h).
Keep the machine awake for the whole run (`npm run local -- collect` does that for you, and pushes). Ctrl-C saves the run as finished.
**Options:** `--collect-min 180` (how long to discover new coins), `--follow-min 120` (how long to follow each coin), `--poll-sec 15`, `--fast-sec 1` / `--fast-min 2` (the fast lane; `--fast-sec 0` turns it off), `--plain-sec 5` / `--plain-min 30` (the plain lane; `--plain-sec 0` turns it off), `--no-budget` (ignore the credit budgets), `--out data/x.json`.
For a quick smoke test: `--collect-min 5 --follow-min 5` (too short to be used by `refresh` or `push-data`).

### `npm run push-data` (git, needs your SSH key): share your local data
**Does:** uploads finished local runs (`data/*.json`, ≥ 30 min) as `runs/local-YYYYMMDD-HHMM.json.gz`, and local ledgers (`data/ledgers/*.json`)
as `ledgers/<id>.json.gz`, merged per coin with the copy already there (newer facts are never replaced). Refuses a file containing a URL or API key.
Your checkout and branches are untouched (it uses a temporary worktree).
**When:** after a local `collect` finished, or after a local `ledger` run.
**Options:** `--dry-run` (show what would be pushed), `--include-unfinished`, `--min-collect 30`, `--remote origin`.

### `npm run ledger` (RPC with transaction history, e.g. Helius): fetch the real devs' transactions
**Does:** for each coin of the full runs in `./data`, fetches every transaction of the coin's own dev wallets for that coin (create, buys, sells, transfers)
and stores them as facts in `data/ledgers/<run id>.json`. Incremental: a re-run asks only for newer transactions. Re-checks coins younger than 2 days,
and coins whose dev still holds tokens (or moved them) up to 30 days. Prints the RPC call count (~4 per new coin).
**When:** normally never by hand: the `ledger` GitHub workflow runs it after every collect run and daily at 17:30 IST. Run it yourself only to get facts
sooner or to backfill; then `push-data` so the workflow and you share them.
**Options:** `[run files…]` (default: the full runs in `./data`), `--since-days 2`, `--settle-days 30`, `--concurrency N` (default 8 per endpoint, 1 on the public RPC), `--limit N` (test on a few coins),
`--max-minutes M` (stop taking new coins after M minutes and save; the next run continues),
`--out-dir data/ledgers`, `--refetch` (parse everything again from scratch: only after a parser change in `src/ledger-core.ts`).

### `npm run deployers` (offline): what real devs actually won and lost
**Does:** from the ledgers, the outcome of every launch (win, loss, open, moved, no trade, unresolved, skipped), how winners and losers traded,
win rate by launch feature, and the most and least profitable deployers. Writes `reports/deployers/<ts>.md` and `data/deployers.json` (rebuilt every time).
Facts only: nothing estimated or simulated.
**When:** after new ledgers arrived (`refresh` runs it for you), or to look at a subset.
**Options:** `[ledger files/dirs]` (default `data/ledgers`), `--runs data` (run files for coin type and features; repeatable), `--min-launches 3`
(closed launches for a deployer to be ranked), `--no-report` (print only).

### `npm run launch-rules` (offline): which launch choices real devs won with, out of sample
**Does:** tries every rule of one or two choices made before launching (dev buy size bands, a round amount, launching again within an hour, a ticker used in
the last hour, hour, name features) on the closed plain SOL launches without co-buyers in the create tx. Rules are chosen on the earlier half of launches (by
create time) and scored on the later half, also on deployers not seen in the earlier half; a table shows how much the pick overstates (selection bias).
Writes `reports/launch-rules/<ts>.md`. Facts only (the real devs' outcomes, with their own selling); correlations, not causes.
**When:** after new ledgers (`refresh` runs it for you).
**Options:** `[ledger files/dirs]` (default `data/ledgers`), `--runs data`, `--min-n 40` (launches a rule needs on the earlier half), `--top 20`,
`--within round-2-5` (search only among round 2–5 SOL dev buys, for a second condition), `--no-report`.

### `npm run launch-model` (offline): P(win | launch choices), checked out of sample
**Does:** fits a logistic regression (L2 penalty) of the real devs' closed outcomes on the choices made before launching (dev buy band, round amount
above/below 2 SOL, deployer's and ticker's coins in the previous hour, hour, name features, launch tool), on the earlier 70% of launches; scores it on the rest
(log-loss, Brier, AUC, calibration) against the base rate and the round rule; prints the coefficients and P(win) for candidate dev buys, also per launch tool (Axiom, pump.fun site).
Writes `reports/launch-model/<ts>.md`. A **model estimate**: the calibration table says how far to trust its top predictions.
**When:** after new ledgers (`refresh` runs it). **Options:** `[ledger files/dirs]`, `--runs data`, `--train 0.7`, `--l2 1`, `--no-report`.

### `npm run plan` (offline): the current launch spec, scored on facts
**Does:** for the spec (launch tool `--tool`, default Axiom; round 2–5 SOL dev buy; no bundle; sell everything once unlinked wallets' net buying reaches
`--pts` (3) curve points within `--sec` (5) s), from the early-buyer files, ledgers, run files and shadow sessions (`--shadow data/shadow`, 2026-12-04: a session's coins take their URI from it and the curve params of the nearest earlier run): (1) how often that buying comes, (2) how real devs did who
sold into it, their product (an estimate), a drift check (the latest IST day against the earlier days: binomial chance of a day that low, overall and for wallets seen before vs new that day; below 0.05 = watch), and the same for the earlier/later half, each IST day (the drift check) and each 4-hour IST band, with the latest day against the earlier days in the same bands (is a low day only its hours?; also in the risk table); one wallet, many launches (the buying by the wallet's launch number, by how its previous coin went and by how fast its dev sold it: do buyers learn to avoid a wallet that dumps fast?); then a trigger grid (+1…+10 pts × 2…15 s, chosen on the earlier half, scored on the later, with the selection bias; and leave one IST day out: picked on the other days, scored on each held-out day),
a later-half row for wallets not seen in the earlier half, and the loss case (coins where the trigger didn't come: does it come later, what did those devs get).
**Risk** (2026-12-03, `src/risk.ts`): each coin's real trades replayed with our dev in its dev's place (same create-tx buy; we sell the whole bag 1 / 3 / 5 / 8
slots after the trigger slot, or at `--sec` s, at the worse of landing first or last in that slot; exact curve math; the launch overhead charged as the real
spec devs' measured rate on the SOL traded, ≈ 1.2%): wins, mean / median / 5th pct / worst result per SOL, by group; the replay checked against every real dev
sell in the window (rebuilt curve state vs what the sell returned); execution facts (sells ahead in the same slot, sandwiches, failed dev txs before the first
sell); where the overhead is paid (create tx vs sells: routers take their own fee on the sell) and a scenario row selling straight to Pump with a `--tip` (0.01 SOL, assumed); a bankroll over 10 / 20 / 50 launches of `--stake` (5) SOL, as the facts and stressed; and the loss if the buying stopped coming altogether.
**Factor register** (2026-12-05): every pre-launch choice or condition (dev buy 3 vs 4–5, deployer funding, ticker length and capitals, ticker from the name or copied, name content (and topical words: a word other deployers used in the hour before), launch hour, market heat, other spec launches just before, a market gate from the hour's earlier spec launches, the metadata's description and tweet link (from `npm run metadata`'s local cache, `--meta <file>`; `--meta none` skips it), the wallet's history (also among one-off launchers), first coin) as a split, scored on "the buying comes" in the earlier half, the later half, the forward test and without the latest day, with a status (holds / lean / flips / no clear difference) computed the same way each run; the full list of win factors, incl. timing and costs: `docs/win-factors.md`.
The register is printed twice: on every coin, then on each wallet's first spec coin only (the launch a fresh wallet makes; factors one-sided there are left out). `--tool any` drops the launch-tool filter (the regression's fixture coins have no metadata URI). The plan's slot table also prints, by IST day, how often the buying still stands k slots after the trigger. Writes `reports/plan/<ts>.md`.
**When:** after new early-buyer data or ledgers (`refresh` runs it). This is the number to watch before a live launch.

### `npm run shadow` (live websockets, read-only) and `npm run shadow-report` (offline): our trigger on live launches
**Does:** watches new launches for `--min` (120) minutes; for each launch of the spec (plain SOL, round dev buy above 2 and up to 5 SOL, `--tool` Axiom,
no other wallet buying in the create tx) it subscribes to the bonding curve for `--watch-sec` (15) s and fires the trigger live (others' net buying
≥ `--pts` (3) curve points within `--sec` (5) s, from the curve account, as our seller would compute it). Records when every update arrived here, against when
its slot was first seen here (`slotSubscribe`), with `--commitment processed` (default) or `confirmed`. Writes `data/shadow/<UTC start>.json` (saved every
minute and on Ctrl-C; `push-data` uploads finished sessions to `shadow/` on `data`, `fetch-data` copies them back). Nothing is signed or sent.
`npm run shadow-report -- [files/dirs] [--early data/early]` → `reports/shadow/<ts>.md`: lags (create, curve updates, trades, trigger), how often and how
soon the trigger fired, and, for coins whose early-buyers facts exist, live vs fact-based trigger and what a sell landing at the live trigger + 0.4 / 1 / 2 s
(assumed send-to-land) would sell into.
**When:** any time; runs on the public RPC too (no keys). The facts: during a collect run, that run's early-buyers job covers the same coins; otherwise pass the
session file to early-buyers (`npm run early-buyers -- data/shadow/<session>.json`, or the `early-buyers` workflow with that as its args after `push-data`),
which writes `early/shadow-<session>.json` (all watched coins, bundles left out; Helius makes it ~1 call per coin, the public RPC ~300).

### `npm run metadata` (HTTPS, no RPC): what each coin's metadata says
**Does:** for plain SOL coins with a metadata URI and a dev buy of `--min-dev-sol`–`--max-dev-sol` (2–5), fetches the public metadata JSON once and caches
socials (twitter: a tweet or a profile; telegram; website), `createdOn`, description length and image host in `data/meta/metadata.json` (local, gitignored).
IPFS URIs go through gateways that answer scripts (filebase, 4everland, Pinata), rotating on refusals; failed fetches are retried next time.
**When:** after new runs, before looking at socials vs outcomes. **Options:** `[run files/dirs]`, `--concurrency 3`, `--limit N`.

### `npm run early-buyers` (RPC with transaction history): who bought in the first seconds
**Does:** for plain SOL coins whose real dev bought `--min-dev-sol`–`--max-dev-sol` SOL (default 2–5), every Pump trade in the first `--window-sec`
(default 15) seconds, read from the bonding curve's own transactions; for the `--max-buyers` (12) largest other buyers and the deployer, who last sent them
SOL before their buy (one hop); for buyers linked to the deployer, what they made or lost on the coin; the deployer wallet's own history before the
create (how many transactions, up to `--history-pages` × 1,000, and the oldest one's time = the wallet's age; 1–3 requests). Writes `data/early/<run id>.json`; coins already
fetched are skipped (a coin's first seconds never change). Facts only; the labels (linked or not) are derived later by the report.
**When:** by decision of the owner, after `--estimate` (it is RPC-heavy: roughly 30 requests for a quiet coin and 300–600 for a busy one, whose first seconds carry hundreds
of bots' transactions that succeed without trading; with a Helius endpoint the window is one `getTransactionsForAddress` request instead, ~10× fewer
credits). Then `npm run push-data` to share the file, and `npm run early-report`.
**Options:** `[run files]` (default: the full runs in `./data`), `--min-dev-sol 2 --max-dev-sol 5`, `--sample N` (the same N coins every time),
`--window-sec 15`, `--max-txs 600` (per coin; a busy coin beyond it is covered for fewer seconds: `coveredSec`), `--max-buyers 12`, `--min-buy-sol 0.05`
(smaller buyers aren't funding-checked), `--funding-txs 3`,
`--max-pages 20` (curve signature pages of 1,000), `--no-outcomes`, `--no-gtfa` (don't use Helius `getTransactionsForAddress`), `--mint <address>` (repeatable: only these coins), `--concurrency N`, `--limit N`,
`--max-minutes M`, `--refetch`, `--out-dir data/early`, **`--estimate`** (run this first: lists only each coin's curve signatures, 1–2 requests
per coin, and prints what the full fetch would cost; writes nothing), `--history-pages 3`, **`--deployer-history`** (only fill in the deployer wallets'
history of coins already fetched, no trades refetched: the workflow with args `--deployer-history`), **`--deployer-funding`** (the same for the
deployer's funding: who last sent it SOL before the create; from 2026-12-05 every new fetch records it).

### `npm run early-report` (offline): what the early buyers were
**Does:** joins the early-buyer files with the ledgers: who bought in the window by label (in the create tx, signed/paid by a dev wallet, funded by a dev
wallet, same funder as the deployer, sharing a funder with another early buyer, no link found, not checked), by slot after the create; the real devs'
win rate for bundled launches vs launches with no linked early buyer (and by how much unlinked buying they got); the whole bundle's result vs the dev
wallets' alone; repeat early buyers across unrelated deployers (likely bots that would buy ours too); fresh wallets. Writes `reports/early/<ts>.md`.
"No link found" is not proof of independence (one hop, the newest few transactions).
**Options:** `[early files/dirs]` (default `data/early`), `--ledgers data/ledgers` (repeatable), `--no-report`.

### `npm run rpc-usage` (RPC providers' admin APIs): how much of each plan is used and left
**Does:** asks Helius (credits used / left / cycle end; needs `HELIUS_PROJECT_ID`, the key comes from your Helius URL) and Alchemy (compute units this
month, and the cap if one is set; needs `ALCHEMY_ADMIN_KEY`, an Access Key with usage read, and optionally `ALCHEMY_MONTHLY_CU` = your plan's allowance)
and prints each endpoint's usage and what a bulk job may use now. Other providers: "unknown". Saves a snapshot to `data/usage/history.json` (`push-data`
shares it as `usage/history.json`). **The bulk jobs (`ledger`, `early-buyers`, `bots`) do the same check at start** and stop (saving) when this job's
budget is used: they keep 20% of the plan for the collector and pace the rest over the days left in the cycle (at most 2 days' share at once).
`--no-budget` on those jobs turns it off.

### `npm run bots` (RPC with history; `--report-only` offline): the early-buying bots
**Does:** finds the wallets that bought in the first seconds of ≥ 3 coins of ≥ 3 different deployers and were never linked to a deployer (bots that would
likely buy our coin too), fetches each one's trades of each coin (~2–5 requests per bot and coin; saved to `data/bots/bots.json`, pushed by `push-data`),
and writes `reports/bots/<ts>.md`: bots' share of early buying by dev-buy size (their trigger) and the real devs' win rate with and without a bot entry,
the registry (each bot's coins, entry timing and size, win rate, net SOL, return, hold time, selling in parts or at once), how bots trade by entry speed,
and operators (bots sharing a funder). Facts only.
**When:** after `early-buyers` (the workflow runs it right after); `refresh` builds the report offline.
**Options:** `[early files/dirs]` (default `data/early`), `--ledgers data/ledgers`, `--bots-dir data/bots`, `--min-coins 3`, `--min-deployers 3`, `--max-pairs N`,
`--concurrency N`, `--max-minutes M`, `--refetch`, `--report-only`, `--no-report`.

### `npm run backtest` (offline): simulate our own sell strategies
**Does:** replays the recorded coins with our dev in place of the real one, for all 344 strategies: mean, median, P(profit), bootstrap CI, out-of-sample rank,
and win rate by launch feature → `reports/backtest/<ts>.md`. A **simulation** (others don't react to our sells), not facts.
**When:** after adding a strategy or feature, or to try another dev-buy size. Pass the full runs explicitly: a bare `npm run backtest` also reads
the 10-minute test runs in `./data` (`refresh` picks the full ones for you).
**Options:** `[files/dirs]`, `--dev-buy 1` (SOL) or `--dev-buy real` (like for like: our dev buys what each coin's real dev bought; results per 1 SOL spent;
report `reports/backtest/<ts>-real.md`), `--min-dev-sol 0`, `--max-dev-sol X` (score one band of real dev buys), `--max-lag 30` (s between create and first sighting),
`--top 25`, `--seed 1`, `--fill-delay 0` (polls: every sell is filled at the price of the poll N later; a poll is ~15 s, or ~1–5 s early in a coin's life in fast-lane runs; execution time), `--tool "Axiom (j7m.io)"` (only coins launched with that tool; names as in the reports' "launch tool" rows), `--launch-cost 0` (SOL per launch outside the Pump trades: create rent, tx and priority fees, tips; real 2–5 SOL devs median 0.02, 75th pct 0.08; results net of it), `--tick-until 1800` (fast-lane runs: replay every poll, not only stored changes, up to this many seconds after create), `--amount any|round|other` (only coins whose real
dev bought a round amount, x.00 SOL ≥ 1, or only other amounts), `--no-report`.
The report ranks strategies by mean and by P(profit) (the goal metric), each with an out-of-sample check; the top 10 by P(profit) also show the
win rate with every sell filled one poll later (pessimistic; the truth lies between the two).
Example, the 2–5 SOL like-for-like band: `npm run backtest -- data/20261129-0540.json.gz data/20261129-1846.json.gz data/20261130-0224.json.gz data/20261130-1205.json.gz --dev-buy real --min-dev-sol 2 --max-dev-sol 5`.
Example: `npm run backtest -- data/20261129-0540.json.gz --dev-buy 2`.

### `npm run check` (offline): verify everything
**Does:** (1) typecheck, (2) the safety-hook tests, (3) curve math vs the Pump SDK on a saved snapshot, (4) backtest regression, (5) ledger parser on
5 real transactions, (6) real-dev report regression. A failure lists the changed lines.
**When:** before every commit, and after any code change.
**Options:** `--update`: rewrite the `test/expected/` files. Only after a change you meant (review the diff first), and commit them with the change.

### `npm run curve` (RPC): check the curve math live
**Does:** compares `src/curve.ts` with the Pump SDK on fresh mainnet fee parameters (5 buys, 196 sells must match to the lamport), then prints the bag-value table.
**When:** if Pump changes its fees or curve, or results look off. `check` does the same on the saved snapshot.

### `npm run json` (offline): read any data file, formatted
**Does:** opens a `.json` or `.json.gz` file and pipes it through jq: `npm run json -- <file> [jq filter, default .] [jq flags]`. Read-only: the
stored files stay compact (formatting them would grow `data/` 17–45% and slow the collector's 60 s saves). Without jq, only the default filter works.
```
npm run json -- data/shadow/20261205-1436.json | less -R
npm run json -- data/early/20261204-2150.json.gz '.coins[0]'
npm run json -- data/deployers.json '.deployers | length'
npm run json -- data/20261204-2150.json.gz '.coins[] | select(.symbol=="NEVER") | .mint' -r
```
**When:** to look inside a run, ledger, early-buyer, shadow or bots file. `check` runs it once on a fixture (skipped without jq).

### `npm run typecheck` (offline)
**Does:** `tsc` only. **When:** quick check while editing (`check` includes it; the Claude Code hook runs it after every edit to `src/`).

### `bash .claude/hooks/test.sh` (offline)
**Does:** tests the guard hook's allow/deny patterns. **When:** after changing `.claude/hooks/patterns.cjs` (`check` includes it).

## GitHub Actions (on github.com → Actions)

| Workflow | Runs | By hand | Writes |
|---|---|---|---|
| `collect` | daily at rotating times (see above), ~5 h | **Run workflow** (choose minutes) | `runs/<id>.json.gz` on `data` |
| `ledger` | after every `collect` run, daily at 17:30 IST | **Run workflow**; `args` box for extra options, e.g. `--refetch` or `--limit 100` | `ledgers/<id>.json.gz` on `data` |
| `early-buyers` | never on its own (RPC-heavy: the owner decides) | **Run workflow**; `args` box, default `--min-dev-sol 2 --max-dev-sol 5` | `early/<id>.json.gz` on `data` |

All need the `SOLANA_RPC_URL` secret (`SOLANA_RPC_URL_2`, `_3`, `_4`: optional extra endpoints that share the work; `HELIUS_PROJECT_ID_2` for a second Helius account's usage). Step-by-step: `docs/github-actions.md`.

## A typical week

1. GitHub `collect` runs on schedule; `ledger` follows it automatically.
2. When both are done: `/new-run` (or `npm run refresh`) → read the new `reports/` (one folder per type, start with `reports/plan/`; `reports/README.md` explains each), `FINDINGS.md` gets updated.
3. Optional, or when GitHub isn't running: `npm run local` at another time of day, then `/new-run`.
4. Code changes: `npm run check` before each commit; `-- --update` only for intended result changes.
5. Daily 17:30 IST: `ledger` re-checks recent and still-open coins, so outcomes settle over the following days; the next `/new-run` picks them up.
