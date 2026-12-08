# Booth craft

Whether a square's code follows the conventions the map's own code does, shown
as badges on its panel ([ADR 0029](../adr/0029-booth-craft.md)).

## Behaviour

- `node scripts/craft/check-square.ts <folder>` prints a square's badges and
  what to fix for the rest, and fails while anything is left.
- The factory runs it before finishing a booth or level, and the Claude Code
  Stop hook runs it on every square an agent changed.
- A level's squares share the level's README.
- `node scripts/craft/look-at-square.ts <folder> <out.png> [time] [x,y]
[--tap=<ms>,…] [--size=<px>]` draws one frame of a square as a PNG, with no
  browser and no dependency beyond Node, so a booth builder in the factory's
  sandbox can look at it (the build-a-booth skill's **See it before you
  finish**). It plays the square's `draw` every sixtieth of a second from 0 to
  `time` milliseconds (1000 by default, two minutes at most), as the map does,
  so what a square remembers between frames builds up, and pictures the last
  frame `size` pixels across (480 by default). With `x,y`, a 0 to 1 share of
  the square, the pointer hovers there, and presses there on the frame each
  `--tap` time falls in. Each frame is recorded with `drawingOf` from
  `src/test-support/recording-canvas.ts`, through a canvas that reads its
  settings back from a browser's defaults, keeps the last value a browser
  would keep and ignores one it would ignore, such as a font with no size or
  paint that is neither a colour nor a gradient the square made
  (`scripts/craft/canvas-settings.ts`, which replay follows too), brings them
  back with `restore`, answers `getTransform` with the transform drawn so far,
  keeping it through a call with a number that isn't finite as a browser does
  (`scripts/craft/transforms.ts`, which replay follows too), and measures text as it is
  drawn (`scripts/craft/live-context.ts`). A gradient a square makes once and
  keeps still paints on later frames (`scripts/craft/kept-gradients.ts`). The last
  is played onto a small rasterizer: paths, arcs, ellipses, curves, rounded
  corners, fills under either rule, strokes with their caps, mitred, round or
  bevelled corners and mitre limit, clips, transforms, alpha, hex and `rgb()`
  colours, and linear and radial gradients fixed where they were made. Text is
  drawn as one block a letter, squeezed into its `maxWidth`. Shadows, filters,
  dashes, images and blend modes are left out. The PNG is written with Node's
  own zlib. Like every `node scripts/….ts` command, it needs Node 22.18 or
  later, which runs TypeScript without a flag.
- Every build works out each square's badges from its own files
  (`squareCraft` in `scripts/build-data.ts`) and bakes them into the page. A
  square's panel shows the badges it earned under its owner, each with what it
  means on hover, and a link to how squares are checked. A square with none
  shows nothing: the panel never shows a badge it missed.

## Rules

- **small-files**: every code file has 200 lines or fewer.
- **tested**: there is a `.test.ts` that imports the square's own code.
- **documented**: the README has at least 15 words, and every export has a doc
  comment.
- **clear-names**: files are kebab-case, and no declared name is a generic one
  such as `data`, `temp`, `foo` or `utils`.
- The craft check never blocks a merge (enforced by: it isn't in
  `REQUIRED_CHECKS` in `scripts/booth-gate.ts`).
- Each rule (enforced by: scripts/craft/craft.ts, scripts/craft/craft.test.ts).
- A frame is drawn with no new dependency and no browser (enforced by:
  scripts/craft/look-at-square.test.ts and the tests beside each file it uses,
  run in Node by `npm test`).
- The panel shows only earned badges, as text (enforced by: src/craft-badges.test.ts,
  smoke/craft.spec.ts).

## Where it lives

`src/craft-badges.ts`, `scripts/build-data.ts`, `scripts/craft/craft.ts`, `scripts/craft/check-square.ts`,
`scripts/hooks/check-turn.ts`, `tessl.json` (the booth and level instructions),
`scripts/craft/look-at-square.ts` with `scripts/craft/frame.ts`,
`scripts/craft/replay.ts`, `scripts/craft/outline.ts`, `scripts/craft/corners.ts`,
`scripts/craft/coverage.ts`, `scripts/craft/stroke.ts`, `scripts/craft/paint.ts`,
`scripts/craft/lettering.ts`, `scripts/craft/live-context.ts`,
`scripts/craft/canvas-settings.ts`, `scripts/craft/transforms.ts`, `scripts/craft/kept-gradients.ts` and `scripts/craft/png.ts`
(a square's frame as a PNG),
`plugins/north-pole/skills/build-a-booth/SKILL.md` (where builders are told to use it).

## Tested by

`scripts/craft/craft.test.ts`, `scripts/craft/check-square.test.ts`,
`scripts/hooks/hooks.test.ts`, `scripts/build-data.test.ts`,
`src/craft-badges.test.ts`, `smoke/craft.spec.ts`, and the `.test.ts` beside
each of the frame's files in `scripts/craft/`.
