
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
- 2 deployer wallets launched them; 0 launched 3 or more (0 coins): repeat launchers, unlike a one-off launch of ours.

Others' net buying on the live curve after the trigger (the session's own curve updates; the real dev's sells added back, since ours replaces it;
linked buyers included). The send-to-land times are assumptions.

| assumed send-to-land | coins | still ≥ +2 pts | below +0.5 pts | median (pts) | lowest (pts) |
|---|---|---|---|---|---|
| 0.4 s | 2 | 100.0% (2 of 2; 90% CI 42–100%) | 0.0% (0 of 2; 90% CI 0–58%) | 14.6 | 9.2 |
| 1 s | 2 | 100.0% (2 of 2; 90% CI 42–100%) | 0.0% (0 of 2; 90% CI 0–58%) | 16.0 | 9.2 |
| 2 s | 2 | 100.0% (2 of 2; 90% CI 42–100%) | 0.0% (0 of 2; 90% CI 0–58%) | 29.4 | 16.8 |

The real devs' first sell arrived here +2.6 s after the create (median; 10th–90th pct 1.8–2.6 s; 2 of 2 sold within the 15 s watched; trade logs miss the first slot or two).

## Live trigger vs the facts (1 of 2 watched launches have early-buyers facts covering the window)

| | facts: fired | facts: didn't |
|---|---|---|
| live: fired | 1 | 0 (linked buyers counted live: 0) |
| live: didn't | 0 | 0 |

What a sell sent when the live trigger fired would sell into: the facts' unlinked net buying (block times, whole seconds) at the live trigger's time + an assumed send-to-land time.

| assumed send-to-land | coins | still ≥ +2 pts | below +0.5 pts | median net (pts) |
|---|---|---|---|---|
| 0.4 s | 1 | 100.0% (1 of 1; 90% CI 27–100%) | 0.0% (0 of 1; 90% CI 0–73%) | 14.2 |
| 1 s | 1 | 100.0% (1 of 1; 90% CI 27–100%) | 0.0% (0 of 1; 90% CI 0–73%) | 19.5 |
| 2 s | 1 | 100.0% (1 of 1; 90% CI 27–100%) | 0.0% (0 of 1; 90% CI 0–73%) | 29.4 |

Under 20 coins: noise, shown for the record.
