# Research log

What each run of the scheduled research agent did, newest first. Short and factual; facts (ledger, early, bots) and simulation (backtest) labelled.

## 2026-12-02 05:15 UTC
- **Data processed:** runs `20261129-0540`, `-1846`, `20261130-0224`, `-1205`, `20261201-0443`, `-2153` (6 full, all healthy; same runs as the 04:13 reports).
  Ledgers: 6 (new: `20261201-2153`, from the ledger workflow of 02:53 UTC). Early-buyer files: none on `data` yet. Bots: none.
- **GitHub Actions:** last 15 runs all succeeded except two early collect failures on 2026-11-29 (already fixed then). `early-buyers` (2–5 SOL, started
  04:11 UTC by the owner's session) still in progress; not restarted.
- **Facts** (`reports/deployers-20261202-0458.md`, 21,880 launches): plain SOL 2–5 SOL real devs 81.0% (was 82.1%), 77.8% without co-buyers (was 78.3%);
  others < 10 pts by ~11 s 52.7%, ≥ 10 pts 92–96%. The new run's launches are partly still open (ledger ~3 h after its end).
- **Built:** bag-relative sell families `mkt-single`, `mkt-ladder`, `value-ladder` (43 plans, 324 total). **Simulation:** `mkt-all-at +2pt` is #1 by P(profit)
  everywhere, out of sample too: 2–5 SOL like for like 87.2% (out of sample 87.8%; previous best 77.8%), > 5 SOL 73.4%, 1 SOL 39.5% (was 31.4%).
  Caveat measured with a scratch check: filled one poll (~15 s) later it drops to 71.8% (2–5 SOL); 12% of its wins make < 5%. Not an achievable number yet.
- **Commits:** `b1c6b95` (strategies + reports + regression files), then the docs/log commit.
- **Workflows started:** none (early-buyers already running; no 0.5–2 SOL control until the 2–5 SOL run's results are in).
- **Next:** execution-delay option in the backtest (report every P(profit) with and without a one-poll fill delay); then the early-buyers report once
  `early/*.json.gz` lands on `data`.
- **Needs the owner:** nothing blocking. The open decisions in `docs/roadmap.md` stand (extra RPC endpoint, ledger `--since-days 2`, follow window 240/60).
