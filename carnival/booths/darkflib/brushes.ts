/**
 * The few shapes Club Flib is painted with, beyond the diorama's own: a
 * filled face through points, a round blob, a line with round ends, and
 * lettering scaled to the drawing's 100 units.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The drawing context every part of the booth paints on. */
export type Ctx = CanvasRenderingContext2D;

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
 * Writes `text` centred on `at` in `font`, shrunk by `scale` so a font of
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

/** A rounded panel from (x, y), `w` by `h`, in `colour` at `alpha`. */
export function panel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  alpha = 1,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) / 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The point a `t` of the way from `a` to `b`. */
export function towards(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
