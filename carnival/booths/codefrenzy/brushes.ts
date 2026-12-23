/**
 * The few shapes the station is painted with, beyond the diorama's own: a
 * filled face through points, discs and ovals, a heart, a little star and a
 * line of lettering scaled to the drawing's 100 units.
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

/** A filled oval at (x, y), `rx` across and `ry` down from its middle. */
export function oval(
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
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A filled circle at (x, y), `r` round. */
export function disc(ctx: Ctx, x: number, y: number, r: number, colour: string, alpha = 1) {
  oval(ctx, x, y, r, r, colour, alpha);
}

/** A round-capped line from `from` to `to`, `width` thick. */
export function line(ctx: Ctx, from: Point, to: Point, width: number, colour: string, alpha = 1) {
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A heart at (x, y), `r` from its middle to each side. */
export function heart(ctx: Ctx, x: number, y: number, r: number, colour: string, alpha = 1) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A star of `points` points at (x, y), `r` to each tip, turned by `turn`: star anise, or a twinkle. */
export function star(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  colour: string,
  turn = 0,
  points = 5,
) {
  const corners: Point[] = [];
  for (let k = 0; k < points * 2; k++) {
    const a = turn + (k * Math.PI) / points;
    const reach = k % 2 ? r * 0.42 : r;
    corners.push({ x: x + Math.sin(a) * reach, y: y - Math.cos(a) * reach });
  }
  face(ctx, colour, corners);
}

/**
 * Writes `text` centred on (x, y) in `font`, shrunk by `scale` so a font of
 * ordinary pixel size reads right in the drawing's 100 units, no wider than `width`.
 */
export function lettering(
  ctx: Ctx,
  text: string,
  at: Point,
  scale: number,
  font: string,
  colour: string,
  width = 90,
) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, width / scale);
  ctx.restore();
}
