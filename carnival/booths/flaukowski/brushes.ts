/**
 * The few shapes the wagon and its wonders are painted with, beyond the
 * diorama's own: a filled face through points, a round blob, a four-pointed
 * sparkle, a soft coloured halo, a line of lettering scaled to the drawing's
 * 100 units and a dark panel for words to sit on.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The drawing context every part of the booth paints on. */
export type Ctx = CanvasRenderingContext2D;

/** Points from a flat list of numbers, x then y: shorter to write out for hand-placed shapes. */
export function pts(...xy: number[]): Point[] {
  const out: Point[] = [];
  for (let n = 0; n + 1 < xy.length; n += 2) out.push({ x: xy[n] ?? 0, y: xy[n + 1] ?? 0 });
  return out;
}

/** Fills the flat face through `points` in `colour`, at `alpha`. */
export function face(ctx: Ctx, colour: string, points: readonly Point[], alpha = 1) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  points.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A filled ellipse at (x, y), `rx` wide and `ry` tall each way. */
export function blob(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  colour: string,
  alpha = 1,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A filled circle at (x, y), `r` round. */
export function disc(ctx: Ctx, x: number, y: number, r: number, colour: string, alpha = 1) {
  blob(ctx, x, y, r, r, colour, alpha);
}

/** A soft halo of `colour` round (x, y), in three fading rings, at `strength` from 0 to 1. */
export function halo(ctx: Ctx, x: number, y: number, r: number, colour: string, strength = 1) {
  for (const k of [1, 0.65, 0.35]) disc(ctx, x, y, r * k, colour, 0.12 * strength);
}

/** A four-pointed sparkle at (x, y), `r` from its middle to each point. */
export function sparkle(ctx: Ctx, x: number, y: number, r: number, colour: string, alpha = 1) {
  const w = r * 0.28;
  face(
    ctx,
    colour,
    pts(
      x,
      y - r,
      x + w,
      y - w,
      x + r,
      y,
      x + w,
      y + w,
      x,
      y + r,
      x - w,
      y + w,
      x - r,
      y,
      x - w,
      y - w,
    ),
    alpha,
  );
}

/** A line from `a` to `b` in `colour`, `width` thick, with round ends. */
export function line(ctx: Ctx, a: Point, b: Point, colour: string, width: number, alpha = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * Writes `text` centred on (x, y) in `font`, shrunk by `scale` so a font of
 * ordinary pixel size reads right in the drawing's 100 units, and squeezed to
 * fit `widest` units.
 */
export function lettering(
  ctx: Ctx,
  text: string,
  at: Point,
  scale: number,
  font: string,
  colour: string,
  widest = 90,
) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, widest / scale);
  ctx.restore();
}

/** A dark, rounded panel for words to sit on, so they read over the scene. */
export function panel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  alpha = 0.85,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(3, h / 2));
  ctx.fill();
  ctx.globalAlpha = 1;
}
