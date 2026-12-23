/**
 * The frozen lake in front of the cabin: a snowy bank round smooth ice with a
 * slow shimmer and a few cracks, the fishing holes cut in it, the red and
 * white bobber in each, rising and falling with the water, and now and then
 * a fish leaping from a hole on its own.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line } from './brushes';
import type { Species } from './catch';
import { fish } from './fish';
import { HOLES, LAKE } from './layout';

const { colors } = theme;

/** How often, in ms, a fish leaps from a hole on its own. */
export const LEAP_EVERY = 7000;
/** How long, in ms, one leap takes from the water and back. */
export const LEAP = 1100;
/** The species that leap on their own, one after another. */
const LEAPERS: readonly Species[] = ['perch', 'walleye', 'crappie', 'northern pike'];

/** The snowy bank and the ice: the lake's shape, its shimmer and its cracks. */
export function ice(ctx: Ctx, time: number) {
  for (const oval of LAKE)
    blob(ctx, oval.x + 0.6, oval.y + 0.6, oval.rx + 1.6, oval.ry + 1.3, colors.snowShade);
  for (const oval of LAKE) blob(ctx, oval.x, oval.y, oval.rx, oval.ry, colors.ice);
  const main = LAKE.at(0);
  if (!main) return;
  // The far edge is darker, where the bank's shadow falls on the ice.
  blob(ctx, main.x + 2, main.y - 3, main.rx * 0.8, main.ry * 0.45, colors.slab, 0.35);
  // A slow band of light slides across the ice.
  const sweep = ((time / 6000) % 1) * 1.6 - 0.3;
  ctx.save();
  ctx.beginPath();
  for (const oval of LAKE) {
    ctx.moveTo(oval.x + oval.rx, oval.y);
    ctx.ellipse(oval.x, oval.y, oval.rx, oval.ry, 0, 0, Math.PI * 2);
  }
  ctx.clip();
  const x = main.x - main.rx + sweep * main.rx * 2;
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.moveTo(x, main.y - main.ry - 6);
  ctx.lineTo(x + 3, main.y - main.ry - 6);
  ctx.lineTo(x - 5, main.y + main.ry + 6);
  ctx.lineTo(x - 8, main.y + main.ry + 6);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  const cracks = [
    [40, 72, 44, 70.5, 47, 71.2],
    [66, 77, 69.5, 75.5, 72, 76.4],
    [52, 69, 55, 68.2],
  ];
  for (const crack of cracks) {
    for (let n = 0; n + 3 < crack.length; n += 2) {
      line(
        ctx,
        { x: crack[n] ?? 0, y: crack[n + 1] ?? 0 },
        { x: crack[n + 2] ?? 0, y: crack[n + 3] ?? 0 },
        colors.snowLit,
        0.25,
        0.8,
      );
    }
  }
}

/** One fishing hole: dark water in a rim of slush. */
export function hole(ctx: Ctx, at: Point) {
  blob(ctx, at.x, at.y + 0.2, 2.9, 1.45, colors.snow);
  blob(ctx, at.x, at.y, 2.3, 1.1, colors.night);
  blob(ctx, at.x - 0.6, at.y - 0.3, 0.9, 0.3, colors.mountain, 0.8);
}

/** Rings spreading on a hole's water, `age` from 0 to 1 as they fade. */
export function ripple(ctx: Ctx, at: Point, age: number) {
  if (age < 0 || age > 1) return;
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.25;
  ctx.globalAlpha = 1 - age;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, 0.6 + age * 1.7, 0.3 + age * 0.8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Where hole `k`'s bobber floats at `time`, pulled `dip` (0 to 1) under by a bite. */
export function bobberAt(k: number, time: number, dip: number, lift = 0): Point {
  const at = HOLES.at(k) ?? { x: 0, y: 0 };
  return { x: at.x + 0.3, y: at.y - 0.4 + Math.sin(time / 650 + k * 1.7) * 0.3 + dip * 0.9 - lift };
}

/** Hole `k`'s bobber: red over white, sinking from sight as `dip` nears 1. */
export function bobber(ctx: Ctx, k: number, time: number, dip: number, lift = 0) {
  const at = bobberAt(k, time, dip, lift);
  const shown = 1 - dip * 0.75;
  blob(ctx, at.x, at.y + 0.2, 0.55 * shown, 0.45 * shown, colors.snow);
  blob(ctx, at.x, at.y - 0.15, 0.55 * shown, 0.4 * shown, colors.berry);
  line(ctx, { x: at.x, y: at.y - 0.5 }, { x: at.x, y: at.y - 0.9 }, colors.ink, 0.15);
}

/** The hole a fish leaps from on its own at `time`, and how far through its leap it is, or undefined between leaps. */
export function leapAt(time: number): { k: number; through: number; species: Species } | undefined {
  const into = ((time % LEAP_EVERY) + LEAP_EVERY) % LEAP_EVERY;
  if (into > LEAP) return undefined;
  const turn = Math.floor(time / LEAP_EVERY);
  const k = ((turn % HOLES.length) + HOLES.length) % HOLES.length;
  return { k, through: into / LEAP, species: LEAPERS.at(k % LEAPERS.length) ?? 'perch' };
}

/** A fish arcing out of hole `k` and back in, `through` from 0 to 1, with a splash at each end. */
export function leap(ctx: Ctx, k: number, through: number, species: Species) {
  const at = HOLES.at(k);
  if (!at) return;
  const x = at.x - 1.5 + through * 3;
  const y = at.y - 0.5 - Math.sin(through * Math.PI) * 8;
  ripple(ctx, at, through * 1.5);
  ripple(ctx, at, (through - 0.75) * 4);
  fish(ctx, species, { x, y }, 6.5, (through - 0.5) * 2.2 - Math.PI * 0.05, Math.sin(through * 25));
}
