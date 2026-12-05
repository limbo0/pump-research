# What happens when the GitHub Actions run starts

The workflow is `.github/workflows/collect.yml`, named **collect**. Each run records about 5 hours of new Pump.fun coins and saves them as one
file on the `data` branch. It only **reads** from the chain. There are no keypairs, and it never signs or sends a transaction.
When it completes, a second workflow, **ledger**, fetches what the real devs of those coins actually did (section 6).

```mermaid
flowchart LR
  T[Trigger: cron or manual] --> Q{Another collect run active?}
  Q -- yes --> W[Wait in queue] --> R
  Q -- no --> R[Runner starts]
  R --> S1[1 Checkout main] --> S2[2 Node 24 + npm ci] --> S3[3 Collect ~5 h]
  S3 --> S4[4 Commit run file to data branch] --> S5[5 Upload artifact backup]
```

## 1. What starts a run

| Trigger | When | Window |
|---|---|---|
| **Schedule** (cron) | One run per day at a different time, so a week covers every time of day (IST): Mon 08:00, Tue 09:00, Wed 12:30, Thu 16:00, Fri 19:30, Sat 23:00, Mon 02:30 (crons in UTC: Mon 02:30, Tue 03:30, Wed 07:00, Thu 10:30, Fri 14:00, Sat 17:30, Sun 21:00) | 180 min discovery + 120 min follow |
| **Manual** (`workflow_dispatch`) | Actions tab → *collect* → *Run workflow*, or `gh workflow run collect.yml -f collect_min=180 -f follow_min=120` | Whatever you enter (defaults 180 / 120) |

- GitHub runs scheduled workflows from the **default branch (`main`) as pushed to GitHub**. Local commits and edits have no effect until they're pushed.
- Scheduled runs often start a few minutes late, and GitHub may skip them when it's overloaded.
  Seen: Fri 4 Dec's 19:30 IST run started 03:19 IST (~8 h late); Sat 5 Dec's 23:00 IST hadn't started by 23:14 IST, so the owner started it by hand.
  **If a scheduled run hasn't started ~15 min after its time, start it by hand** (Actions → collect → Run workflow). A late scheduled run then can't
  overlap it: the `collect` concurrency group queues it until the first finishes, so it records the ~5 h after (other hours, not duplicates).
  Cancel it only to save RPC credits.
- GitHub disables scheduled workflows in a public repo after 60 days without repository activity.
- **Only one run at a time** (`concurrency: collect`, `cancel-in-progress: false`). A run that starts while another is going waits, and the
  running one is never cancelled. GitHub keeps only one waiting run: if a third arrives, the older waiting one is cancelled.
  This matters because each run lasts about 5 hours. Sunday's 21:00 run ends around 02:00 Monday, which is why Monday's run is at 02:30.

## 2. The job

The job runs on a fresh `ubuntu-latest` machine, and GitHub kills it after **330 min** (5.5 h). The token has `contents: write` so the job can push to `data`.

| Step | What it does | Time |
|---|---|---|
| Checkout | Copies `main` into the runner | seconds |
| Setup Node | Node 24, with npm's download cache | seconds |
| `npm ci` | Installs the exact versions in `package-lock.json` | < 1 min |
| **Collect** | `npm run collect -- --collect-min 180 --follow-min 120 --out data/run.json` | **~300 min** |
| Save to `data` branch | gzip, then commit `runs/YYYYMMDD-HHMM.json.gz` | seconds |
| Upload artifact | Same file as a 30-day backup | seconds |

