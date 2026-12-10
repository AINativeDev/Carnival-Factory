/**
 * The border of Ukrainian cross-stitch round the square, like the hem of an
 * embroidered rushnyk: a cream band at the top and bottom with red diamonds
 * and dark crosses, and a thin stitched line down each side.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** How tall the top and bottom bands are, in units. */
export const BAND = 5;
/** One stitch's size, in units. */
const STITCH = 0.9;

/** The stitches of one diamond motif, as [column, row] offsets from its middle. */
export const MOTIF: readonly (readonly [number, number])[] = [
  [0, -2],
  [-1, -1],
  [1, -1],
  [-2, 0],
  [0, 0],
  [2, 0],
  [-1, 1],
  [1, 1],
  [0, 2],
];

/** One cross-stitch at (x, y): a small square of thread with its cross. */
function stitch(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillRect(x - STITCH / 2, y - STITCH / 2, STITCH, STITCH);
}

/** A band of motifs across the square, its middle at `y`. */
function band(ctx: CanvasRenderingContext2D, y: number) {
  ctx.fillStyle = colors.cream;
  ctx.fillRect(0, y - BAND / 2, 100, BAND);
  for (let x = 5; x < 100; x += 10) {
    ctx.fillStyle = colors.berry;
    for (const [col, row] of MOTIF) stitch(ctx, x + col * STITCH, y + row * STITCH);
    ctx.fillStyle = colors.ink;
    stitch(ctx, x + 5, y - STITCH);
    stitch(ctx, x + 5, y + STITCH);
    stitch(ctx, x + 5 - STITCH, y);
    stitch(ctx, x + 5 + STITCH, y);
  }
}

/** The whole border: both bands and the stitched sides. */
export function embroidery(ctx: CanvasRenderingContext2D) {
  band(ctx, BAND / 2);
  band(ctx, 100 - BAND / 2);
  ctx.fillStyle = colors.berry;
  for (let y = BAND + 1; y < 100 - BAND; y += 2.4) {
    stitch(ctx, 1, y);
    stitch(ctx, 99, y);
  }
}
