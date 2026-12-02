/**
 * The robin: a small robin that hops along the base of the picture, on the
 * dashboard's top edge, every few seconds, and turns to look at the pointer
 * when it comes near. It's drawn after the noir wash, so its red breast stays
 * in colour like the van.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { circle, colors, polygon, type Ctx } from './brushes';

/** Seconds between the starts of two hops. */
export const HOP_EVERY = 3;
/** Seconds a hop takes, from leaving the ground to landing. */
export const HOP_LENGTH = 0.45;
/** How near the pointer must come, as a share of the square, before the robin looks. */
export const LOOK_REACH = 0.3;
/** Each hop's stride, and the stretch of the base it hops back and forth along. */
const STRIDE = 0.07;
const LEFT = 0.12;
const RIGHT = 0.88;
/** Where the robin's feet rest: the dashboard's top edge. */
const PERCH = 0.885;

/** Where the robin is: its feet, how high it is off them mid-hop, and which way it's hopping. */
export interface Robin {
  x: number;
  y: number;
  lift: number;
  heading: -1 | 1;
}

/** The robin at `time` (milliseconds): resting, or partway through a hop. */
export function robinAt(size: number, time: number): Robin {
  const seconds = Number.isFinite(time) ? Math.max(0, time / 1000) : 0;
  const hops = Math.floor(seconds / HOP_EVERY);
  const into = Math.min(1, (seconds - hops * HOP_EVERY) / HOP_LENGTH);
  const span = RIGHT - LEFT;
  // Back and forth along the base: past the right end, it comes back.
  const along = ((hops + into) * STRIDE) % (2 * span);
  const outward = along < span;
  const x = LEFT + (outward ? along : 2 * span - along);
  return {
    x: x * size,
    y: PERCH * size,
    // Landed: back on its feet, not a hair above them.
    lift: into < 1 ? Math.sin(into * Math.PI) * size * 0.035 : 0,
    heading: outward ? 1 : -1,
  };
}

/** Which way the robin faces: towards a pointer that's near, else the way it's hopping. */
export function robinFacing(
  robin: Robin,
  size: number,
  pointer: SquarePointer | undefined,
): { facing: -1 | 1; looking: boolean } {
  if (!pointer) return { facing: robin.heading, looking: false };
  const near = Math.hypot(pointer.x - robin.x, pointer.y - robin.y) < LOOK_REACH * size;
  if (!near) return { facing: robin.heading, looking: false };
  const side = Math.sign(pointer.x - robin.x);
  return { facing: side === 0 ? robin.heading : side < 0 ? -1 : 1, looking: true };
}

/** Paints the robin: a round brown body, a red breast, a cocked tail, a beak, an eye and two legs. */
export function drawRobin(ctx: Ctx, size: number, time: number, pointer?: SquarePointer) {
  const robin = robinAt(size, time);
  const { facing, looking } = robinFacing(robin, size, pointer);
  const u = size * 0.022;
  const feet = robin.y;
  const body = feet - u * 1.1 - robin.lift;
  // A soft shadow on the dashboard, smaller while the robin is in the air.
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(robin.x + u * 0.2, feet, u * (1.1 - robin.lift / size), u * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(robin.x, body);
  ctx.scale(facing, 1);
  // Legs tuck up mid-hop.
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = Math.max(1, u * 0.14);
  const leg = robin.lift > 0 ? u * 0.5 : u * 1.05;
  for (const step of [-0.2, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(u * step, u * 0.6);
    ctx.lineTo(u * step, leg);
    ctx.stroke();
  }
  polygon(
    ctx,
    [
      [-u * 0.7, -u * 0.1],
      [-u * 1.6, -u * 0.9],
      [-u * 1.45, -u * 0.35],
    ],
    colors.cocoa,
  );
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(0, 0, u, u * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // The red breast, lit from the upper left.
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.ellipse(u * 0.35, u * 0.1, u * 0.6, u * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  // Looking at the pointer, the head cocks up towards it.
  const headX = u * (looking ? 0.75 : 0.6);
  const headY = -u * (looking ? 0.95 : 0.75);
  ctx.fillStyle = colors.wood;
  circle(ctx, headX, headY, u * 0.5);
  ctx.fillStyle = colors.berry;
  circle(ctx, headX + u * 0.18, headY + u * 0.25, u * 0.3);
  polygon(
    ctx,
    [
      [headX + u * 0.42, headY - u * 0.1],
      [headX + u * 0.85, headY + (looking ? -u * 0.05 : u * 0.05)],
      [headX + u * 0.42, headY + u * 0.12],
    ],
    colors.gold,
  );
  ctx.fillStyle = colors.ink;
  circle(ctx, headX + u * 0.2, headY - u * 0.12, u * 0.11);
  ctx.fillStyle = colors.snowLit;
  circle(ctx, headX + u * 0.23, headY - u * 0.16, u * 0.04);
  ctx.restore();
}
