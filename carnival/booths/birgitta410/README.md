# Feuerzangenbowle

Owned by [@birgitta410](https://github.com/birgitta410).

A giant copper kettle of punch at dusk, as tall as a two-storey house,
steaming in a little Franconian market square, in the diorama style.

- **The kettle**: it stands in a stone fire pit with logs glowing and low
  flames licking its bottom, its copper lit on the left and dark on the right,
  with riveted bands and "Feuerzangenbowle" painted on a plaque round its
  belly. Red punch fills it, and steam curls up from it all the time.
- **The gallery**: a wooden gallery runs round the rim, with a ladder up from
  the snow, a railing whose string lights chase slowly along it, and a rum
  barrel at the back. A big iron fire-tongs rack lies across the kettle with a
  sugarloaf in its middle.
- **The pour**: every twelve seconds the elf on the gallery dips its
  long-handled ladle into the rum barrel and pours it over the sugarloaf. The
  sugarloaf catches a soft blue-and-gold flame that flickers slowly and never
  flashes, and golden caramel drips fall through the rack into the punch, each
  with a small ripple. When the sugarloaf has melted a fresh one drops onto
  the rack, the elves in the queue raise their mugs together and a "Prost!"
  bubble pops up.
- **The town**: snowy half-timbered houses with warm windows stand round the
  square, and on a hill behind is the dark outline of a castle with one lit
  window.
- **Little details**: a chalkboard menu that says "Punsch · Kinderpunsch ·
  Lebkuchen", a tiny Nuremberg prune-man (a Zwetschgenmännla) on the counter,
  and a robin asleep on the kettle's warm rim, who wakes and looks round when
  the pointer comes near. The elves' eyes follow the pointer too.

## Ladle Pour

Tap to start a round. The elf's ladle swings slowly back and forth over the
kettle: tap when it's right over the sugarloaf. A well-timed pour soaks the
sugar for a big, steady flame and nine caramel drips; a slightly off pour
gives a small flame and four drips; a miss splashes the rum onto the gallery
and the elf shrugs. Each drip adds 200 litres to the chalkboard, which counts
up towards 9,000, the total of five perfect pours. A round is five
sugarloaves, one pour each, and the ladle swings a little faster each time.
The board keeps the best total of the visit; nothing is stored. On the map,
and when nobody plays, the elf pours on its own every twelve seconds.

The stall on the map is a chalet with a berry roof and cream trim.

## The files

- `pour.ts`: one pour and what follows from it in time (`judge`, `flame`,
  `sugarloaf`, `dripLandings`, `prost`, `splash`, `shrug`).
- `ladle.ts`: the ladle's swing and the elf's own pours (`autoPour`,
  `swingOffset`, `ladleAt`).
- `game.ts`: the game's rules (`newGame`, `advance`, `readyAt`, `litresOf`,
  `stageOf`).
- `town.ts` draws the houses and the castle, `kettle.ts` the fire pit, the
  kettle and the punch, `gallery.ts` the gallery, ladder and barrel, `fire.ts`
  the rack, the sugarloaf, its flame, the drips and the steam, `elf.ts` an elf,
  `pourer.ts` the pouring elf and its ladle, `market.ts` the menu, the counter,
  the queue and the robin, and `hud.ts` the chalkboard and the hints.
  `layout.ts` says where the big pieces stand and `brushes.ts` holds the
  booth's own shapes.

`pour.test.ts`, `ladle.test.ts`, `game.test.ts` and `booth.test.ts` test the
rules and the drawing.

Preview it at `#/booth/birgitta410`.
