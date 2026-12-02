# pump-research

This project records live Pump.fun token deployments, learns from what other deployers do and what happens to their coins, and builds and backtests strategies for a coin's creator (dev), aiming for an almost 100% win rate. Everything is read-only: it never signs or sends transactions.

- `npm run collect`: watches mainnet for every new coin over a websocket, then polls each coin's curve and its dev's balance.
- `npm run refresh`: fetches the recorded runs, checks their health and backtests the full ones.
- `npm run backtest`: a simulation: replays the recorded coins against a registry of sell strategies (`src/strategies/`) and compares launch features.
- `npm run ledger`: fetches each recorded coin's real dev transactions (read-only RPC) into a ledger of on-chain facts.
- `npm run deployers`: what the real devs actually won and lost, per launch and per deployer, from the ledger.
- `npm run check`: verifies everything offline (typecheck, safety-hook tests, curve math vs the SDK, backtest regression, ledger parser, real-dev report regression).
- `npm run local`: when GitHub Actions isn't running, does the same jobs (collect, then ledger) on your own computer and pushes the results.
- `npm run push-data` / `fetch-data`: share locally recorded runs and ledgers through the `data` branch.
- `npm run curve`: checks the exact curve math against `@pump-fun/pump-sdk` on live parameters.

Every command, when to use it and in what order: `docs/commands.md`.
The current answer (how a deployer becomes profitable, best deployers and strategies): `docs/playbook.md`; the evidence: `FINDINGS.md`.

A scheduled GitHub Actions workflow collects the data and stores it on the `data` branch (`docs/github-actions.md`).
Results: `FINDINGS.md` and `reports/` (one folder per report type; `reports/README.md` says what each is, facts vs simulation, and the order to read them). Strategies: `docs/strategies.md`. Plans: `docs/roadmap.md`.

This is research, not financial advice.
