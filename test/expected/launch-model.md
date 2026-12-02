
**28 closed plain SOL launches without co-buyers in the create tx** (2 ledger files). Fitted on the earlier 70% (19, before 2026-11-29 11:34 IST), scored on the later 9. Logistic regression, L2 penalty 1, 13 one-hot features of choices
made before launching. Outcomes are the real devs' own (their selling); a P(win) below is a **model estimate** for a launch like theirs, not a promise.

## Out of sample (later launches)

| predictor | log-loss (lower is better) | Brier | AUC |
|---|---|---|---|
| base rate (52.6%) | 0.6887 | 0.2478 | 0.500 |
| the rule: round dev buy > 2 SOL or not | 2.0024 | 0.2804 | 0.575 |
| the model | 0.6250 | 0.2178 | 0.675 |

Calibration (later launches, by the model's P(win)): does a predicted 80% win 80% of the time?

| predicted | launches | mean predicted | actual win rate |
|---|---|---|---|
| 20%–40% | 5 | 38.7% | 40.0% |
| 60%–80% | 4 | 74.4% | 75.0% |

## Coefficients (log-odds against each feature's baseline level; fitted on the earlier launches)

| feature | level (baseline) | coefficient |
|---|---|---|
| ticker from the name | yes (no) | +0.97 |
| dev buy | < 0.5 (0.5–1) | -0.93 |
| dev buy | 4–5 (0.5–1) | +0.79 |
| round amount | yes, > 2 SOL (no) | +0.57 |
| dev buy | 2.5–3 (0.5–1) | +0.22 |
| dev buy | > 5 (0.5–1) | +0.22 |
| dev buy | 1–2 (0.5–1) | +0.08 |
| metadata URI | not recorded (has URI) | +0.00 |
| dev buy | 2–2.5 (0.5–1) | +0.00 |
| dev buy | 3.5–4 (0.5–1) | +0.00 |
| dev buy | 3–3.5 (0.5–1) | +0.00 |
| hour (IST) | 20–24 IST (08–12 IST) | +0.00 |
| launch tool | pump.fun site (ipfs.io) (not recorded) | +0.00 |

## Candidate launch plans (model refitted on all launches; other choices at their most common level)

Other choices: deployer's coins in the previous 60 min = history unknown; ticker's coins in the previous 60 min = history unknown; hour (IST) = 08–12 IST; ticker from the name = yes; spam/test name = no; metadata URI = not recorded; launch tool = not recorded.

| dev buy | P(win), model estimate (tool = not recorded) | with pump.fun site (ipfs.io) | similar real launches (closed) | their win rate |
|---|---|---|---|---|
| 1.00 SOL | 63.3% | 62.5% | 0 | – |
| 2.00 SOL | 64.7% | 63.9% | 0 | – |
| 2.50 SOL | 73.4% | 72.7% | 1 | 100.0% |
| 2.96 SOL | 75.9% | 75.3% | 1 | 100.0% |
| 3.00 SOL | 81.9% | 81.3% | 2 | 100.0% |
| 3.20 SOL | 55.7% | 54.8% | 1 | 0.0% |
| 4.00 SOL | 58.0% | 57.2% | 1 | 0.0% |
| 4.50 SOL | 79.1% | 78.5% | 3 | 100.0% |
| 5.00 SOL | 84.4% | 83.9% | 1 | 100.0% |
