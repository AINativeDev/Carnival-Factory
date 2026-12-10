# All Things AI Launchpad

Owned by [@mrhinkle](https://github.com/mrhinkle).

A launch pad at the North Pole, in the diorama style at dusk. It is the All
Things AI logo, the letters AI with a rocket standing inside the A, built
out of snow and timber.

- **The gantry and the tower**: a big ice-blue letter A stands over a timber
  pad as the launch gantry, braced with timber, its inside in shadow so the
  stubby cream rocket with its gingerbread porthole and fins is the first
  thing you see. A tall ice-blue tower beside it makes the I, with five
  countdown lanterns down its front and a string of lights between the two.
- **The launch**: about every ten seconds the lanterns light one by one, the
  rocket lifts off on a gingerbread flame and a soft plume of sparkling snow,
  loops once among the stars over the mountains and settles back inside the A.
- **The crowd**: people in scarves and bobble hats, with two little robots
  among them, all holding steaming mugs of cocoa, throw their arms up at
  liftoff and again at touchdown. Hover over anyone and they wave back.
- **Mission control**: a snowman in headphones at a folding desk pulls the big
  lever at liftoff. At the workbench on the other side someone taps away at a
  little robot, which stands up and waves each time the rocket lands.
- **Playing**: tap the rocket on the pad to launch it early. While it is up it
  drops presents on tiny parachutes; tap one to catch it. The board by the pad
  counts the presents caught this visit. Nothing is stored.
- **The sign**: a tiny board on a post reads "T-minus ten sleeps".

The flame and the lights shimmer gently, and nothing flashes. The stall on the
map is a lighthouse with an ice roof and gingerbread stripes.

The files, split by what they are in the scene:

- `flight.ts`: the flight's timings and path (`rocketAt`, `lanternsLit`,
  `cheer`, `robotStanding`), all from the time since liftoff.
- `presents.ts`: where each present falls (`presentAt`, `presentsAt`,
  `presentHit`).
- `game.ts`: the rules (`newGame`, `catchUp`, `advance`, `onRocket`).
- `crowd.ts`: who stands where and who notices the pointer; `people.ts` draws
  them.
- `letters.ts`: the pad, the A and the I; `rocket.ts` the rocket, its flame,
  trail and plume; `mission.ts` mission control and the workbench; `sky.ts`
  the stars, snowfall and parachutes; `hud.ts` the signs, the counter and the
  name plate; `brushes.ts` the booth's own shapes.

`flight.test.ts`, `game.test.ts` and `booth.test.ts` test the rules and the
drawing.

Preview it at `#/booth/mrhinkle`.
