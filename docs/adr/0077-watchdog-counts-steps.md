# 0077. A square's watchdog counts short steps

- Status: Accepted
- Date: 2026-12-02
- Spec: [squares-and-sandbox.md](../specs/squares-and-sandbox.md)

## Context

The frame that supervises a square's worker (`src/northpole/frame.ts`) gives
the square's code 1000 ms to load or to draw a frame, and stopped it with one
1000 ms timer. A clock that jumps fires each waiting timer once, however far
it moved: a laptop's can when it wakes, and Playwright's does when a smoke
test moves it on with `page.clock.fastForward`, in every frame of the page.
If the jump came while a square was mid-frame, the timer fired before the
worker could answer, and a healthy square was stopped. That failed `main`
once ([#353](https://github.com/AINativeDev/Carnival-Factory/issues/353)):
`smoke/nudge.spec.ts` moved the clock on 65 seconds while the sleigh coaster
was drawing, and the page logged that it took over 1000 ms.

## Decision

The watchdog counts the 1000 ms in steps of 100 ms, each its own timer, and
stops the square after ten steps in a row with no answer. A jump fires the
waiting step once, so it costs the square one step, not its whole second.

## Consequences

- A square that really hangs is still stopped after 1000 ms of running time,
  with the same message.
- A clock that jumps no longer stops a square mid-frame, on a laptop or in a
  smoke test, so a test may move the page's clock on freely.
- The frame sets a timer every 100 ms while it waits, instead of one; it waits
  only while the square draws, a few milliseconds a frame.
