# Barrel Brews and Fishing

Owned by [@adomeier](https://github.com/adomeier).

A cozy Minnesota ice fishing retreat with a barrel-aged stout brewery, at
dusk at the North Pole, in the diorama style.

- **The cabin**: a timber cabin with log walls, a dark green roof under
  snow, two warm windows and a lamp by the door with a wreath on it. Smoke
  curls up from its stone chimney, and Christmas lights along the eaves
  twinkle slowly. Snowy pines stand round it.
- **The barrels**: three big vintage oak barrels with iron hoops, snow on
  their lids and brass taps, labelled Bourbon, Brandy and Wine.
- **The lake**: a frozen lake with four fishing holes, an Adirondack chair
  in its own colour beside each (berry, mint, gold and violet), a rod
  propped by every hole and a red and white bobber bobbing in each. Now and
  then a fish leaps out of a hole on its own, and a slow band of light
  slides across the ice.
- **The dog**: a friendly golden retriever with a red collar, resting by the
  cabin door. It breathes slowly and wags its tail now and then; bring the
  pointer near and it lifts its head and wags harder.
- **The signs**: a rustic wooden sign reads "Barrel Brews & Fishing", with a
  smaller board under it: "The stouts are aged. The fish can wait."
- Snow falls gently over everything.

## Fishing

1. Tap a barrel to pick your stout. Its tap pours you a glass, and the card
   at the top left names your stout.
2. Tap one of the chairs by the ice to sit down. An angler in a berry hat
   takes the seat and your stout appears beside the chair.
3. Tap to jig the line. Some jigs get a bite a moment later: the bobber goes
   under, ripples spread and a "!" pops up by the hole. Tap while it's down
   to land the fish; wait too long and it gets away.

Catches are perch and crappie most of the time, walleye and northern pike
now and then, and, on rare occasions, a trophy muskie. Each catch is held up
on the line with a card naming its species and size in inches, and the
catch board at the top right counts your fish and keeps the biggest of the
visit. Tap another barrel or chair at any time to switch. Nothing is stored.

The stall on the map is a cabin with a pine roof and gold trim.

## The files

- `catch.ts`: the fish in the lake, how often each bites and how big it can
  be (`chance`, `fishFor`, `biggerOf`).
- `game.ts`: the game's rules (`newGame`, `castLine`, `biting`, `advance`),
  and `hints.ts` the line at the foot (`hint`, `catchText`).
- `angling.ts`: how the rod, the bobber and the glass look at each moment
  (`rodPose`, `landed`, `pourOf`).
- `layout.ts` says where the barrels, holes, chairs and dog stand, and which
  of them a tap lands on (`barrelAt`, `chairAt`).
- `cabin.ts` draws the cabin and its smoke, `scenery.ts` the pines, the
  signs and the snow, `barrels.ts` the barrels and the stout glass, `lake.ts`
  the ice, holes, bobbers and leaping fish, `fish.ts` each species,
  `chairs.ts` the chairs, rods and the angler, `dog.ts` the retriever,
  `fishing.ts` puts the ice together, and `hud.ts` the cards, the catch
  board and the hints. `brushes.ts` holds the booth's own shapes.

`catch.test.ts`, `game.test.ts`, `hints.test.ts`, `angling.test.ts` and
`booth.test.ts` test the rules and the drawing.

Preview it at `#/booth/adomeier`.
