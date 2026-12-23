/**
 * The few shapes the ice cave is painted with, beyond the diorama's own: a
 * filled face through points, a round blob, a four-pointed sparkle of fairy
 * dust and a line of lettering scaled to the drawing's 100 units.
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

/** Points from a flat list of numbers, x then y: shorter to write out for hand-placed shapes. */
export function pts(...xy: number[]): Point[] {
  const out: Point[] = [];
  for (let n = 0; n + 1 < xy.length; n += 2) out.push({ x: xy[n] ?? 0, y: xy[n + 1] ?? 0 });
  return out;
}

/** A filled circle at (x, y), `r` round. */
export function disc(ctx: Ctx, x: number, y: number, r: number, colour: string, alpha = 1) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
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

/**
 * Writes `text` centred on (x, y) in `font`, shrunk by `scale` so a font of
 * ordinary pixel size reads right in the drawing's 100 units, and squeezed to
 * fit `widest` units.
 */
export function lettering(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  scale: number,
  font: string,
  colour: string,
  widest = 90,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, widest / scale);
  ctx.restore();
}

/** A dark, rounded panel for words to sit on, so they read over the ice. */
export function panel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  alpha = 0.82,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(4, h / 2));
  ctx.fill();
  ctx.globalAlpha = 1;
}
