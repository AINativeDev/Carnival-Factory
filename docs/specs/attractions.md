# Attractions

Attractions are the North Pole's own squares round the town square, such as
the ferris wheel. Nobody owns them, and only maintainers change them.

## Behaviour

- Every folder in `carnival/attractions/` with an `attraction.ts` is an
  attraction. It stands on a 3 by 3 spot in the rings round the town square.
  Today's spots are pinned in `src/northpole/spots.json`.
- It opens at `#/attraction/<id>`, and the map shows it at
  `#/?attraction=<id>`. Each attraction stands on the home map as what it is,
  the `landmark` its own `stall` asks for (`LANDMARKS` in
  `src/northpole/stall-style.ts`, drawn by `src/northpole/landmarks.ts` and
  the `landmark-*.ts` files, [ADR 0042](../adr/0042-attractions-stand-as-what-they-are.md)):
  - Ferris Wheel: `big-wheel`, a big wheel turning slowly with lit cars on an A-frame;
  - Reindeer Carousel: `merry-go-round`, reindeer going round under a striped canopy;
  - Santa's Big Top: `big-top`, a tall striped tent with two peaks and flags;
  - Sleigh-Ride Coaster: `coaster`, a hill of track on supports with a sleigh running it;
  - Frozen Pond: `ice-rink`, an oval of ice with a low rail and skaters;
  - Gingerbread Fun House: `gingerbread-house`, icing, gumdrops and a wonky roof,
    its name on a tall board that wraps onto two lines, with elves queueing and
    waving a ticket, a candy-cane lamp, gumdrop string lights, a pennant and
    chimney smoke (`src/northpole/landmark-gingerbread-life.ts`);
  - Hot Cocoa Stand: `cocoa-hut`, a round hut with a giant steaming mug on its roof;
  - Snowball Toss: `game-stall`, a counter, targets and a snowball pile, with an
    elf throwing at the targets, two more queueing with tickets, pennants,
    candy-cane prizes and a lamp under the hood;
  - The Academy: `schoolhouse`, with a bell tower and lit windows;
  - The Recording Studio: `studio`, with a glowing ON AIR sign, a dish and an antenna;
  - The Factory: `tower`, a brick tower 165 px tall over its hall with its
    `letters`, TESSL, down the front as a green neon sign: each letter a
    Tessl-green tube on a dark backing with a wide glow, a tight one and a
    pale core, flickering softly, the fourth buzzing dim now and then
    (`src/northpole/tower-letters.ts`); lit windows and smoke from a chimney
    on the hall's roof (`src/northpole/tower.ts`); and in the middle of its
    roof a snow globe: tessl.io's own mark standing still on a snowdrift under
    glass, lit as a cube in Tessl green, on a wooden base with a gold band
    (`src/northpole/snow-globe.ts`, `src/northpole/tessl-mark.ts`). Every 9
    seconds the globe tips on its base and its snow is tossed up and drifts
    down; with the pointer over The Factory or the player at its door it shakes
    harder, every 3 seconds (`src/northpole/snow-globe-shake.ts`).

    The globe is a toy of its own on the map (`src/northpole/map-globe.ts`).
    A click or tap on it plays with it and never goes inside; anywhere else on
    the tower, or E or Enter, still opens The Factory. Over the globe
    The Factory's hover tag stays hidden and a "Shake me" tag shows just above
    the glass instead (`src/northpole/map-tag.ts`). Clicks count as a run while each
    comes within 2 seconds of the one before (`src/northpole/globe-play.ts`):
    each rocks it harder (0.2 radians plus 0.06 for each click so far), swirls
    its snow faster, loosens and rattles the mark's six pieces
    (`src/northpole/tessl-mark-pieces.ts`) and grows an `aurora` glow inside
    the glass, whose rim turns green once it's wound. When the clicks stop,
    the tension holds 1.4 seconds and dies away over 0.6. The fifth click
    bursts it, over 2.6 seconds: a white flash and its hardest rock (0.42), the
    pieces flying apart and spinning, then snapping exactly back into the logo
    with a ring of green sparkles, a puff of snow out of the top that falls
    over the roof (`src/northpole/snow-globe-burst.ts`), and a bright chase
    down the neon sign from T to L. The map keeps only the run's click times
    and the burst's; the canvas's `data-globe` says `still`, `wound-<clicks>`
    or `burst`. Nothing on the page covers the globe, so a click on it always
    reaches it: while The Factory's call to action shows, the camera looks
    high enough for the whole globe and the prompt over it (`globeFraming`),
    and the prompt also keeps clear of the globe wherever the camera is. With sound switched on, each click clinks and rattles
    and the burst whooshes and chimes (see map-and-world.md;
    [ADR 0073](../adr/0073-sound-off-by-default.md); enforced by:
    src/northpole/globe-play.test.ts, src/northpole/map-globe.test.ts,
    smoke/snow-globe.spec.ts).

  Every landmark still shows the attraction's own drawing, framed in gold
  under its name board, because the map opens a square's frame only when it
  paints it (`src/northpole/landmark-parts.ts`). An attraction with no
  `stall` stands as a pavilion with its drawing on the front. A booth's or a
  level square's `landmark` is dropped (`stallFor`), and a level's square
  stands as its stall, signed by nobody. Its hover tag names no owner, and inside, the North Pole's emblem
  (a gold star on a red disc) stands where a booth shows its owner's portrait.

