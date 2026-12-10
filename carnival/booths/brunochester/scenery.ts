/**
 * The snowy surroundings the request asked for: pines round the back of the
 * slab, drifts at their feet, a bench by the queue and a crate of churros
 * cooling in the snow.
 */
import { box, iso, pine } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { churro, type Ctx } from './churro';

const { colors } = theme;

/** The pines behind the cart, as where they stand on the slab and how tall they are. */
const PINES: readonly (readonly [number, number, number])[] = [
  [-20, -10, 16],
  [-21, 5, 14],
  [-15, 15, 10],
  [-17, -18, 13],
  [-6, -20, 15],
  [8, -19, 12],
  [17, -15, 14],
  [20, -4, 11],
];

/** The pines and their drifts, drawn first so the cart stands in front of them. */
export function pines(ctx: Ctx) {
  for (const [gx, gy, h] of PINES) {
    const p = iso(gx, gy);
    pine(ctx, p.x, p.y, h);
  }
  ctx.fillStyle = colors.snowLit;
  for (const [gx, gy, r] of [
    [-19, 6, 4],
    [18, 10, 3.5],
    [4, 18, 3],
  ] as const) {
    const p = iso(gx, gy);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r / 2.4, 0, Math.PI, 0);
    ctx.fill();
  }
}

/** A wooden crate on the snow by the cart's side, heaped with churros cooling off. */
export function crate(ctx: Ctx) {
  box(ctx, 13, 2, 5, 4, 3.4, colors.wood, colors.gingerbread, colors.cocoa);
  const top = iso(15.5, 4, 3.4);
  for (const [dx, dy, a] of [
    [-1.6, -0.6, 0.5],
    [0.4, -0.8, 0.45],
    [1.8, -0.2, 0.55],
    [-0.4, -1.6, 0.4],
  ] as const)
    churro(ctx, top.x + dx, top.y + dy, 6, 1.4, a, 0.9);
}

/** A little snowy bench beside the queue, for eating churros on. */
export function bench(ctx: Ctx) {
  box(ctx, 8, 14, 7, 2.5, 0.8, colors.wood, colors.gingerbread, colors.cocoa, 2);
  for (const [gx, gy] of [
    [8.3, 14.3],
    [14.2, 15.6],
  ] as const)
    box(ctx, gx, gy, 0.6, 0.6, 2, colors.cocoa, colors.cocoa, colors.ink);
  box(ctx, 8, 14, 7, 2.5, 0.5, colors.snowLit, colors.snow, colors.snowShade, 2.8);
}
