# Lamplight Harbour

Owned by [@TheTechOddBug](https://github.com/TheTechOddBug).

A night harbour at the North Pole, as a small diorama on a slab of snow, in
the dark mood with one warm pool of light (the `chiaroscuro` scene), so the
lighthouse's beam is the star. On the map it stands as a lighthouse with a
berry roof and snow stripes.

- **The lighthouse** stands tall on an iceberg at the left, striped snow and
  berry, with a berry roof. Its great lamp turns in the lantern room, and its
  warm beam sweeps slowly over the dark water.
- **The keeper**, a walrus in a berry bobble hat, stands on the gallery and
  waves. It leans over to look wherever the pointer is, and gives a thumbs-up
  to every penguin who makes it home.
- **The harbour**: penguins in scarves paddle tin bathtubs in from the open
  water at the back, each with a lantern on a pole. Buoys glow, ice floes
  drift along the front, northern lights ripple green and violet overhead,
  and snow falls softly. Everything moves in gentle loops; nothing flashes.
- **The dock** at the right has a cocoa hut with a lit window and steaming
  mugs, a string of lights, a sign that reads "Home is where the cocoa is",
  and the penguins who made it, standing on the pier.

## Guide the penguins home

Move the pointer, or touch, to turn the beam; it follows wherever you point.
Penguins caught in the light cheer, and their lanterns glow warmer. Keep the
beam on a bathtub for about a second (a ring of light fills over it) and its
penguin spots the dock and paddles straight there. Each bathtub keeps to its
own lane from the back of the harbour to the floes at the front, so a beam
held still only lights the lanes it points along: you have to turn it to find
the others.

A bathtub left in the dark wanders into the floes and bumps back out to sea.
The three lanterns on the iceberg show how many may still get lost. A tap
fires a slow gold flare that lights everything near it for a moment; the dot
in the corner shows when the next one is ready.

Every penguin home adds a ribbon to the aurora, which grows wider and brighter
the more are home. A round lasts a minute, or until the last lantern goes out,
and ends with a dawn sky, your score, the best of this visit and "Tap to sail
again". The score lives in memory only; nothing is stored. While nobody plays,
as on the map, the beam sweeps on its own and the rounds start over by
themselves; your first tap takes the round over, with a flare where you tapped.

## The code

The rules are plain functions, each with its tests beside it:

- `harbour.ts`: where the lamp and the dock are, the beam's sweep and aim,
  and what the beam and a flare light (`harbour.test.ts`).
- `lanes.ts`: the lanes the bathtubs sail along, from the lamp's point of view
  (`lanes.test.ts`).
- `boats.ts`: each bathtub setting out, wandering, spotting the dock and
  paddling home or straying into the floes (`boats.test.ts`).
- `game.ts`: the round, the lanterns, the flare, the score and the best, and
  playing a late frame's missed time before its taps (`game.test.ts`). A late
  frame steers all the time it missed as the beam was steered then, and its
  pointer turns the beam from the next frame on. Each step
  judges the bathtubs, the dawn and the last lantern in the order they happened
  (`timing.test.ts`).

The drawing is split by what it shows: `sky.ts` (night, aurora, snow, dawn),
`water.ts` (water, floes, buoys, the beam and the flare), `lighthouse.ts`,
`keeper.ts` (with `keeper.test.ts`), `dock.ts`, `penguins.ts` and `hud.ts`.
`booth.ts` puts them together back to front.

Preview it at `#/booth/thetechoddbug`.
