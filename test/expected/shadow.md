
What we saw live, read-only (no transaction sent): when each update of a spec launch arrived here, and when our trigger would have fired.
Facts about our own view of the chain. Lags are measured from when this machine first saw the slot (the RPC node's view), so the true lag behind
the block producer is a little larger. The sell's own send-to-land time is not measured here (assumed values are labelled).

| session (IST start) | minutes | commitment | rpc hosts | creates | spec | bundles skipped | watched | ws gaps / reconnects |
|---|---|---|---|---|---|---|---|---|
| 2026-12-03 09:22 IST | 8 | processed | api.mainnet-beta.solana.com | 157 | 2 | 0 | 2 | 0 / 0 |

## How late we see things (2 spec launches watched)

| what | median / 90th pct / max, after its slot was first seen here |
|---|---|
| the create | 226 / 226 / 226 ms (2) |
| each curve update | 214 / 392 / 657 ms (52) |
| each trade's logs | 194 / 488 / 647 ms (130) |
| the trigger's update | 264 / 264 / 264 ms (2) |

- First curve update after the create: slot +2 (median), so the buying often lands within a slot or two: a per-coin log subscription opened after
  seeing the create misses those trades; the trigger reads the curve account (all trades so far) instead.
- The live trigger (others' net buying ≥ +3 pts within 5 s, curve account; linked buyers can't be told apart live): fired on 100.0% (2 of 2; 90% CI 42–100%).
- When it fired: +0.5 s after the create (median; slot +2), at +14.4 pts.

## Live trigger vs the facts (0 of 2 watched launches have early-buyers facts covering the window)
No facts yet: the early-buyers job of the collect run that overlapped the session fetches them (then `npm run fetch-data`).
