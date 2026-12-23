/**
 * The churro cart in the middle of the snow: a wooden cart on wheels, its lit
 * front with a warm serving hatch and the booth's name, a striped awning over
 * the hatch and a lantern by it. The roof and the three giant churros on top
 * are in `roof.ts`; the vendor in the hatch is in `vendor.ts`.
 */
import { box, glow, iso, type Point, shadow } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import type { Ctx } from './churro';

const { colors } = theme;

/** The cart's body on the slab: its corner, how far it runs each way, how tall it is, and how high its wheels lift it. */
export const CART = { gx: -12, gy: -6, w: 22, d: 10, h: 18, lift: 3 };

/** The serving hatch on the cart's front, from `u0` to `u1` along it and `v0` to `v1` up from the ground. */
export const HATCH = { u0: 5, u1: 14, v0: 6, v1: 17 };

/** A point on the cart's lit front, `u` along it from its left end and `v` up from the ground. */
export function front(u: number, v: number): Point {
  return iso(CART.gx + u, CART.gy + CART.d, v);
}

/** Moves the context onto the cart's front at (`u`, `v`), so x runs along it and y down it. */
function onFront(ctx: Ctx, u: number, v: number) {
  const p = front(u, v);
  ctx.translate(p.x, p.y);
  ctx.transform(1, 0.5, 0, 1, 0, 0);
}

/** A wheel on the cart's front at `u`, turned to `turn` radians. */
function wheel(ctx: Ctx, u: number, turn: number) {
  ctx.save();
  onFront(ctx, u, 2.6);
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = 0.35;
  for (let n = 0; n < 3; n++) {
    const a = turn + (n * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 2, Math.sin(a) * 2);
    ctx.lineTo(-Math.cos(a) * 2, -Math.sin(a) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The hatch's warm inside, lit by the fryer, glowing a little brighter as it bubbles. */
export function hatchInside(ctx: Ctx, time: number) {
  const { u0, u1, v0, v1 } = HATCH;
  ctx.save();
  onFront(ctx, u0, v1);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(0, 0, u1 - u0, v1 - v0);
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = 0.35 + 0.08 * Math.sin(time / 700);
  ctx.fillRect(0, (v1 - v0) * 0.35, u1 - u0, (v1 - v0) * 0.65);
  ctx.restore();
}

/** The cart's body, its wheels, its planks and its name, under the hatch. */
export function cart(ctx: Ctx, time: number) {
  const { gx, gy, w, d, h, lift } = CART;
  const middle = iso(gx + w / 2, gy + d / 2);
  shadow(ctx, middle.x, middle.y + 3, 46);
  box(ctx, gx, gy, w, d, h, colors.cream, colors.gingerbread, colors.wood, lift);
  // Planks along the front, and a band of berry paint at its foot.
  ctx.save();
  onFront(ctx, 0, lift + h);
  ctx.strokeStyle = colors.cocoa;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 0.25;
  for (let v = 3; v < h; v += 3) {
    ctx.beginPath();
    ctx.moveTo(0, v);
    ctx.lineTo(w, v);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.berry;
  ctx.fillRect(0, h - 3, w, 3);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(0, h - 3.3, w, 0.5);
  ctx.restore();
  // The name, painted along the berry band.
  ctx.save();
  onFront(ctx, w / 2, lift + 1.5);
  ctx.fillStyle = colors.cream;
  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.scale(0.1, 0.1);
  ctx.fillText('CHURROS', 0, 0, (w - 2) / 0.1);
  ctx.restore();
  wheel(ctx, 3.5, time / 2_000);
  wheel(ctx, w - 3.5, time / 2_000);
}

/** The lantern hung by the hatch, swaying a little, and the warm light it throws on the snow. */
export function lantern(ctx: Ctx, time: number) {
  const hook = front(HATCH.u1 + 3.5, CART.lift + CART.h + 1);
  const sway = Math.sin(time / 1_300) * 0.8;
  glow(ctx, hook.x + sway, hook.y + 5, 9, 0.9);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(hook.x, hook.y);
  ctx.lineTo(hook.x + sway, hook.y + 3);
  ctx.stroke();
  ctx.fillStyle = colors.ink;
  ctx.fillRect(hook.x + sway - 1.3, hook.y + 3, 2.6, 0.8);
  ctx.fillStyle = colors.glow;
  ctx.fillRect(hook.x + sway - 1, hook.y + 3.8, 2, 2.6);
  ctx.fillStyle = colors.ink;
  ctx.fillRect(hook.x + sway - 1.3, hook.y + 6.4, 2.6, 0.6);
}

/** The striped awning over the hatch, its scalloped edge lifting gently in the breeze. */
export function awning(ctx: Ctx, time: number) {
  const { u0, u1, v1 } = HATCH;
  const span = u1 - u0 + 3;
  const flap = 2.4 + Math.sin(time / 1_100) * 0.25;
  ctx.save();
  onFront(ctx, u0 - 1.5, v1 + 2);
  const stripes = 6;
  for (let n = 0; n < stripes; n++) {
    ctx.fillStyle = n % 2 ? colors.cream : colors.berry;
    const x = (n * span) / stripes;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + span / stripes, 0);
    ctx.lineTo(x + span / stripes - 1, flap);
    ctx.lineTo(x - 1, flap);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 1 + span / stripes / 2, flap, span / stripes / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 0, span, 0.7);
  ctx.restore();
}
