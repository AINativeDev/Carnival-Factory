# 0073. The site's first sound: off by default, made in the browser

- Status: Accepted
- Date: 2026-12-01
- Spec: [map-and-world.md](../specs/map-and-world.md),
  [attractions.md](../specs/attractions.md)

## Context

The site had no sound. Issue #337 made The Factory's snow globe a toy: a click
winds it up and the fifth bursts it. A maintainer tried it locally with sound
and liked it, and asked for the sounds to ship. Sound that plays on its own
surprises people at work, in class or on a train, and an audio file is one
more thing to fetch and host. Browsers also refuse to start audio until the
visitor has clicked or tapped something.

## Decision

- Sound is off until the visitor switches it on, with a switch in the map's
  controls. The choice is kept in the browser's own storage, so a first visit
  is always silent.
- Every sound is synthesised in the page with the Web Audio API: oscillators
  and filtered noise, no audio files, nothing fetched.
- The `AudioContext` is made only on a gesture: the switch's click, or a click
  on the globe once sound is remembered on.
- Sound is page code only (`src/sound-switch.ts`, `src/northpole/globe-sound.ts`).
  Squares run sandboxed and never make sound.
- Everything stays quiet, at a gain of 0.3 at most, and nothing sounds by
  itself: the globe's idle shake is silent.

## Consequences

- A visitor who never touches the switch never hears anything.
- A new sound elsewhere goes through the same switch and the same rules.
- The sounds are tested with a fake `AudioContext`; the switch, its default
  and its memory with a Playwright test (`smoke/snow-globe.spec.ts`).
