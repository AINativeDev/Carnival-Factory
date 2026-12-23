/**
 * The few shapes the retreat is painted with, beyond the diorama's own: a
 * filled face through points, a round blob, a line with round ends, and
 * lettering scaled to the drawing's 100 units.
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

/** A filled ellipse at (x, y), `rx` wide and `ry` tall each way, turned by `turn` radians. */
export function blob(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  colour: string,
  alpha = 1,
  turn = 0,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), turn, 0, Math.PI * 2);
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

/** A wooden board from (x, y), `w` by `h`: a darker frame round lighter planks with their seams. */
export function board(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  wood: string,
  frame: string,
) {
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 1.2);
  ctx.fill();
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.roundRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6, 0.8);
  ctx.fill();
  const seams = Math.max(1, Math.round(h / 3.5));
  for (let n = 1; n < seams; n++) {
    const sy = y + (h * n) / seams;
    line(ctx, { x: x + 1.2, y: sy }, { x: x + w - 1.2, y: sy }, frame, 0.25, 0.5);
  }
}
