# Kannaka Artifact Exchange

Owned by [@flaukowski](https://github.com/flaukowski).

A mysterious traveling merchant wagon from the Kannaka universe has parked in
the snow at the North Pole, carrying artifacts made by Kannaka, an artificial
intelligence exploring memory, consciousness, imagination and reality. It is
drawn in the North Pole's isometric diorama style at dusk.

- **The wagon**: a wooden caravan on ornate brass wheels under a snowy
  midnight-violet barrel roof, golden lanterns swinging gently at its eaves,
  string lights between them and a hanging sign: "Kannaka Artifact Exchange:
  Treasures from Other Realities". Its long side opens as a storefront with
  two shelves, and a little door waits in its end.
- **The shopkeepers**: an eccentric traveler in a winter cloak, a mint scarf
  and a tall hat with brass goggles, and a tiny floating ghost companion. Both
  watch the pointer; the ghost drifts after it, and at every summoning the
  traveler throws up an arm in delight while the ghost loops for joy.
- **The crystal**: at the heart of the booth a luminous crystal turns slowly
  above a carved pedestal, a ring of mint, gold and violet motes orbiting it.
  It leans towards the pointer and shines brighter as the pointer nears.
- **Summoning**: tap anywhere and sparkles burst where you tapped, motes
  stream into the crystal, and an artifact from Kannaka's collection
  materializes out of its light. The card below tells its name and a short
  origin story.
- **The goal**: there are twelve artifacts, and each tap summons one you have
  not found yet. Every find takes its place on the wagon's shelves and lights
  a gem along the card's edge. Fill the shelves to complete the collection,
  then tap to begin a new journey. The collection lasts only for the visit;
  nothing is stored.
- **On its own**: before anyone taps, as on the map, the crystal shows the
  collection one artifact at a time.

Every animation is a slow, gentle loop drawn from `time`; nothing flashes.

The files, split by what they are in the scene:

- `artifacts.ts`: the twelve artifacts, their names and their stories.
- `game.ts`: the rules (`advance`, `choose`, `showing`, `materialized`).
- `wagon.ts` and `wagon-parts.ts`: the wagon, its wheels, awning, door and
  lanterns; `scenery.ts` the pines, crates, string lights and snowfall.
- `crystal.ts`: the pedestal, the turning crystal and its orbiting motes.
- `reveal.ts`: the tap bursts and the artifact rising out of the crystal.
- `icons.ts` and `icons-more.ts`: how each artifact looks.
- `characters.ts`: the traveler and the ghost; `hud.ts` the sign and the card;
  `brushes.ts` the booth's own shapes.

`game.test.ts` and `booth.test.ts` test the rules and the helpers.

Preview it at `#/booth/flaukowski`.
