# pump-research

This project records live Pump.fun token deployments, learns from what other deployers do and what happens to their coins, and builds and backtests strategies for a coin's creator (dev), aiming for an almost 100% win rate. Everything is read-only: it never signs or sends transactions.

- `npm run collect`: watches mainnet for new coins over a websocket, then polls each coin's curve and the creator's balance.
- `npm run backtest`: replays the recorded coins against a registry of sell strategies (`src/strategies/`).
- `npm run curve`: checks the exact curve math against `@pump-fun/pump-sdk`.

A scheduled GitHub Actions workflow collects the data and stores it on the `data` branch. Results are in `FINDINGS.md` and `reports/`.

This is research, not financial advice.
