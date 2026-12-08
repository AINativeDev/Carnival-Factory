/**
 * The few strokes every part of the hot chocolate booth is painted with:
 * filled shapes, dots, scaled lettering and painting on the machine's front,
 * so each part of the scene reads as what it draws rather than as canvas calls.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

/** The canvas every part of the booth paints on. */
export type Ctx = CanvasRenderingContext2D;

/** A filled shape through `points`, at `alpha`. */
export function poly(ctx: Ctx, color: string, points: readonly Point[], alpha = 1) {
  ctx.fillStyle = color;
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

/** A filled dot, at `alpha`. */
export function dot(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1) {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A filled oval, `rx` by `ry`. */
export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A rounded rectangle, filled, at `alpha`. */
export function panel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha = 1,
) {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) / 3);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * Lettering at the square's 0 to 100 units: the font is set at its full pixel
 * size and shrunk by `scale`, so it stays crisp, and it never runs wider than
 * `width` units.
 */
export function letter(ctx: Ctx, text: string, x: number, y: number, scale: number, width: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillText(text, 0, 0, width / scale);
  ctx.restore();
}

/** Where the machine's front face starts: its top left corner on the slab's grid, at the height of its top. */
export const FACE = { gx: -17, gy: -9, z: 42 };

/** A point on the machine's front, `u` along it to the right and `v` down from its top. */
export function onFace(u: number, v: number): Point {
  const corner = iso(FACE.gx, FACE.gy, FACE.z);
  return { x: corner.x + u, y: corner.y + u / 2 + v };
}

/**
 * Paints on the machine's front, which faces the lower left, in its own flat
 * units: `u` along it and `v` down from its top, so signs and the hatch sit
 * on it in the world's perspective.
 */
export function onFront(ctx: Ctx, paint: () => void) {
  const corner = onFace(0, 0);
  ctx.save();
  ctx.transform(1, 0.5, 0, 1, corner.x, corner.y);
  paint();
  ctx.restore();
}
