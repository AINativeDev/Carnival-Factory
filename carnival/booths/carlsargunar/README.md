# Carlcod.es

Owned by [@CarlSargunar](https://github.com/CarlSargunar).

A developer's desk out on a snowy patch of the North Pole at dusk, with everything
a developer needs to build exciting things: a big monitor on its stand, a laptop,
a keyboard and mouse, a mug of hot coffee, a rubber duck, a desk lamp, a stack of
books, a little potted pine and sticky notes on the monitor's frame. In front of
it all is a big comfy violet swivel chair, with a little elf coder in a green
hoodie and headphones sitting in it. A sign hangs in the sky: **Carlcod.es**,
build exciting things.

- **At rest**, the monitor types its code line by line under a carlcod.es title
  bar, the laptop's terminal scrolls a build, the keys light under the coder's
  fingers, the coder nods along to the music, steam curls from the coffee, the
  duck bobs, the sticky notes lift in a draught and snow drifts down. Every few
  seconds a little bug wanders across the scene.
- **Point anywhere** and the desk lamp turns to shine its warm light there, the
  coder turns to look and the rubber duck faces the pointer.
- **Tap a bug** to fix it: a green tick, a ring of sparkles and "fixed!". A tap
  that misses leaves a puff of curly brackets.
- **The game**: the first tap starts a 30-second round. Bugs crawl out of the
  code, over the screen, along the desk and out on the snow, while the coder
  types at double speed. Tap each one before it gets away into production; a
  bug still out when the time is up gets away too. The bugs fixed, the visit's best, the bugs that got away and the
  time left show at the foot of the scene, and the monitor's status line counts
  the tests passing. A tap after the round ships again. Nothing is stored.

On the map it stands as a log cabin with a violet roof and mint trim: a cosy
home office.

The rules are plain functions with tests beside them in `booth.test.ts`:

- `bugs.ts`: when each bug hatches, the trail it crawls, which bug a tap lands
  on and the wanderer at rest (`hatchOf`, `bugAt`, `bugsOut`, `bugUnder`,
  `wanderer`).
- `game.ts`: the round, the score, the bugs that got away and playing again
  (`advance`, `escaped`).

`screens.ts` draws the monitor and the laptop, `desk.ts` the desk, the books and
the keyboard, `gear.ts` the lamp, the mug, the duck, the potted pine and the
sticky notes, `coder.ts` the chair and the elf in it, `critters.ts` the bugs and
what a tap leaves, `air.ts` the steam and the snow, `hud.ts` the sign and the
words, `brushes.ts` the shapes they share, and `booth.ts` puts them together.

Preview it at `#/booth/carlsargunar`.
