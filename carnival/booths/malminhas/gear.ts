/**
 * What the fisher carries, in their own units (feet at 0, 0, facing right):
 * the ice chisel for opening the hole, the rod and its line, and the fish on
 * the end of it. `fisher.ts` places and turns them with the fisher.
 */
import { theme } from '../../../src/northpole/theme';
import { fishShape } from './lake';
import type { Spot } from './layout';

const { colors } = theme;

/** A caught fish, wriggling, at (x, y), turned by `turn` radians. */
export function caughtFish(ctx: CanvasRenderingContext2D, at: Spot, turn: number, time: number) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn + Math.sin(time / 90) * 0.35);
  ctx.fillStyle = colors.mint;
  fishShape(ctx, 0, 0, 8, 1, Math.sin(time / 70) * 0.6);
  ctx.fillStyle = colors.gold;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.ellipse(0.3, 0.6, 2.4, 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(2.3, -0.3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The ice chisel, its long shaft from the hands to its blade at `tip`. */
export function chisel(ctx: CanvasRenderingContext2D, hand: Spot, tip: Spot) {
  const dx = tip.x - hand.x;
  const dy = tip.y - hand.y;
  ctx.lineCap = 'round';
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(hand.x - dx * 0.35, hand.y - dy * 0.35);
  ctx.lineTo(tip.x - dx * 0.12, tip.y - dy * 0.12);
  ctx.stroke();
  ctx.strokeStyle = colors.slab;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tip.x - dx * 0.12, tip.y - dy * 0.12);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
}

/** The rod from the hands to its `tip`, bending a little as it goes. */
export function rod(ctx: CanvasRenderingContext2D, hand: Spot, tip: Spot) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(hand.x - 1, hand.y + 1);
  ctx.quadraticCurveTo((hand.x + tip.x) / 2, Math.min(hand.y, tip.y) - 1, tip.x, tip.y);
  ctx.stroke();
  // The reel, just in front of the hands.
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(hand.x + 0.6, hand.y + 0.4, 0.7, 0, Math.PI * 2);
  ctx.fill();
}

/** The fishing line from the rod's tip down to `end`, sagging a little. */
export function line(ctx: CanvasRenderingContext2D, tip: Spot, end: Spot) {
  ctx.strokeStyle = colors.snow;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 0.22;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(tip.x + (end.x - tip.x) * 0.3, end.y - 1, end.x, end.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The bobber in mid-air, as the cast carries it out to the hole. */
export function flyingBobber(ctx: CanvasRenderingContext2D, at: Spot) {
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 0.9, 0, Math.PI * 2);
  ctx.fill();
}
