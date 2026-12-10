# Candy Apples

Owned by [@NejcS](https://github.com/NejcS).

A simple candy apple stand under a red and white striped canvas roof, on a
snowy patch of the North Pole at dusk. Behind it is a little orchard: a big
apple tree and a small one, hung with red and yellow apples. Every apple picked
from them flies into the pot of cinnamon glaze on the counter, comes back out
coated in cinnamon and sugar on a wooden stick, and is handed over the counter.

- **At rest**, the leaves stir and the apples sway in the breeze, the glaze
  bubbles and steams, snow drifts down and the bulbs under the roof shimmer.
  Every few seconds the stand picks an apple on its own and glazes it for the
  elf at the counter, who cheers when it arrives.
- **Point at an apple** and it glows and swells, ready to pick. The elf's eyes
  follow the pointer.
- **Tap an apple** to pick it: a puff of cinnamon sugar, and off it goes
  through the pot and onto its stick.
- **The game**: the first tap starts a 30-second round. The elf's speech
  bubble shows the colour they want, red or yellow. Pick that colour for a
  point: the score goes up at once and a new elf steps up with a new order,
  while the candy apple is glazed and handed over the counter. Pick the wrong
  one and it is glazed all the same but goes on the rack, and the elf shakes
  their head. A picked apple takes a moment to grow back.
  The score, the best of this visit and the time left show at the foot of the
  scene, and a tap after the round plays again. Nothing is stored.

On the map it stands as a market stall with a berry and snow striped roof.

The rules are plain functions with tests beside them:

- `orchard.ts`: where each apple hangs, its colour, which one a tap picks and
  the guests' orders (`appleUnder`, `orderFor`).
- `flight.ts`: a picked apple's trip from its branch through the pot to its
  stick (`flightAt`).
- `game.ts`: the round, the score, regrowing apples and the stand's own picks
  at rest (`advance`, `ripeness`, `showOff`).

`tree.ts` draws the orchard, `stand.ts` the counter, pot and rack, `awning.ts`
the striped roof and sign, `candy.ts` one apple plain or glazed, `trips.ts`
the apples on their way, `guest.ts` the elf at the counter, `air.ts` the snow,
steam and sugar, `hud.ts` the words, and `booth.ts` puts them together.

Preview it at `#/booth/nejcs`.
