# 0098. Squares in view always run

- Status: Accepted
- Date: 2026-12-10
- Spec: [squares-and-sandbox.md](../specs/squares-and-sandbox.md)

## Context

Each square runs in a frame of its own, started when the map first draws it.
At most 24 run at once, and starting another released the least recently
drawn, so a long walk round the map never piled up frames. With 27 squares on
the map, a laptop-wide view of the west side draws more than 24 in every
frame. Each square that started released another one in view, which started
again on the next frame and released another, so frames opened and closed for
ever. The page's `load` event waits for every frame in it, so it never came:
the smoke test's deep links timed out on `main`
([issue #475](https://github.com/AINativeDev/Carnival-Factory/issues/475)).

## Decision

Making room releases only squares out of view: those the map has not drawn in
the last second. Squares in view all run, however many. The limit of 24 and
the release after 20 seconds unseen still hold for the rest.

## Alternatives turned down

- **Raise the limit.** It works until the map grows past the new number, and
  every booth that lands grows it.
- **No limit.** A long walk would keep a frame running for every square
  passed in the last 20 seconds.

## Consequences

- A wide view zoomed out over many squares runs a frame for each of them, a
  worker and a frame per square. That is what the view shows, and it is no
  more than the map has squares.
- One second is long enough for the slowest frame the map draws. A square
  scrolled away is still in view for that second, so a quick scroll onto new
  squares can run more than 24 frames for a moment. After it, the square may
  be released but need not be: making room, when another frame starts or the
  five-second check finds more than 24 running, releases only as many as it
  takes to get back to 24, the least recently drawn first. Both of those
  checks, a frame starting and the five-second one, also release every square
  unseen for more than 20 seconds, however many are running, so an idle square
  goes at the first check after its 20 seconds.
