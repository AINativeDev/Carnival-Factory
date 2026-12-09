/**
 * The gallery's small shared brushes: the rounded blob its attendant, corks
 * and confetti are made of, its panels, its lettering and a seeded scatter.
 * Everything draws in the booth's 0 to 100 units, which `booth.ts` scales to
 * the square's size.
 */
import { type SignFamily, signFont } from '../../../src/northpole/theme';

/** The drawing context every part of the gallery paints on. */
export type Ctx = CanvasRenderingContext2D;

/** A filled ellipse round (x, y). */
export function blob(ctx: Ctx, x: number, y: number, rx: number, ry = rx): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A filled rounded rectangle. */
export function panel(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** One line of lettering centred on (x, y), `px` high, squeezed to fit `width`. */
export function lettering(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  px: number,
  width: number,
  family: SignFamily = 'sans',
): void {
  ctx.font = signFont(family, px);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, width);
}

/** A steady pseudo-random number from 0 to 1 for `n`, so scattered things stay put between frames. */
export function scatter(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43_758.5453;
  return s - Math.floor(s);
}
