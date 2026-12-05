
**28 closed plain SOL launches without co-buyers in the create tx** (2 ledger files). Fitted on the earlier 70% (19, before 2026-11-29 11:34 IST), scored on the later 9. Logistic regression, L2 penalty 1, 13 one-hot features of choices
made before launching. Outcomes are the real devs' own (their selling); a P(win) below is a **model estimate** for a launch like theirs, not a promise.

## Out of sample (later launches)

| predictor | log-loss (lower is better) | Brier | AUC |
|---|---|---|---|
| base rate (47.4%) | 0.7004 | 0.2536 | 0.500 |
| the rule: round dev buy > 2 SOL or not | 2.0187 | 0.2882 | 0.575 |
| the model | 0.6281 | 0.2192 | 0.725 |

Calibration (later launches, by the model's P(win)): does a predicted 80% win 80% of the time?

| predicted | launches | mean predicted | actual win rate |
|---|---|---|---|
| 20%–40% | 5 | 31.8% | 40.0% |
| 60%–80% | 4 | 71.2% | 75.0% |

## Coefficients (log-odds against each feature's baseline level; fitted on the earlier launches)

| feature | level (baseline) | coefficient |
|---|---|---|
| dev buy | < 0.5 (0.5–1) | -1.17 |
| dev buy | 4–5 (0.5–1) | +0.87 |
| ticker from the name | yes (no) | +0.82 |
| round amount | yes, > 2 SOL (no) | +0.63 |
| dev buy | 2.5–3 (0.5–1) | +0.24 |
| dev buy | > 5 (0.5–1) | +0.24 |
| dev buy | 1–2 (0.5–1) | +0.18 |
| metadata URI | not recorded (has URI) | -0.00 |
| dev buy | 2–2.5 (0.5–1) | +0.00 |
| dev buy | 3.5–4 (0.5–1) | +0.00 |
| dev buy | 3–3.5 (0.5–1) | +0.00 |
| hour (IST) | 20–24 IST (08–12 IST) | +0.00 |
| launch tool | pump.fun site (ipfs.io) (not recorded) | +0.00 |

## Candidate launch plans (model refitted on all launches; other choices at their most common level)

Other choices: deployer's coins in the previous 60 min = history unknown; ticker's coins in the previous 60 min = history unknown; hour (IST) = 08–12 IST; ticker from the name = yes; spam/test name = no; metadata URI = not recorded; launch tool = not recorded.

| dev buy | P(win), model estimate (tool = not recorded) | with pump.fun site (ipfs.io) | similar real launches (closed) | their win rate |
|---|---|---|---|---|
| 1.00 SOL | 59.4% | 60.0% | 0 | – |
| 2.00 SOL | 62.4% | 63.0% | 0 | – |
| 2.50 SOL | 70.2% | 70.8% | 1 | 100.0% |
| 2.96 SOL | 73.6% | 74.1% | 1 | 100.0% |
| 3.00 SOL | 81.0% | 81.4% | 2 | 100.0% |
| 3.20 SOL | 51.0% | 51.6% | 1 | 0.0% |
| 4.00 SOL | 56.1% | 56.7% | 1 | 0.0% |
| 4.50 SOL | 77.3% | 77.7% | 3 | 100.0% |
| 5.00 SOL | 83.9% | 84.2% | 1 | 100.0% |