- Inside, the visit panel says attractions belong to the
  North Pole and offers "Get a booth" beside it.
- The ferris wheel is the Booths panel's Featured square.
- Inside, every attraction is a mini game: a score, a challenge that rises,
  an end card with the best of the visit, a tap to play again, and a demo that
  plays itself while nobody does, which is what the map shows. Each one's
  README says how it plays:
  - Santa's Big Top, Juggling Elf: tap each falling bauble to toss it back up;
    a ringside elf throws in another every 5 catches; a drop ends the act.
  - Hot Cocoa Stand, Cocoa Rush: build each elf's order from five topping
    buttons, in order, before their patience runs out; three walk-offs end the
    shift.
  - Ferris Wheel, Boarding Time: tap as an empty car passes the gate to board
    the next elf; a full wheel earns a lap bonus; three misses close the ride.
  - Frozen Pond, Curling: drag back and let go to throw, tap to sweep; five
    stones an end, three ends, wind each end.
  - Gingerbread Fun House, Icing Echo: tap back the tune the house lights on
    its windows, door and gumdrop; it grows each round, and the mirrors swap
    notes from round 4. Each right note sticks a treat on the house.
  - Reindeer Carousel, Ring Grab: tap as your reindeer passes the brass arm to
    grab its ring, silver or gold; three misses end the ride.
  - Sleigh-Ride Coaster, Boost & Brake: hold to push, let go to coast; too
    fast over a crest flies the sleigh off the rails; catch presents in the air.
  - Snowball Toss: three rounds of eight snowballs at the sliding tin snowmen,
    with wind, combos and a gold snowman.
  - The Factory, the Recording Studio, the Academy and AI DevCon have their own
    games, which open their links from inside
    ([ADR 0058](../adr/0058-tessl-places-open-as-booths.md)).
