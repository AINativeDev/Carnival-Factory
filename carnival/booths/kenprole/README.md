# Rockefeller Center Christmas Rink

Owned by [@KenProle](https://github.com/KenProle).

Rockefeller Center in New York at night during Christmas, as a little
diorama on the snow at dusk.

- **The tree**: a giant evergreen fills the back of the plaza, hung with a
  few hundred rainbow and warm white lights that each twinkle slowly at their
  own pace, a glowing gold star on top. The bulbs near the pointer glow a
  little brighter.
- **The plaza**: tall Midtown towers with lit windows stand behind it, flags
  wave round the rink, and a shiny gold statue of Prometheus flies with his
  ring and his fire in front of a waterfall whose water keeps falling.
- **The rink**: six bundled-up skaters glide round the ice in a loop, a
  skater near the pointer waves, and a warm spotlight follows the pointer
  over the ice. Tourists along the rails hold their phones up and catch a
  photo now and then with a soft sparkle.
- **The cocoa stall**: a classic holiday market stall with a dark green and
  gold striped roof, mugs of hot chocolate under whipped cream steaming on
  its counter, and a tiny sign: "No double axels before cocoa".
- **Snow** drifts down over everything.

## How to play

Tap the rink and the skaters swing into a fast figure-eight, arms out and
spinning, while the big tree glows brighter and settles again after. Tap
just as the gold-coated skater crosses the gold star at the front of the
ice for a **perfect spin**. A round is five spins: the corner shows your
perfect spins and the best round of this visit, and after the fifth a tap
starts a new round. Nothing is stored. With nobody there, as on the map,
the skaters put on a figure-eight by themselves now and then.

The tree brightens once per show and fades slowly, and taps during a show
only sparkle, so nothing flashes however fast you tap.

## The files

- `rink-show.ts`: the rules, as plain functions: the loop, the figure-eight,
  the tree's flare, judging a spin and the round (`advance`, `tapRink`,
  `skaterAt`, `treeFlare`, `onMark`).
- `tree-lights.ts` and `tree.ts`: the bulbs and their twinkle, and the tree.
- `skyline.ts`: the night sky, the towers and the snowfall.
- `plaza.ts`: the waterfall, the statue, the ice, the star and the rails.
- `skaters.ts`, `crowd.ts` and `cocoa-stall.ts`: the skaters, the flags and
  tourists, and the stall.
- `hud.ts` and `lettering.ts`: the name, the score, the verdicts and the hint.
- `booth.ts` puts them together back to front. `booth.test.ts` and
  `tree-lights.test.ts` test the rules.

The booth stands on the map as a market stall with a dark green roof and gold
trim. Preview it at `#/booth/kenprole`.
