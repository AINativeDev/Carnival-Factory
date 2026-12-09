/**
 * The candy-cane cart itself, the booth's hero: a striped counter on wheels,
 * candy-cane posts and a bubbling pot of toffee; awning.ts draws what stands
 * over the apples. Lit from the upper left like the rest of the North Pole.
 */
import { drum, glow, iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { COUNTER } from './apples';
import { type Ctx, disc, face, sparkle } from './brushes';
import { CART, type GroundSpot } from './hops';

const { colors } = theme;
/** How high the awning's back edge stands. */
export const ROOF_BACK = 31;
/** How high the awning's front edge stands, lower so it slopes towards the visitor. */
export const ROOF_FRONT = 26.5;

/** The counter's two front faces, cream with candy-cane stripes leaning up to the right. */
function counter(ctx: Ctx, gx: number, gy: number) {
  const { w, d } = CART;
  const h = COUNTER - 1;
  const front = gy + d;
  face(ctx, colors.cream, [
    iso(gx, front),
    iso(gx + w, front),
    iso(gx + w, front, h),
    iso(gx, front, h),
  ]);
  for (let s = 0; s < w; s += 3) {
    const a = Math.min(w, s + 1.4);
    const top = Math.min(w, s + 2.2);
    face(ctx, colors.berry, [
      iso(gx + s, front),
      iso(gx + a, front),
      iso(gx + Math.min(w, a + 0.8), front, h),
      iso(gx + top - 1.4, front, h),
    ]);
  }
  const right = gx + w;
  face(ctx, colors.snowShade, [
    iso(right, front),
    iso(right, gy),
    iso(right, gy, h),
    iso(right, front, h),
  ]);
  for (let s = 1; s < d; s += 3)
    face(
      ctx,
      colors.berry,
      [
        iso(right, gy + s + 1.4),
        iso(right, gy + s),
        iso(right, gy + s - 0.8, h),
        iso(right, gy + s + 0.6, h),
      ],
      0.8,
    );
  face(
    ctx,
    colors.shadow,
    [iso(right, front), iso(right, gy), iso(right, gy, h), iso(right, front, h)],
    0.22,
  );
  // The gingerbread counter top, a little proud of the stripes.
  const t = (x: number, y: number, z: number) => iso(x, y, z);
  face(ctx, colors.cocoa, [
    t(gx - 0.5, front + 0.5, h),
    t(right + 0.5, front + 0.5, h),
    t(right + 0.5, front + 0.5, COUNTER),
    t(gx - 0.5, front + 0.5, COUNTER),
  ]);
  face(ctx, colors.gingerbread, [
    t(gx - 0.5, gy - 0.5, COUNTER),
    t(right + 0.5, gy - 0.5, COUNTER),
    t(right + 0.5, front + 0.5, COUNTER),
    t(gx - 0.5, front + 0.5, COUNTER),
  ]);
}

/** The two wheels on the cart's lit side, turning slowly as if it has just rolled up. */
function wheels(ctx: Ctx, gx: number, gy: number, time: number) {
  for (const along of [3.5, CART.w - 3.5]) {
    const hub = iso(gx + along, gy + CART.d + 0.4, 2.4);
    disc(ctx, hub.x, hub.y, 2.9, colors.cocoa);
    disc(ctx, hub.x, hub.y, 2.3, colors.wood);
    for (let k = 0; k < 4; k++) {
      const a = time / 1_800 + (k * Math.PI) / 4;
      ctx.strokeStyle = colors.cocoa;
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(hub.x - Math.cos(a) * 2.2, hub.y - Math.sin(a) * 2.2);
      ctx.lineTo(hub.x + Math.cos(a) * 2.2, hub.y + Math.sin(a) * 2.2);
      ctx.stroke();
    }
    disc(ctx, hub.x, hub.y, 0.7, colors.gold);
  }
}

/** One candy-cane post from the counter up to the awning, at ground point (x, y). */
export function post(ctx: Ctx, x: number, y: number, top: number) {
  const foot = iso(x, y, COUNTER);
  const head = iso(x, y, top);
  ctx.fillStyle = colors.snow;
  ctx.fillRect(foot.x - 0.45, head.y, 0.9, foot.y - head.y);
  for (let z = COUNTER + 0.6; z < top; z += 2) {
    const band = iso(x, y, z);
    face(ctx, colors.berry, [
      { x: band.x - 0.45, y: band.y },
      { x: band.x + 0.45, y: band.y - 0.5 },
      { x: band.x + 0.45, y: band.y - 1.3 },
      { x: band.x - 0.45, y: band.y - 0.8 },
    ]);
  }
}

/** The bubbling pot of toffee at the back of the counter, its steam curling up as sparkles. */
function toffeePot(ctx: Ctx, gx: number, gy: number, time: number) {
  const base = iso(gx + CART.w - 4, gy + 3, COUNTER);
  drum(ctx, base.x, base.y, 2.8, 3.2, [colors.ink, colors.night], 3, 0, colors.gingerbread);
  for (let n = 0; n < 3; n++) {
    const rise = (time / 1_400 + n / 3) % 1;
    const bubble = 0.6 + 0.3 * Math.sin(time / 300 + n * 2);
    disc(ctx, base.x - 1.2 + n * 1.2, base.y - 3.3, bubble * 0.5, colors.gold);
    sparkle(
      ctx,
      base.x - 1 + n + Math.sin(time / 500 + n) * 0.8,
      base.y - 4 - rise * 9,
      0.9,
      colors.glow,
      1 - rise,
    );
  }
}

/** The cart from the ground up to its posts and pot, drawn before the apples on its counter. */
export function cartBody(ctx: Ctx, spot: GroundSpot, time: number) {
  const { gx, gy } = spot;
  const middle = iso(gx + CART.w / 2, gy + CART.d / 2);
  glow(ctx, middle.x, middle.y - 12, 30, 0.9 + 0.1 * Math.sin(time / 1_100));
  shadow(ctx, middle.x + 2, middle.y + 2, 34);
  post(ctx, gx, gy, ROOF_BACK);
  post(ctx, gx + CART.w, gy, ROOF_BACK);
  counter(ctx, gx, gy);
  wheels(ctx, gx, gy, time);
  toffeePot(ctx, gx, gy, time);
}