- The Factory, The Academy and The Recording Studio are landmarks: with
  `levels` on, opening one from the map, by a click, E or Enter, takes the
  sleigh into the North Pole's level of the same id rather than into a room.
  With `levels` off, as on the live site, the Factory, the Academy and the
  Studio open their own rooms like any booth, each an interactive piece whose
  panel has its links out ([ADR 0058](../adr/0058-tessl-places-open-as-booths.md)). `#/attraction/<id>`
  still shows its room, whose panel has a link to take the sleigh inside
  ([ADR 0035](../adr/0035-north-pole-levels.md)). The Academy (spot 10) is a
  schoolhouse with a swinging bell, and The Recording Studio (spot 11) a
  studio with a glowing ON AIR sign. None has a platform at the sleigh
  station: the landmark is the way in. Their rooms
  show their level's links out as buttons ([ADR 0038](../adr/0038-north-pole-links.md)).
  Each link out to another site is tagged `utm_source=carnival_factory`,
  `utm_medium=referral`, `utm_campaign=winter_wonderland` and, for a place
  the settings name, `utm_content` (`product_signup`, `event_registration`,
  `academy`, `podcast`, `blog`, `youtube`, `home`:
  [ADR 0084](../adr/0084-winter-wonderland.md)); the booth form, on GitHub,
  is left as it is
  (`northPoleLinks` in `src/northpole/north-pole-links.ts`). The Factory's
  panel has "Sign up for Tessl" and the Academy's "Start the Academy", each
  followed by the same ways on: "Ask for a booth", "Get AI DevCon tickets",
  "Read the Tessl blog" and "Listen to the podcast"
  ([ADR 0063](../adr/0063-factory-and-academy-explain.md)). After them, the
  Academy has nine links its panel leaves out: the booth form filled in with
  each of its game's pretend booths in each look, which its "Ask for a booth"
  opens for the ticket the visitor wrote (`src/northpole/booth-ideas.ts`,
  [ADR 0065](../adr/0065-nudge-to-build-your-own.md)). AI DevCon's room has
  "Get tickets".
- AI DevCon is an attraction with no stall: the billboard by the road is its
  way in, and a click on it opens its room (`src/northpole/off-map.ts`).
- Spots 8 and 12 stay empty: their attractions were removed
  ([ADR 0071](../adr/0071-remove-switched-off-features.md)), and no other
  attraction moves into them.

## Rules

- The id is kebab-case and the same as the folder name. The registry refuses
  anything else and duplicates (enforced by: src/northpole/square.test.ts,
  src/northpole/attractions.test.ts).
- Every attraction has a name, a description and a README, and draws at any
  size and time without throwing (enforced by:
  src/northpole/attractions.test.ts).
- An attraction is built exactly like a booth: the same contract, sandbox,
  house rules and size budget, see [squares](squares-and-sandbox.md)
  (enforced by: ESLint house rules, scripts/square-lint.test.ts,
  scripts/square-size.test.ts, Tessl Code Review, review-house-rules lens).
- It lives outside `carnival/booths/`, so only maintainers, or a factory pull
  request for a maintainer-approved issue, may change it (enforced by:
  scripts/check-booth-ownership.ts, .github/workflows/booth-ownership.yml).
- The kill switch keeps a separate `attractions` list (enforced by:
  src/northpole/attractions.test.ts).

## Where it lives

`carnival/attractions/`, `src/northpole/attractions.ts`,
`src/northpole/spots.json`.

## Tested by

`src/northpole/attractions.test.ts`, each
attraction's own `attraction.test.ts`, `smoke/squares-play.spec.ts`,
`smoke/flashing.spec.ts`, `smoke/the-factory.spec.ts`,
`smoke/north-pole-places.spec.ts`, `smoke/square-pointer.spec.ts` (a tap inside the
Sleigh-Ride Coaster starts a run), `src/route.test.ts` (a landmark opens its
level), `src/visit-help.test.ts`, `src/visit-hud-links.test.ts`,
`src/northpole/north-pole-places-pins.test.ts`, `src/northpole/landmarks.test.ts`
(each landmark pinned, its drawing painted once under its name),
`src/northpole/landmark-gingerbread.test.ts`, `smoke/square-pointer.spec.ts`
(playing the fun house with a mouse and a finger),
`src/northpole/frame-protocol-stall.test.ts`, `src/northpole/sandbox-messages.test.ts`
(only an attraction keeps its landmark), `src/map-page.test.ts` (no platform
for the North Pole's own levels).
