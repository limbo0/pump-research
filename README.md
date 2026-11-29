# pump-research

This project records how new Pump.fun coins move on their bonding curve and backtests sell strategies for a coin's creator (dev). Everything is read-only: it never signs or sends transactions.

- `npm run collect`: watches mainnet for new coins over a websocket, then polls each coin's curve and the creator's balance.
- `npm run backtest`: replays the recorded coins against a registry of sell strategies (`src/strategies/`).
- `npm run curve`: checks the exact curve math against `@pump-fun/pump-sdk`.

A scheduled GitHub Actions workflow collects the data and stores it on the `data` branch. Results are in `FINDINGS.md` and `reports/`.

This is research, not financial advice.
