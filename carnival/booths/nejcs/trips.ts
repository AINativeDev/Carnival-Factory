/**
 * Every picked apple on its way through the stand, drawn where `flightAt` says
 * it is: flying from its branch into the pot, rising glazed on its stick, and
 * handed to the guest when it was the colour they wanted, or set on the rack
 * when it wasn't.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, sparkle } from './brushes';
import { apple } from './candy';
import { FLOWN, flightAt, PICK_LIFE } from './flight';
import { CHEER, type Pick } from './game';
import { GUEST_HAND } from './guest';
import { type AppleColour, TREE_APPLES } from './orchard';
import { RACK_SPOT } from './stand';

const { colors } = theme;

/** The colour of the candy apple the guest is holding up at `time`, if one has just reached them. */
export function holding(picks: readonly Pick[], time: number): AppleColour | undefined {
  const got = picks.filter(
    (p) => p.good && time - p.at >= PICK_LIFE && time - p.at < PICK_LIFE + CHEER,
  );
  const latest = got.at(-1);
  return latest === undefined ? undefined : TREE_APPLES.at(latest.apple)?.colour;
}

/** Every apple still on its trip at `time`, with a splash of glaze as each one lands in the pot. */
export function trips(ctx: Ctx, picks: readonly Pick[], time: number) {
  for (const pick of picks) {
    const from = TREE_APPLES.at(pick.apple);
    if (!from) continue;
    const age = time - pick.at;
    const at = flightAt(from, pick.good ? GUEST_HAND : RACK_SPOT, age);
    if (!at) continue;
    const splash = (age - FLOWN) / 400;
    if (splash >= 0 && splash < 1) {
      for (let n = 0; n < 5; n++) {
        const a = -Math.PI * (0.15 + 0.7 * (n / 4));
        sparkle(
          ctx,
          at.x + Math.cos(a) * 5 * splash,
          at.y - 1 + Math.sin(a) * 4 * splash,
          1,
          colors.lantern,
          1 - splash,
        );
      }
    }
    if (at.glaze >= 1) glow(ctx, at.x, at.y, 4, 0.5);
    apple(ctx, at.x, at.y, 2.3, from.colour, time, at.glaze, at.stick);
  }
}
