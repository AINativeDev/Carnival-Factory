/**
 * The frozen lake beside the igloo: its ice with a glint that follows the
 * pointer, fish swimming under it that gather where the pointer is, and the
 * fishing hole (`hole.ts`) out in the ice.
 */
import { iso } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { drawHole } from './hole';
import { LAKE, type Spot } from './layout';
import type { Trip } from './trip';

const { colors } = theme;

/** The corners of the slab's top, in its own units, which the lake keeps inside. */
const SLAB = [
  [-22, -22],
  [22, -22],
  [22, 22],
  [-22, 22],
] as const;

/** How many fish swim under the ice. */
const SHOAL = 3;

/** Where fish `n` swims under the ice at `time`, drawn to the pointer when it is over the lake. */
export function fishUnderIce(n: number, time: number, pointer?: Spot): Spot & { heading: number } {
  const a = time / (5_000 + n * 1_300) + (n * Math.PI * 2) / SHOAL;
  const x = LAKE.x + Math.cos(a) * LAKE.rx * (0.55 - n * 0.08);
  const y = LAKE.y + Math.sin(a) * LAKE.ry * (0.5 - n * 0.06);
  const heading = Math.sin(a) > 0 ? -1 : 1;
  if (!pointer || !onLake(pointer)) return { x, y, heading };
  return { x: x + (pointer.x - x) * 0.45, y: y + (pointer.y - y) * 0.45, heading };
}

/** Whether a point on the drawing is on the lake's ice. */
export function onLake(at: Spot): boolean {
  return ((at.x - LAKE.x) / LAKE.rx) ** 2 + ((at.y - LAKE.y) / LAKE.ry) ** 2 < 1;
}

/** A fish's outline at (x, y), `length` long, nose towards `heading`, its tail waving at `wag`. */
export function fishShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  heading: number,
  wag: number,
) {
  const tail = x - heading * length * 0.5;
  ctx.beginPath();
  ctx.ellipse(x, y, length * 0.42, length * 0.17, 0, 0, Math.PI * 2);
  ctx.moveTo(tail, y);
  ctx.lineTo(tail - heading * length * 0.28, y - length * 0.2 + wag);
  ctx.lineTo(tail - heading * length * 0.28, y + length * 0.2 + wag);
  ctx.closePath();
  ctx.fill();
}

/** The ice of the lake, with its cracks, its rim of snow and the glint under the pointer. */
function ice(ctx: CanvasRenderingContext2D, time: number, pointer?: Spot) {
  ctx.fillStyle = colors.snowShade;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y + 0.6, LAKE.rx + 1.4, LAKE.ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  const sheen = ctx.createLinearGradient(LAKE.x - LAKE.rx, LAKE.y - LAKE.ry, LAKE.x + LAKE.rx, 80);
  sheen.addColorStop(0, colors.snow);
  sheen.addColorStop(0.35, colors.ice);
  sheen.addColorStop(1, colors.mountainFar);
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long streaks of light drifting slowly across the ice.
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.5;
  for (let n = 0; n < 3; n++) {
    const along = ((time / 9_000 + n / 3) % 1) * 2 - 1;
    ctx.globalAlpha = 0.45 * (1 - Math.abs(along));
    const x = LAKE.x + along * LAKE.rx * 0.7;
    ctx.beginPath();
    ctx.moveTo(x - 4, LAKE.y - 3 + n * 2.5);
    ctx.lineTo(x + 2, LAKE.y - 5 + n * 2.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (pointer && onLake(pointer)) {
    ctx.fillStyle = colors.snowLit;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(pointer.x, pointer.y, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(pointer.x - 0.6, pointer.y - 0.3, 1.4, 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** The shadows of the fish swimming under the ice. */
function shoal(ctx: CanvasRenderingContext2D, time: number, pointer?: Spot) {
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  for (let n = 0; n < SHOAL; n++) {
    const fish = fishUnderIce(n, time, pointer);
    fishShape(ctx, fish.x, fish.y, 5 - n * 0.6, fish.heading, Math.sin(time / 180 + n) * 0.5);
  }
  ctx.globalAlpha = 1;
}

/** The whole lake at `time`, with the pointer over it if it is there. */
export function drawLake(ctx: CanvasRenderingContext2D, trip: Trip, time: number, pointer?: Spot) {
  // The lake runs to the slab's edge and stops there, frozen over the side.
  ctx.save();
  ctx.beginPath();
  for (const [gx, gy] of SLAB) {
    const corner = iso(gx, gy);
    ctx.lineTo(corner.x, corner.y);
  }
  ctx.closePath();
  ctx.clip();
  ice(ctx, time, pointer);
  shoal(ctx, time, pointer);
  ctx.restore();
  drawHole(ctx, trip, time);
}
