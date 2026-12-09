# Magical Toffee Apples

Owned by [@esdaniel](https://github.com/esdaniel).

A candy-cane cart of magical toffee apples on a snowy patch of the North Pole
at dusk. Each glossy red apple, under its golden toffee glaze, holds a
feel-good spell, such as "Everyone stop and party!", "Giggles for all!" or
"Hugs all round!".

- **At rest**, the apples bob on the counter, the pot of toffee bubbles,
  sparkles drift up through the air and three elves sway beside the cart.
  Every few seconds an apple lets out a spell of its own, and every so often
  the whole cart vanishes in a puff of snow and stars and pops up on another
  part of its patch.
- **Point at an apple** and it glows, with its spell shown on a scroll below it.
- **Tap an apple** and its spell bursts out in sparkles, its words rise over
  the sky, and the elves stop what they're doing and party. The apple grows
  back a moment later with a new spell.
- **The game**: the first tap starts a 30-second round. The cart hops quicker
  now, so catch it wherever it lands and cast as many spells as you can. The
  spells you've cast, the best of this visit and the time left show at the
  foot of the scene, and a tap after the round plays again. Nothing is stored.

The cart only ever moves round its own scene; the booth keeps its spot on the
map, where it stands as a market stall with a berry roof.

The rules are plain functions with tests beside them:

- `hops.ts`: where the cart stands and when it puffs away (`cartAt`, `spotAfter`).
- `apples.ts`: where each apple is, which one a tap picks and its spell.
- `game.ts`: the round, the score and the party a spell starts (`advance`).
- `show-off.ts`: the spells the cart casts on its own while nobody plays.

`cart.ts` and `awning.ts` draw the cart, `fruit.ts` the apples, `elves.ts` the
elves, `magic.ts` the sparkles, puffs and spells in the air, `hud.ts` the words,
and `booth.ts` puts them together.

Preview it at `#/booth/esdaniel`.
