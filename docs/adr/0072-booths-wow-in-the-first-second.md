# 0072. Booths wow in their first second

- Status: Accepted
- Date: 2026-11-30
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

A participant asked for an old-timey movie house showing a podcast. The
factory built a passing booth: flat shapes, a scene that barely moved, and
the real hosts' first names on boards. The participant called it rubbish and
closed it. The booths people love, a sledding game and a night drive, are
games of about a thousand lines, refined over several requests. The builder's
own instructions pushed the other way: "don't explore further", "written in a
few edits". It ran on a lighter model, could never see what it drew, and
nothing told it what "good" meant.

A local test rebuilt that request, and two one-line requests ("A lighthouse."
and "something with reindeer"), with a skill that sets a bar for the first
second. All three came back as lit scenes with a small game, of 1,700 to 2,000
lines, and passed every check the factory runs.

## Decision

- `plugins/north-pole/skills/build-a-booth` sets the bar every booth meets:
  - a hero that fills the frame;
  - alive before any touch;
  - a reaction to the pointer and to the first tap;
  - a small game with a goal when the idea leaves room;
  - legible at a glance and when small;
  - nothing flashing.

  It treats a short request as an invitation, points the builder at the best
  booths to study, turns real people into roles, and has the builder render its
  frames to images and look at them, since the sandbox has no browser.

- `implement-booth` follows that skill first. Its instructions no longer say
  "don't explore further" or "written in a few edits", and it runs on Opus
  instead of Sonnet.
- `assess-booth-request` proposes the experience, not only the picture: the
  first-second hook, the interaction and the game, turning a limit into the
  game where it can. It also turns a real person into a generic character in
  the same role.

## Consequences

Booths take longer and cost more to build: about 20 minutes each in the test.
A booth is what a visitor judges in one second, and what a participant shows
others, so that's the trade. A later pass could look at the preview's
screenshots after the smoke test and ask for one round of polish.
