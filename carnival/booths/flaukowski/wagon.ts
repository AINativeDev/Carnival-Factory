/**
 * The traveling merchant wagon, the booth's hero: a wooden caravan on brass
 * wheels under a snowy midnight-violet barrel roof, its long side open as a
 * storefront whose shelves fill with every artifact found this visit. It
 * stands at the back of the slab, its open side lit, its end in shade.
 */
import { box, iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { ARTIFACTS } from './artifacts';
import { type Ctx, face, halo, line, sparkle } from './brushes';
import { artifact } from './icons';
import { awning, endDoor, wheel } from './wagon-parts';

const { colors } = theme;

/** Where the wagon's body stands: from (GX, GY) on the slab, LONG along gx, DEEP along gy, LIFT up on its wheels. */
const WAGON = { gx: -20, gy: -20, long: 30, deep: 12, lift: 7, tall: 21 };
/** The open side's face, the gy the storefront and its wheels sit on. */
const FRONT = WAGON.gy + WAGON.deep;
const EAVE = WAGON.lift + WAGON.tall;
/** Where the awning hangs from: right under the roof's eave, so the upper shelf shows beneath it. */
export const AWNING_TOP = EAVE;
/** How far a found artifact on the shelves reaches from its middle. */
export const SHELF_ICON = 1.8;

/** The barrel roof's profile: from the front eave over the ridge to the back eave, as (gy, z). */
function roofProfile() {
  const from = FRONT + 1;
  const to = WAGON.gy - 1;
  return Array.from({ length: 13 }, (_, k) => {
    const t = k / 12;
    return { gy: from + (to - from) * t, z: EAVE + 9 * Math.sin(Math.PI * t) };
  });
}

/** The snowy barrel roof: back strips first, the lit front ones over them, its end in shade. */
function roof(ctx: Ctx) {
  const profile = roofProfile();
  const left = WAGON.gx - 1;
  const right = WAGON.gx + WAGON.long + 1;
  for (let k = profile.length - 2; k >= 0; k--) {
    const a = profile.at(k);
    const b = profile.at(k + 1);
    if (!a || !b) continue;
    const snowy = k >= 4 && k <= 8;
    const colour = snowy ? (k <= 6 ? colors.snowLit : colors.snowShade) : colors.dusk;
    face(ctx, colour, [
      iso(left, a.gy, a.z),
      iso(right, a.gy, a.z),
      iso(right, b.gy, b.z),
      iso(left, b.gy, b.z),
    ]);
    if (!snowy && k < 4) {
      face(
        ctx,
        colors.violet,
        [iso(left, a.gy, a.z), iso(right, a.gy, a.z), iso(right, b.gy, b.z), iso(left, b.gy, b.z)],
        0.18 + k * 0.05,
      );
    }
  }
  face(
    ctx,
    colors.night,
    profile.map((p) => iso(right, p.gy, p.z)),
  );
  face(
    ctx,
    colors.violet,
    profile.map((p) => iso(right, p.gy, p.z)),
    0.12,
  );
  line(ctx, iso(left, FRONT + 1, EAVE), iso(right, FRONT + 1, EAVE), colors.gold, 0.7);
  // Snow lying along the eave in soft scallops.
  for (let u = left + 1; u < right; u += 3) {
    const p = iso(u, FRONT + 1, EAVE);
    face(ctx, colors.snow, [p, { x: p.x + 1.5, y: p.y + 1.6 }, { x: p.x + 3, y: p.y + 1.5 }], 0.9);
  }
}

/** The planked walls, the lit open side towards the viewer and the shaded end. */
function walls(ctx: Ctx) {
  const { gx, gy, long, deep, lift, tall } = WAGON;
  box(ctx, gx, gy, long, deep, tall, colors.cocoa, colors.wood, colors.cocoa, lift);
  for (let z = lift + 3; z < lift + tall; z += 3) {
    line(ctx, iso(gx, FRONT, z), iso(gx + long, FRONT, z), colors.cocoa, 0.25, 0.5);
  }
  // Gold scrollwork along the skirt.
  line(ctx, iso(gx, FRONT, lift + 1.2), iso(gx + long, FRONT, lift + 1.2), colors.gold, 0.5, 0.8);
}

/** Where each artifact sits on the shelves: two shelves of six, by its place in the collection. */
export function shelfSpot(index: number): { u: number; z: number } {
  const row = index < 6 ? 0 : 1;
  return { u: -14.8 + (index % 6) * 3.6, z: WAGON.lift + (row ? 7.4 : 11.8) };
}

/** The open storefront: its dark inside, two shelves and every artifact found, glowing in its place. */
function storefront(ctx: Ctx, found: readonly number[], time: number) {
  const z0 = WAGON.lift + 5;
  const z1 = WAGON.lift + 18;
  const at = (u: number, z: number) => iso(u, FRONT, z);
  face(ctx, colors.gold, [
    at(-17.6, z0 - 0.6),
    at(4.6, z0 - 0.6),
    at(4.6, z1 + 0.6),
    at(-17.6, z1 + 0.6),
  ]);
  face(ctx, colors.ink, [at(-17, z0), at(4, z0), at(4, z1), at(-17, z1)]);
  face(ctx, colors.violet, [at(-17, z0), at(4, z0), at(4, z1), at(-17, z1)], 0.14);
  const warm = at(-6.5, z0 + 7);
  halo(ctx, warm.x, warm.y, 9, colors.lantern, 0.7 + 0.2 * Math.sin(time / 1_300));
  for (const z of [WAGON.lift + 5.6, WAGON.lift + 10]) {
    face(ctx, colors.wood, [at(-17, z), at(4, z), at(4, z + 0.6), at(-17, z + 0.6)]);
  }
  ARTIFACTS.forEach((one, index) => {
    const spot = shelfSpot(index);
    const p = at(spot.u, spot.z);
    if (found.includes(index)) {
      halo(ctx, p.x, p.y, 3, colors.mint, 0.9);
      artifact(ctx, one.shape, p.x, p.y, SHELF_ICON, time);
    } else {
      sparkle(ctx, p.x, p.y, 0.7, colors.violet, 0.25 + 0.15 * Math.sin(time / 900 + index));
    }
  });
}

/** The whole wagon, with the artifacts `found` on its shelves. */
export function wagon(ctx: Ctx, found: readonly number[], time: number) {
  const { gx, gy, long, lift } = WAGON;
  const middle = iso(gx + long / 2, gy + WAGON.deep / 2);
  shadow(ctx, middle.x + 2, middle.y + 2, 46);
  wheel(ctx, gx + 4, gy, colors.cocoa, time);
  wheel(ctx, gx + long - 4, gy, colors.cocoa, time);
  // The drawbar, resting in the snow beyond the wagon's end.
  line(ctx, iso(gx + long, gy + 6, lift), iso(gx + long + 9, gy + 6, 0.5), colors.wood, 0.9);
  walls(ctx);
  endDoor(ctx, gx + long, gy, lift);
  storefront(ctx, found, time);
  awning(ctx, FRONT, AWNING_TOP, time);
  roof(ctx);
  wheel(ctx, gx + 4, FRONT + 0.5, colors.gold, time);
  wheel(ctx, gx + long - 4, FRONT + 0.5, colors.gold, time);
}
