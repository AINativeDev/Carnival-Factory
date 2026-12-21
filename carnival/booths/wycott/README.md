# Margarete's Milk Mugs

Owned by [@wycott](https://github.com/wycott).

A Christmas-market chalet on a snowy slab at dusk, with a berry roof under
thick snow, icicles, string lights and a striped awning over its warm serving
hatch. Behind the counter two children, a girl in a dirndl and a boy in
lederhosen and an alpine hat, dance all the time to their own beats, and the
notes of their silent carol float up over the roof. A copper pot of hot milk
steams on the counter beside four mugs, each painted with a little Christmas
scene: a tree, a star, a snowman and a candle. A crate on the snow holds more
painted mugs to take home (pretend ones: nothing is ever paid for).

## How to play

- An elf customer waits at the front, with their order in a bubble: one of
  the painted mugs and a flavour, chocolate, nutmeg or cinnamon.
- Tap that mug on the counter. It lifts and steams, and the child nearest it
  holds up the jug to pour.
- Then tap the jar of that flavour on the barrels by the snow. The right mug
  with the right flavour serves the order: hearts fly and the customer jumps
  for joy. Anything else spills the milk, and you pick a mug again.
- Serve three orders to finish a round. The corner shows a star for each one
  served and the fastest round of this visit, kept only for the visit.
- The children watch the pointer, a mug or jar under it glows, and a tap on
  nothing sends up a burst of notes.

## The code

- `layout.ts`: where everything stands, and `targetAt`, which mug or jar a
  tap lands on.
- `game.ts`: the rules (`orderFor`, `tap`, `advance`), the booth's one memory.
- `chalet.ts` draws the chalet, `counter.ts` the counter, the milk pot and the
  crate, `children.ts` the dancers, `mugs.ts` the mugs and jars,
  `customer.ts` the customer and their order, `effects.ts` the steam, notes,
  snow and bursts, and `hud.ts` the sign, score and hints.
- `booth.ts` puts them together; `booth.test.ts` tests the rules
  and `view.test.ts` what the visitor is told and sees.

Preview it at `#/booth/wycott`.
