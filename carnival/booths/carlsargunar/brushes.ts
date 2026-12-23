/**
 * The few shapes the coder's desk is painted with, beyond the diorama's own: a
 * filled face through points, a round blob, a four-pointed sparkle, a line of
 * lettering scaled to the drawing's 100 units, and a way onto the face of a
 * screen as the world's angle shows it.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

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
  const waist = r * 0.28;
  face(
    ctx,
    colour,
    [
      { x, y: y - r },
      { x: x + waist, y: y - waist },
      { x: x + r, y },
      { x: x + waist, y: y + waist },
      { x, y: y + r },
      { x: x - waist, y: y + waist },
      { x: x - r, y },
      { x: x - waist, y: y - waist },
    ],
    alpha,
  );
}

/**
 * Writes `text` centred on (x, y) in `font`, shrunk by `scale` so a font of
 * ordinary pixel size reads right in the drawing's 100 units.
 */
export function lettering(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  scale: number,
  font: string,
  colour: string,
  align: CanvasTextAlign = 'center',
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, 90 / scale);
  ctx.restore();
}

/**
 * Paints on the upright face that looks out to the lower left from the line
 * `gy` on the ground, as a screen does: `paint` draws with its origin at the
 * face's top left corner, `gx` along the ground and `top` above it, one unit
 * across running along the ground and one down running down the face.
 */
export function onFace(ctx: Ctx, gx: number, gy: number, top: number, paint: () => void) {
  const corner = iso(gx, gy, top);
  ctx.save();
  ctx.transform(1, 0.5, 0, 1, corner.x, corner.y);
  paint();
  ctx.restore();
}
