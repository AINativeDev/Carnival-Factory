# Hot Chocolate Booth

Owned by [@sk01](https://github.com/sk01).

Vending the best virtual hot chocolate in town. A tall gingerbread-coloured
vending machine stands on a slab of snow at dusk, in the
[diorama style](../../../docs/style.md). Its cream sign says **HOT CHOCOLATE**
and **best in town**, string lights shimmer along its top, a big striped mug
steams on its roof, a thermometer bobs and the flavour buttons glow in turn.
In its lit hatch a glass mug fills with cocoa you can watch rising through the
glass. A barista elf in a red coat waves beside it, and two customers bob on
their toes in the queue, all of them turning their eyes to the pointer. Snow
falls over everything, the steam leans towards the pointer and a warm light
follows it.

## Perfect Pour

1. With nobody playing, the machine pours its own cups, and the foot of the
   square says **Tap to pour your own!** A tap starts a round of six cups.
2. Each mug slides in, the machine gurgles for a moment, then cocoa runs from
   the spout. Tap to stop the pour as close to the gold line as you can.
3. Right on the line is **Perfect!**, three stars, with whipped cream, three
   marshmallows and a candy cane. A little off is **Great!** (two stars, cream
   and two marshmallows) or **Good** (one star, one marshmallow). Too far off
   is **Too little** or **Too much**, and a pour left to run reaches the brim
   and is **Spilled!** in a puddle on the tray.
4. Each cup pours a little faster than the last. The board in the corner shows
   the round's stars, the visit's best and a mug for each cup, coloured by how
   it went.
5. After the sixth cup a card gives the round's stars out of 18 and the best of
   the visit, and **Tap to pour again** starts another round. Left alone, the
   machine goes back to pouring by itself.

Every tap throws a little burst of marshmallows and sprinkles where it lands,
and the barista cheers a perfect or great pour. The score lives only in
memory for this visit; nothing is stored. Lights shimmer slowly and nothing
flashes.

## The files

- `booth.ts`: the square, painting the scene back to front.
- `pour.ts`: the game's rules (`advance`, `judge`, `levelOf`, `fillTime`).
  A late frame judges each spill and serve at its own moment before its taps.
- `machine.ts`: the vending machine; `mug.ts`: the glass mug, its cocoa, the
  stream and the toppings; `elves.ts`: the barista and the queue; `steam.ts`:
  the steam, the snow and a tap's burst; `hud.ts`: the board, the hint, the
  verdicts and the end card; `brush.ts`: the shared strokes.
- `booth.test.ts` tests the rules, and `scene.test.ts` the drawing's motion
  and a whole round drawn frame by frame.

Its stall on the map is a food truck with a cocoa roof and cream trim.

Preview it at `#/booth/sk01`.
