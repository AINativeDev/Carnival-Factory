/**
 * The robin: a small red-breasted robin that hops along the dashboard's rim,
 * the bottom edge of the scene, every few seconds, and turns its head to look
 * at the pointer when it comes near. It is scenery only: it never touches the
 * run, so the game plays exactly as before. Drawn after the noir wash, it
 * keeps its red breast like the van.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { drawScarfBell } from './bell';
import { circle, colors, polygon, type Ctx } from './brushes';
import { drawScarfKnot, drawScarfTail } from './scarf';

/** Seconds between one robin's visit and the next. */
export const ROBIN_CYCLE = 9;
/** Seconds of each cycle the robin spends crossing; the rest it is out of sight. */
const CROSSING = 6;
/** Seconds each hop takes, in the air and then a moment on the ground. */
export const HOP = 0.5;
/** The share of each hop spent in the air. */
export const AIRBORNE = 0.6;
/** Where the robin stands: the dashboard's top edge, as a share of the square. */
const RIM = 0.885;
/** How far beyond each side the robin starts and ends, so it hops in and out of frame. */
const MARGIN = 0.06;
/** How near, as a share of the square, the pointer comes before the robin looks at it. */
export const LOOK_REACH = 0.25;

/**
 * The robin on the rim: where its feet are, how high it hops, which way it is
 * going, and how many seconds into its crossing it is, which its scarf flutters by.
 */
export interface Robin {
  x: number;
  y: number;
  lift: number;
  heading: 1 | -1;
  seconds: number;
}

/** Which way the robin's head points: its side, and how far it is cocked up, in radians. */
export interface Look {
  facing: 1 | -1;
  tilt: number;
}

/**
 * The robin `seconds` into the visit, or nothing while it is out of sight.
 * Each pass crosses the other way, and it only moves while in the air.
 */
export function robinAt(size: number, seconds: number): Robin | undefined {
  const pass = Math.floor(seconds / ROBIN_CYCLE);
  const into = seconds - pass * ROBIN_CYCLE;
  if (into >= CROSSING) return undefined;
  const hop = Math.floor(into / HOP);
  const air = Math.min(1, (into - hop * HOP) / (HOP * AIRBORNE));
  const along = (hop + air) / (CROSSING / HOP);
  const heading = pass % 2 === 0 ? 1 : -1;
  const across = -MARGIN + (1 + 2 * MARGIN) * along;
  return {
    x: (heading === 1 ? across : 1 - across) * size,
    y: RIM * size,
    lift: air < 1 ? Math.sin(Math.PI * air) * 0.035 * size : 0,
    heading,
    seconds: into,
  };
}

/** Where the robin looks: at a pointer within its reach, otherwise the way it is hopping. */
export function robinLook(robin: Robin, size: number, pointer?: SquarePointer): Look {
  if (!pointer) return { facing: robin.heading, tilt: 0 };
  const dx = pointer.x - robin.x;
  const up = robin.y - robin.lift - pointer.y;
  if (Math.hypot(dx, up) > LOOK_REACH * size) return { facing: robin.heading, tilt: 0 };
  const facing = dx === 0 ? robin.heading : dx > 0 ? 1 : -1;
  return { facing, tilt: Math.max(-0.3, Math.min(0.8, Math.atan2(up, Math.abs(dx)))) };
}

/** One robin: a soft shadow, twig legs, a brown back, a red breast, its scarf and bell, a cocked head and a beak. */
export function drawRobin(ctx: Ctx, size: number, robin: Robin, look: Look) {
  const u = size * 0.012;
  const { x, y, heading } = robin;
  const body = y - robin.lift - u * 1.7;
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = colors.shadow;
  ctx.beginPath();
  ctx.ellipse(x + u * 0.3, y, u * 1.3, u * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const leg of [-0.35, 0.35]) {
    polygon(
      ctx,
      [
        [x + leg * u - u * 0.08, body + u * 0.6],
        [x + leg * u + u * 0.08, body + u * 0.6],
        [x + leg * u + u * 0.08, y - robin.lift],
        [x + leg * u - u * 0.08, y - robin.lift],
      ],
      colors.cocoa,
    );
  }
  // The tail sticks out behind, and flicks up while the robin is in the air.
  const flick = robin.lift / (0.035 * size);
  polygon(
    ctx,
    [
      [x - heading * u * 0.8, body - u * 0.2],
      [x - heading * u * 2.1, body - u * (0.7 + flick * 0.5)],
      [x - heading * u * 2.2, body - u * (0.2 + flick * 0.5)],
      [x - heading * u * 0.8, body + u * 0.4],
    ],
    colors.cocoa,
  );
  drawScarfTail(ctx, size, robin);
  drawScarfBell(ctx, size, robin);
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(x, body, u * 1.25, u * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.ellipse(x + heading * u * 0.2, body + u * 0.45, u * 0.8, u * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  circle(ctx, x + heading * u * 0.6, body - u * 0.1, u * 0.62);
  // The wing, lit from the upper left, lifting with the hop.
  polygon(
    ctx,
    [
      [x - heading * u * 0.7, body - u * 0.3],
      [x + heading * u * 0.3, body - u * (0.5 + flick * 0.4)],
      [x + heading * u * 0.1, body + u * 0.3],
    ],
    colors.cocoa,
  );
  const headX = x + heading * u * 0.85;
  const headY = body - u * 1.05;
  ctx.fillStyle = colors.wood;
  circle(ctx, headX, headY, u * 0.6);
  ctx.fillStyle = colors.berry;
  circle(ctx, headX + look.facing * u * 0.25, headY + u * 0.25, u * 0.38);
  drawScarfKnot(ctx, size, robin);
  const cos = Math.cos(look.tilt);
  const sin = Math.sin(look.tilt);
  const tip = (reach: number, side: number): [number, number] => [
    headX + look.facing * (cos * reach + sin * side) * u,
    headY + (cos * side - sin * reach) * u,
  ];
  polygon(ctx, [tip(0.45, -0.15), tip(1.05, 0), tip(0.45, 0.15)], colors.gold);
  ctx.fillStyle = colors.ink;
  const [eyeX, eyeY] = tip(0.25, -0.2);
  circle(ctx, eyeX, eyeY, u * 0.12);
  ctx.fillStyle = colors.text;
  circle(ctx, eyeX - u * 0.04, eyeY - u * 0.04, u * 0.04);
}
