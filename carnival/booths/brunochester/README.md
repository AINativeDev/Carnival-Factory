# Churros Booth

Owned by [@BrunoChester](https://github.com/BrunoChester).

A churro cart out in the snow at dusk, drawn as a little diorama. Three giant
sugared churros, dipped in chocolate, stand in a striped paper cup on the
cart's roof so everyone can see what's sold here. They sway gently and lean
towards the pointer.

- **The cart**: a wooden cart on wheels with a striped roof, string lights, a
  lantern, a striped awning over the serving hatch and CHURROS painted along
  its foot. On the map it stands as a food truck with a gingerbread roof.
- **The churro maker**: an elf in the hatch works the tongs over a pot of
  bubbling oil, with steam curling up, and keeps an eye on the pointer.
- **The queue**: a penguin in a mint scarf waits in front, waving a flipper
  and watching the pointer. It hops for joy whenever a churro is caught.
- **The snowy surroundings**: pines, drifts, a snowy bench and a crate of
  churros cooling off, with snow falling over it all.
- **The pointer** shakes sugar from a little shaker wherever it goes.

**How to play:** tap to start. For 30 seconds the elf flips churros into the
air from the fryer, faster as the round goes on. Tap a churro before it lands
in the snow to catch it. The score and the time left show at the top, and the
best catch of this visit is kept beside the score (nothing is stored). At the
end, tap to play again. While nobody plays, churros fly up now and then for
show.

The files:

- `flight.ts`: when each churro is launched and the arc it flies
  (`launchOf`, `churroAt`, `churrosOut`, `churroUnder`, `dropped`, `demoOut`).
- `game.ts`: the round's rules, catching and the best (`advance`, `newGame`).
- `churro.ts`: the churro itself, drawn for the giant ones and the flying ones.
- `cart.ts` and `roof.ts`: the cart, its hatch, awning, lantern, roof and the
  three giant churros.
- `vendor.ts` and `customer.ts`: the elf with the fryer, and the penguin.
- `scenery.ts`, `air.ts` and `hud.ts`: the snowy surroundings, what moves
  through the air, and the words.
- `game.test.ts` and `booth.test.ts` test the rules and the drawing's helpers.

Preview it at `#/booth/brunochester`.
