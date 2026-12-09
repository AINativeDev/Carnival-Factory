# 0096. A wider frame budget for the map on CI

- Status: Accepted
- Date: 2026-12-09
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)

## Context

The smoke test fails when the map takes more than its budget to draw a
frame, on average, while the player walks: 12 ms on a laptop and 25 ms on
CI, whose browsers draw in software on shared runners. In one day the check
failed four times, on `main` and on pull requests, with readings from 25.3
to 30.3 ms. None of those changes touched the map's drawing, and the runs
between them passed. A red `main` files a ticket for the factory
([ADR 0076](0076-main-broken-ticket.md)), and a failed smoke run holds a
booth that should merge on its own.

## Decision

The map's budget on CI is 50 ms. Locally it stays 12 ms.

## Alternatives turned down

- **Judge the median frame instead of the mean, at 25 ms.** It ignores a
  runner's stalled frames, but also a map that stutters, and it is more code
  for a check that is only a floor.
- **Retry the test.** It hides the same noise and doubles a slow run.

## Consequences

- The check on CI now catches a map about twice as slow as today's, not a
  small slowdown. The 12 ms local budget is the tighter one, and nothing
  runs it automatically.
- If the map's readings on CI climb towards 50 ms, the map has got slower
  and the budget is not the thing to change.
