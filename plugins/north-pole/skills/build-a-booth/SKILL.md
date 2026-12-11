---
name: build-a-booth
description: "Build or change a participant's booth on the North Pole map so it wows a visitor in the first second: a hero scene that fills the square, something alive before they touch it, a reaction to their first pointer move and tap, and, wherever the request leaves room, a small game with a goal. Use when building a booth from an accepted booth request, however short the request is."
---

# Build a booth that wows in the first second

A visitor decides in one second whether a booth is fun. They open it from the
map, it fills the screen, and something must already be happening, and react
the moment they move or tap. A booth that only looks correct, a static picture
with a few shapes, has failed even when every check passes.

Read the booth rules in `AGENTS.md` (the booth section), `docs/style.md`,
`src/northpole/square.ts`, `src/northpole/theme.ts` and
`src/northpole/diorama.ts` first. Everything below works inside those rules:
the booth's own folder, theme colours, the sandbox, plain drawing code.

## Short requests are an invitation, not a limit

Most requests are a sentence or two. Read them for the idea and the feeling,
then make the most delightful booth that idea allows. Keep everything the
author asked for; add what makes it come alive. When the request can't be done
as written (no video, sound, network or links in a booth), build the closest
thing that keeps its spirit, and make that the hero.

## Study the best booths before you start

Open `carnival/booths/hamzaoza/` (Penguin Slide) and `carnival/booths/jedi4ever/`
(North Pole Night Run). Note how they split the work into small files (a scene,
the characters, the game rules, the HUD), keep game state small and move
everything from `time`, and how much detail goes into one frame. A booth that
wows is usually 600 to 1,200 lines across 6 to 12 files, with tests for its
rules. Three hundred lines is almost always too little.

## The first-second checklist

Every booth meets all of these. Check each before you finish.

1. **A hero fills the frame.** One clear subject takes up most of the square,
   drawn as lit volumes in the diorama style: tops, lit left faces, shaded right
   faces, soft shadows to the lower right, a warm pool of light. Never flat
   discs or rows of identical cubes standing in for things.
2. **It's alive before any touch.** At time zero something already moves:
   characters busy at something, light shimmering, snow, steam, a crowd. At
   least three things move at different rhythms, all from `time`, all gentle.
3. **The pointer gets a reaction.** Moving the pointer over the square changes
   something near it within a frame: a character looks at it, a light follows
   it, something leans or glows.
4. **The first tap is a small surprise.** A tap does something visible and
   satisfying where it landed: a burst, a jump, a reveal, a scene change. Use
   `pointer.presses` so every tap counts.
5. **Give it a goal when there's room.** Unless the request is plainly a quiet
   scene, add a tiny game the idea suggests: catch, collect, aim, keep
   something going. Show a score and the visit's best, a clear "tap to play"
   at rest, and an end with "play again". Keep the score in memory only.
6. **It reads at a glance.** The booth's name or idea is legible on its front
   (`theme` fonts), and a one-line hint says what to do.
7. **It reads small, too.** On the map the same drawing is tiny. The hero's
   silhouette and colours still tell what it is.
8. **Nothing flashes.** Lights chase or shimmer slowly; nothing blinks across
   the square (the flashing rule in `docs/style.md`).

## Never real people

Draw no real person's face, likeness or name, even when the request asks for
it: turn them into roles ("two podcast hosts", "the band"), with generic
characters and no name boards. Brands and products the author owns are fine as
words on a sign.

## See it before you finish

The factory's sandbox can't start a browser and has no SVG or PNG converter,
but you can still look. One command draws a frame of the booth as a PNG, with
plain `node` and nothing to install:

```sh
node scripts/craft/look-at-square.ts carnival/booths/<login> /tmp/booth.png [time] [x,y] [--tap=<ms>,…] [--size=80]
```

It plays the booth's frames from 0 to `time` milliseconds (1000 if left out,
two minutes at most), as the map does, so a game's steps and what it remembers
build up, and draws the last one. `x,y` puts the pointer over that share of
the square across and down, from 0 to 1, without pressing; `--tap` taps there
at each time listed, such as `--tap=500,900`. `--size` sets how many pixels
across (480 if left out). Open the PNG to look at it. Text shows as one block a
letter, and shadows, dashes, images and blend modes are left out, so judge
where words stand and how shapes and colours read, not the lettering. Look at
the frame at rest, under the pointer (`x,y`), just after a tap (a `--tap` a
little before `time`), mid-game and at the end (more taps and a later `time`),
at full size and at `--size=80`, and fix what you see: glows that wash over a
face, characters hidden behind scenery, text that overlaps, a silhouette that
doesn't read small. Don't write a script of your own for this, and never run
`npx tsx` or `vitest --root /` to draw a frame.

## Finish

- Split by concern into files under 200 lines, pure rules in plain exported
  functions with a `booth.test.ts` or similar beside them.
- `README.md` says what the booth shows, how to play, and stays true to the code.
- Before you finish, look at the first second again, as a visitor would, and
  fix whatever falls short of the checklist.
