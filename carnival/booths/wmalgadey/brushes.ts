/**
 * The few shapes the arcade is painted with, beyond the diorama's own: a
 * filled face through points, a rectangle, a round blob, a line with round
 * ends, lettering and glowing neon lettering scaled to the drawing's 100
 * units, and a pixel sprite for the cabinet's game.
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

/** Fills the rectangle from (x, y), `w` wide and `h` tall, in `colour`. */
export function rect(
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
  ctx.fillRect(x, y, w, h);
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

/**
 * Neon tube lettering: `text` as `lettering` writes it, with a soft halo of
 * wider strokes round it, `strength` from 0 to 1 for how brightly it is lit.
 */
export function neon(
  ctx: Ctx,
  text: string,
  at: Point,
  scale: number,
  font: string,
  colour: string,
  strength: number,
  widest = 90,
) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = colour;
  ctx.lineJoin = 'round';
  for (const width of [14, 8, 4]) {
    ctx.globalAlpha = 0.12 * strength;
    ctx.lineWidth = width;
    ctx.strokeText(text, 0, 0, widest / scale);
  }
  ctx.globalAlpha = 0.55 + 0.45 * strength;
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, widest / scale);
  ctx.restore();
}

/**
 * A pixel sprite with its top-left at (x, y), `px` units a pixel: each row a
 * string, each letter a pixel in the colour `inks` gives it, a dot or an
 * unknown letter left clear.
 */
export function sprite(
  ctx: Ctx,
  rows: readonly string[],
  x: number,
  y: number,
  px: number,
  inks: ReadonlyMap<string, string>,
) {
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ink = inks.get(row.charAt(c));
      // A hair over a pixel, so neighbouring pixels meet without seams.
      if (ink) rect(ctx, x + c * px, y + r * px, px + 0.05, px + 0.05, ink);
    }
  });
}
