/**
 * One churro, the booth's hero: a long, ridged stick of golden fried dough,
 * lit along its upper side, dusted with sugar and dipped in chocolate at one
 * end. The three giant ones on the cart's roof and every churro in the air are
 * drawn with it, so they read as the same treat at any size.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The drawing context every part of the booth paints on. */
export type Ctx = CanvasRenderingContext2D;

/** Where the sugar specks sit along a churro, as fractions of its length and its width. */
const SUGAR: readonly (readonly [number, number])[] = [
  [-0.36, -0.2],
  [-0.22, 0.15],
  [-0.08, -0.25],
  [0.05, 0.1],
  [0.18, -0.15],
  [0.3, 0.22],
  [0.4, -0.05],
];

/**
 * A churro centred on (x, y), `length` long and `width` thick, turned by
 * `angle` radians from lying flat, its chocolate end to the right. `sugar`
 * from 0 to 1 is how brightly its sugar catches the light.
 */
export function churro(
  ctx: Ctx,
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  sugar = 0.8,
) {
  const half = length / 2;
  const r = width / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // The fried dough, darker on its shaded underside.
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.roundRect(-half, -r, length, width, r);
  ctx.fill();
  ctx.fillStyle = colors.wood;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.roundRect(-half + r * 0.4, r * 0.1, length - r * 0.8, r * 0.9, r * 0.5);
  ctx.fill();
  // The star-shaped ridges running its length.
  ctx.strokeStyle = colors.cocoa;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = width * 0.08;
  for (const across of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(-half + r, across * r);
    ctx.lineTo(half - r, across * r);
    ctx.stroke();
  }
  // Its lit top edge, from the upper left.
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.roundRect(-half + r * 0.6, -r * 0.85, length - r * 1.6, r * 0.45, r * 0.2);
  ctx.fill();
  // The chocolate dip at its end.
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(half - length * 0.24, -r * 1.05, length * 0.24, width * 1.05, r);
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(half - length * 0.2, -r * 0.8, length * 0.12, r * 0.25);
  // Sugar.
  ctx.fillStyle = colors.cream;
  ctx.globalAlpha = sugar;
  const speck = Math.max(width * 0.12, 0.25);
  for (const [along, side] of SUGAR) ctx.fillRect(along * length, side * width, speck, speck);
  ctx.globalAlpha = 1;
  ctx.restore();
}
