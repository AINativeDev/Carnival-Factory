# Icicle Invaders

Owned by [@graifar-pub](https://github.com/graifar-pub).

A fairytale ice cave at dusk. Through its arched mouth the northern lights
ripple over far mountains, a crescent moon and a little ice castle with warm
windows. Glowing crystals breathe slowly on the faceted ice walls, fairy dust
drifts up, and the ceiling is hung with icicles. Some of them don't stay put.

- **At rest**, an icicle trembles loose every couple of seconds, and the little
  elf in the violet pointed hat strolls about the cave and knocks each one out
  of the air with a snowball, in a burst of ice and sparkles. Their eyes follow
  the pointer.
- **The game**: the first tap starts a 30-second round. Icicles tremble at the
  ceiling, then drop, closer together and faster as the round goes on.
  - **Point low in the cave**, over the floor, and the elf runs there (or use
    the left and right arrow keys).
  - **Hide behind the ice rocks**: an icicle that falls on a rock shatters on
    it. Each one cracks the rock a little; the third breaks it to a heap of
    shards that grows back into a rock after a few seconds.
  - **Tap an icicle** to throw a snowball and shatter it for a point (Space,
    Enter or the up arrow throws at the lowest icicle over the elf's head). A
    tap on nothing just throws a puff of snow.
  - **Don't get hit**: the elf has three hearts. An icicle landing on them
    costs one and leaves them dazed for a moment. Lose all three and the round
    ends early.
- The score, the best of this visit, the hearts and the time left show at the
  foot of the cave. At the end it says whether you made it through, and a tap
  plays again. Nothing is stored.

On the map it stands as an igloo with an ice roof and violet trim.

The rules are plain functions with tests beside them:

- `icicles.ts`: where the ceiling, the floor and the rocks are, and each
  round's fixed schedule of icicles (`icicleAt`, `tipAt`, `rockOver`), with
  the cave's own show at rest (`restIcicle`, `restElf`).
- `round.ts`: what the booth remembers, and the round brought up to date,
  each icicle landing on a rock, the floor or the elf at its own time
  (`settle`, `landing`, `elfAt`).
- `game.ts`: each frame's pointer, keys and taps (`advance`, `aimAt`).
- `air.ts`: what is in the air at one moment (`restAir`, `roundAir`).

`cave.ts` draws the walls, ceiling, crystals and floor, `opening.ts` the night
beyond the mouth, `rocks.ts` the ice rocks, `elf.ts` the elf, `falling.ts` the
icicles, snowballs and bursts, `hud.ts` the sign and the words, `brushes.ts`
the shapes they share, and `booth.ts` puts them together. `booth.test.ts` and
`game.test.ts` test the rules.

Preview it at `#/booth/graifar-pub`.
