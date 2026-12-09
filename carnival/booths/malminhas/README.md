# Igloo Home

Owned by [@malminhas](https://github.com/malminhas).

An igloo of snow blocks on the snow at dusk, under slowly rippling northern
lights, beside a frozen lake. A bundled-up ice fisher, in a red parka with a
fur-trimmed hood, a gold scarf and mint mittens, lives there.

- **The fisher's day, over and over**: they step out of the igloo's doorway,
  walk to the lake with the rod on their shoulder, chisel a hole in the ice
  with chips flying, cast, and wait for a bite. Once a fish is landed they
  carry it home and go inside, and the hole freezes shut behind them. Then
  they come out and do it all again.
- **The game**: tap while the bobber dips to land the fish. Tap too soon and
  the fish swims off; miss all three bites and it gets away. A round is five
  casts, and the panel in the corner shows the fish landed this round and the
  best round of the visit. The best lasts only for the visit; nothing is
  stored. After five casts, a tap starts a new round.
- **On its own**, with nobody there, as on the map, the fisher lands a fish on
  the second bite by themselves, so the scene keeps looping.
- **The pointer**: the fisher's eyes follow it, a glint of light follows it
  across the ice, the fish under the ice swim towards it, and the igloo's ice
  window glows brighter as it comes near. Every tap throws up a little burst
  of snow where it lands.
- Steam curls from the igloo's vent, snow drifts down and the doorway glows
  warm.

On the map it stands as an igloo stall with an ice roof and berry trim.

The rules are plain functions, with tests beside them:

- `trip.ts`: one trip's timeline (`stageOf`, `fisherSpot`, `holeOpen`, and
  `biteAt`, `biting` and `bobberDip` for the bites), in `trip.test.ts`.
- `fishing.ts`: the game (`advance`, `newPond`, `roundOver`, `autoCatchAt`),
  which brings a late frame up to date first, judging each thing at the time
  it happened (a trip that starts in it still waits for a player who was
  there), and then acts on every one of that frame's taps in turn, in
  `fishing.test.ts`.

`layout.ts` says where things stand. `sky.ts` draws the northern lights and
the snow, `lake.ts` the ice and the fish under it, `hole.ts` the hole and its
bobber, `igloo.ts` the igloo, `fisher.ts` and `gear.ts` the fisher with their
rod, chisel and catch, `hud.ts` and `lettering.ts` the words, and `booth.ts`
puts them together. `booth.test.ts` draws whole trips and checks the hints.

Preview it at `#/booth/malminhas`.