Usage budgets for the `ledger` and `early-buyers` jobs (optional): `HELIUS_PROJECT_ID` (a secret or a repository variable: not a key; Helius dashboard → your project's id; a second Helius account's id in `HELIUS_PROJECT_ID_2`: each key finds its own project) and `ALCHEMY_ADMIN_KEY`
(Alchemy dashboard → Security → Access Keys, with usage read), and the repository variable `ALCHEMY_MONTHLY_CU` (your plan's monthly compute units);
without them the jobs run unbudgeted, as before (see `npm run rpc-usage` in docs/commands.md).
Secrets: `SOLANA_RPC_URL`, `SOLANA_RPC_URL_2`, `SOLANA_RPC_URL_3`, `SOLANA_RPC_URL_4` and `SOLANA_WS_URL` (all optional) are passed in as environment variables. If they're all empty,
the collector uses the free public mainnet RPC. With several endpoints, polling is shared across them and the collector subscribes on each one's websocket
(duplicates dropped), so a websocket drop on one endpoint loses no coins. To add one: repo Settings → Secrets and variables → Actions → New secret `SOLANA_RPC_URL_2`.
The URL can contain an API key, so logs only ever show its host (e.g. `mainnet.helius-rpc.com`). A second Helius account: use its Gatekeeper URL
(`beta.helius-rpc.com`, same key, credits and methods, routed through Helius's edge), so the logs tell the two accounts apart (budgets are per endpoint either way).

## 3. Inside the Collect step (`src/collect.ts`)

### Startup (first second)
1. Reads the RPC URL. `https://…` or `wss://…` both work, and the other form is derived from it. A bare API key fails immediately with a clear error.
2. Fetches two Pump accounts once, **Global** (curve start reserves, supply) and **FeeConfig** (fee tiers), and stores them in the run file
   as `params`. The backtest later uses these exact numbers, so a run stays correct even if Pump changes its parameters afterwards.
3. Prints the RPC host and the fee tiers (e.g. `≥0 SOL 95+30+0` = 0.95% protocol + 0.30% creator).

### Phase A, minutes 0–180: discovery **and** polling
**Discovery (websocket).** The collector opens a websocket and subscribes to all transaction logs that mention
`TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM`, Pump's mint authority, which every coin creation involves. About 15–25 creations arrive per minute.
For each transaction it decodes Pump's `CreateEvent` and the dev's own buy (`TradeEvent`) straight from the logs, with no extra RPC calls.
**Every coin is tracked, whatever its type.** For each one it stores the mint, creator, curve address, the dev wallet's token account, how much the deveator bought,
and the coin's type: Mayhem mode (about half of all coins), quote mint (SOL or another token), holder reward, cashback, token program, and metadata URI.
It also stores the coin's own starting reserves, so progress is right for types with different parameters.
The "dev" it follows is the wallet that bought in the create transaction. Usually that's the creator, but for holder-reward coins the wallet that signs
and buys (the `deployer`) is a different wallet from the `creator`, so the collector follows the deployer for those coins.
Tracking every type means about 3.7× as many coins as before: ~2,000 followed at once, so ~40 RPC calls every 15 s.
**Faster lanes** (2026-12-02): a coin's first 2 minutes are polled every **1 s** (~34 coins at a time: one call per second), and plain SOL coins every **5 s** until they are 30 minutes old (~140 coins: 3 calls per 5 s), since the first seconds and minutes decide most outcomes. ~60k calls per run (was ~40k). The step reads `HELIUS_PROJECT_ID` / `ALCHEMY_ADMIN_KEY` too, so the collector keeps within each provider's credit share.
The counts (`mayhem`, `nonSolQuote`, `holderReward`) say how many of each type appeared. The backtest's strategies use only plain SOL coins (the owner's type).

Websocket safety: if the connection drops it reconnects after 2 s. If no message arrives for 60 s it forces a reconnect.
Every period without a connection is saved as a gap (`wsGaps`), so the file shows when coins may have been missed.

**Polling (every 15 s).** For all tracked coins still being followed, one `getMultipleAccounts` call fetches 50 coins at a time
(the bonding curve + the dev wallet's token account = 100 accounts). From those it reads:
- **curve progress** (0 → 1): how far the coin is towards migration (1 = complete).
- **the dev wallet's token balance**: so the backtest can see when the real dev sold.

A new sample `[seconds since create, progress, dev balance]` is stored **only when something changed**.
A coin stops being followed when it completes (migrates) or **120 min after its creation**.

### Phase B, minutes 180 to ~300: follow only
At minute 180 the websocket closes, so no new coins are added. Polling continues until the last coins found reach 120 minutes of age.
This way every coin gets the same 2-hour history, including the ones found at the very end.

### Ending and saving
- Every 60 s: the whole run is written to `data/run.json` (safely, via a temp file + rename), and a status line is logged:
  `creates=… tracked=… live=… complete=… mayhem=… wsReconnects=… rpcCalls=…`
- The collector ends when discovery is over **and** every coin is done, or at the hard stop (180 + 120 min + 2 min).
- On a normal end, or on SIGINT/SIGTERM (e.g. GitHub cancelling the job), it writes the file one last time with `endedAt` set.
  If the process crashes, the file from the last 60-second save is still there (`endedAt` is then empty).

## 4. Saving the data (runs even if Collect failed or was cancelled)
1. If there's no `data/run.json` at all, it logs `no data file` and stops.
2. Names the file after the collector's **start time** in UTC (run ids stay UTC: they key the ledgers; everything people read is IST): `runs/20261129-0540.json.gz`.
3. Compresses it (`gzip -9`). A 5-hour run is about 260 KB.
4. Checks out the `data` branch in a separate folder (the first run ever creates it as an empty branch), adds the file,
   and commits as `github-actions[bot]` with message `data: runs/….json.gz`, then pushes.
5. Uploads the uncompressed `data/run.json` as an artifact named `run-<run id>`, kept for 30 days in case the push failed.

`main` is never changed by a run. All data lives on `data`, and `data/` is gitignored on `main`.

## 5. Getting the results locally
```
npm run push-data                                   # first, if you recorded runs locally: upload them as runs/local-*.json.gz
npm run fetch-data                                  # copy every runs/*.json.gz (GitHub and local) into ./data, ledgers/ into ./data/ledgers
npm run backtest -- data/20261129-0540.json.gz      # simulation: pass full runs explicitly (see CLAUDE.md)
npm run deployers                                   # facts: real devs' wins and losses from the ledgers
```
Runs that overlapped in time (a local run during a GitHub run) record the same coins; the backtest keeps one copy of each.

## 6. The ledger workflow (`.github/workflows/ledger.yml`): what real devs actually did
A second, separate workflow turns each run into on-chain facts about the real devs (see CLAUDE.md → Real-dev ledger).
1. **Triggers:** when a `collect` run completes (also a failed one), daily at 17:30 IST (12:00 UTC), or by hand (**Actions → ledger → Run workflow**;
   the optional `args` box passes extra options, e.g. `--refetch` after a parser change, or `--limit 100` for a test).
   `concurrency: ledger` lets one run at a time; it doesn't block `collect`.
2. **Steps:** checkout, Node 24, `npm ci`, `npm run fetch-data` (all runs and existing ledgers from `data`), then
   `npm run ledger -- --max-minutes 270` with the `SOLANA_RPC_URL…` secrets (8 workers per endpoint) (stops taking new coins after 270 min, below the 300-min job
   timeout, and saves; the next run continues where it stopped). It needs an RPC with transaction history; the public RPC rate-limits heavily (HTTP 429).
3. **Which coins:** every coin of every full run, except coins already settled: a coin is re-checked while it is younger than 2 days (7 until 2026-12-02), and while its dev still
   holds tokens (or moved them, or its facts are incomplete) up to 30 days. Each dev token account keeps the newest signature fetched, so a re-check asks only for newer ones.
   Cost per new coin: ~4 RPC calls (signatures per token account, then one `getTransaction` per signature); a 3,000-coin run is ~12,000 calls.
   Failed signatures are fetched only when a check finds ≤ 25 for a coin; bots can send thousands to a pumping coin's dev account, which are only counted.
4. **Saving:** `npm run push-data` (as `github-actions[bot]`) writes `ledgers/<run id>.json.gz` to the `data` branch, merged per coin with the copy already there
   (the most recently checked coin wins), and retries on a moved branch. Runs and ledgers never conflict: they are different files.
5. **Getting them:** `npm run fetch-data` copies them to `data/ledgers/`; `npm run deployers` (or `npm run refresh`) builds `reports/deployers/<ts>.md`.

## 7. The early-buyers workflow (`.github/workflows/early-buyers.yml`): who bought in the first seconds
Manual only (**Actions → early-buyers → Run workflow**), because it is RPC-heavy: roughly 30 requests for a quiet coin and 300–600 for a busy one.
The `args` box holds the coins wanted (default `--min-dev-sol 2 --max-dev-sol 5`; a control sample: `--min-dev-sol 0.5 --max-dev-sol 2 --sample 300`).
Steps: checkout, Node 24, `npm ci`, `npm run fetch-data`, `npm run early-buyers -- --max-minutes 260 <args>` with the `SOLANA_RPC_URL…` secrets, then
`npm run bots` for the job's time left (the trades of wallets that buy early across unrelated deployers; skipped with `--estimate`; input
`bots_only` skips early-buyers and only fetches remaining bot pairs), then
`npm run push-data` → `early/<run id>.json.gz` and `bots/bots.json.gz` on `data`. Re-running continues: coins already fetched are skipped. Report: `npm run early-report` (or `refresh`).

## Example: the first full run (2026-11-29)
Started 05:40 UTC, ended 10:40 UTC (5.0 h), Helius RPC, 0 websocket gaps. 3,016 coins created: 1,560 Mayhem, 332 other quote, 318 holder-reward,
**806 tracked**, 30 of which completed within their 2 hours. Saved as `runs/20261129-0540.json.gz`.
