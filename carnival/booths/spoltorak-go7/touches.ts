/**
 * The small things every scene shares: snow drifting down, the burst of
 * golden chaff where a tap lands, and a little warm light that follows the
 * pointer, as if the family spirit were keeping the visitor company.
 */
import { glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import type { Burst } from './story';

const { colors } = theme;

/** How long a tap's burst of chaff lasts, in ms. */
export const BURST_MS = 700;

/** Snow falling slowly over the whole square, each flake on its own drift. */
export function snowfall(ctx: CanvasRenderingContext2D, time: number, flakes = 30) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < flakes; n++) {
    const fall = (time / (70 + (n % 5) * 12) + n * 37) % 100;
    const x = (n * 29 + Math.sin(time / 1500 + n) * 4) % 100;
    ctx.globalAlpha = 0.5 + (n % 3) * 0.2;
    ctx.beginPath();
    ctx.arc(x, fall, 0.35 + (n % 3) * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Where chaff speck `n` of a burst is, `p` of the way through it, from the tap at `from`. */
export function speckAt(from: Point, n: number, p: number): Point {
  const a = (n / 10) * Math.PI * 2 + 0.3;
  const reach = 3 + 7 * p;
  return { x: from.x + Math.cos(a) * reach, y: from.y + Math.sin(a) * reach + p * p * 6 };
}

/** The golden chaff flying out from the last tap, fading as it falls. */
export function chaff(ctx: CanvasRenderingContext2D, burst: Burst | null, time: number) {
  if (!burst) return;
  const p = (time - burst.at) / BURST_MS;
  if (p < 0 || p >= 1) return;
  glow(ctx, burst.x, burst.y, 7, 1 - p);
  ctx.fillStyle = colors.gold;
  ctx.globalAlpha = 1 - p;
  for (let n = 0; n < 10; n++) {
    const at = speckAt(burst, n, p);
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, 0.5, 1, n, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A small warm light where the pointer is. */
export function companion(ctx: CanvasRenderingContext2D, pointer: Point | undefined, time: number) {
  if (!pointer) return;
  const bob = Math.sin(time / 400) * 0.8;
  glow(ctx, pointer.x, pointer.y + bob, 6, 0.8);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y + bob, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
