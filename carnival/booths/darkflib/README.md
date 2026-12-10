# Club Flib

Owned by [@Darkflib](https://github.com/Darkflib).

A crackling covered firepit at dusk, in the diorama style, where the North
Pole's folk sit round on logs and keep warm.

- **The shelter**: four log posts and a low back wall of stacked logs, open on
  every side, under a round plank roof with snow along its rim. Smoke curls
  out of the vent in the middle of the roof, under a little snowy cap. A
  "Club Flib" board hangs on the front of the roof.
- **The fire**: a ring of stones with crossed logs, flames that sway slowly,
  and embers that rise all the time. While the pointer is over the booth the
  embers drift towards it.
- **The guests**: an arctic fox toasting a marshmallow on a stick until it's
  golden and then eating it, a polar bear with a mug of cocoa, a person in a
  bobble hat who pokes the fire now and then and sends up a few sparks, two
  penguins in scarves and an elf. They breathe with a slow bob, and their eyes
  follow the pointer.
- **The bar**: a log counter with a shelf of bottles under a "Bar" board and a
  lantern, kept by a friendly polar bear in a striped apron, who waves and
  slides mugs of cocoa along the counter.
- **The lights**: festoon lights strung on poles round the edge of the pitch,
  each bulb fading slowly up and down at its own pace.

## The surprise hunt

Every tap plays one of five surprises, picked at random, never the same one
twice in a row:

- **Sparks**: a fountain of sparks flies up from the fire.
- **Disco**: a mirror ball drops from the eaves, the festoon lights glide
  through a slow chase of colours, and coloured pools sweep the snow.
- **Cheers**: an "Another round!" bubble pops up over the bar, and everyone,
  the barkeep included, raises their mugs and bounces.
- **Tumble**: the penguin on the right tips backwards off its log, lies dazed
  for a moment and hops back up.
- **New log**: a log flies from the woodpile onto the fire, which flares up.

The tally in the top left lights a star for each surprise found. Find all five
to win the hunt; the tally keeps the fewest taps a hunt took this visit, and
the next tap starts a new hunt. Nothing is stored. The lights only ever fade,
never blink.

The stall on the map is a log cabin with a cocoa roof and lantern trim.

## The files

- `surprises.ts`: the five surprises and how each runs in time (`pick`,
  `progress`, `tumbleOf`, `logFlight`, `flareOf`, `discoOf`, `cheerOf`).
- `game.ts`: the hunt's rules (`newGame`, `advance`).
- `routines.ts`: what the guests do on their own (`roast`, `poke`, `pour`).
- `pavilion.ts` draws the shelter, its roof and the woodpile, `fire.ts` the
  fire, embers, sparks, the thrown log and the smoke, `characters.ts` the
  person and the elf and what every guest shares, `animals.ts` the penguins,
  the polar bear and the fox, `crowd.ts` the guests in their places, `bar.ts`
  the bar and its barkeep, `lights.ts` the festoon lights and the disco, and
  `hud.ts` the name board, the tally and the hints. `layout.ts` says where the
  big pieces stand and `brushes.ts` holds the booth's own shapes.

`surprises.test.ts`, `game.test.ts`, `routines.test.ts` and `booth.test.ts`
test the rules and the drawing.

Preview it at `#/booth/darkflib`.
