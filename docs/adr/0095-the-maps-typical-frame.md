# 0095. The map's frame budget judges its typical frame, not the mean

- Status: Accepted
- Date: 2026-12-09
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)

## Context

The smoke test walks the player round the map and fails it when its frames
take longer than 25 ms on CI. The map published the mean of its last 60
frames. On 8 and 9 December that failed `main` twice
([#448](https://github.com/AINativeDev/Carnival-Factory/issues/448)), at
25.33 ms and 25.82 ms, after changes that never touch the map's drawing (a
booth's code, which runs in its own frame, and analytics); the runs between
them passed. A mean moves with every frame the shared runner stalls: five
stalled frames of 90 ms among 55 of 20 ms make 25.8 ms. So a map that draws
well within its budget failed by chance, and blocked `main` for everyone.

## Decision

The map publishes the median of its last 60 frames, its typical frame, and
the budget stays 25 ms on CI and 12 ms on a laptop. The slowest frame is
still published beside it.

## Consequences

A handful of stalled frames no longer moves the figure, while a map that
draws most of its frames slowly still fails, so the check still catches a
real slowdown. It no longer catches a map that is fast most of the time and
very slow now and then; if that matters, the next step is a second budget on
a high percentile of its frames.
