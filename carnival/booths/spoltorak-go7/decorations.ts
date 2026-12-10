/**
 * What the didukh is hung with: clusters of red viburnum berries, ribbons and
 * dried flowers, each settling into its place with a soft glow (instead of the
 * chime the request first asked for, since a booth makes no sound). Drawn in
 * the didukh's own units, round its foot at (0, 0).
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The three kinds of decoration, hung in turn. */
export const KINDS = ['viburnum', 'ribbon', 'flower'] as const;
/** One kind of decoration. */
export type Kind = (typeof KINDS)[number];

/** Where each decoration hangs on the didukh, in the order they are added. */
export const PLACES: readonly (readonly [x: number, y: number])[] = [
  [-3.5, -16],
  [2.6, -15],
  [-7, -27],
  [6.5, -28],
  [0, -18],
  [-5, -34],
  [4.8, -35],
  [-2, -40],
  [2.4, -42],
];

/** How long a new decoration takes to settle into its place, in ms. */
export const SETTLE_MS = 500;

/** The kind of decoration `n`. */
export function kindOf(n: number): Kind {
  return KINDS[n % KINDS.length] ?? 'viburnum';
}

/** A cluster of viburnum berries, lit on their upper left. */
function viburnum(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const berries = [
    [0, 0],
    [1.3, 0.4],
    [-1.2, 0.5],
    [0.5, 1.4],
    [-0.6, 1.5],
  ] as const;
  for (const [dx, dy] of berries) {
    ctx.fillStyle = colors.berry;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.cream;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x + dx - 0.3, y + dy - 0.3, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = colors.pineDark;
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y - 1, 1.4, 0.6, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A bow of ribbon with two tails that stir slowly. */
function ribbon(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const stir = Math.sin(time / 900 + x) * 0.6;
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 2.4, y - 1.3);
  ctx.lineTo(x - 2.4, y + 1.3);
  ctx.moveTo(x, y);
  ctx.lineTo(x + 2.4, y - 1.3);
  ctx.lineTo(x + 2.4, y + 1.3);
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(x - 0.4, y);
  ctx.lineTo(x - 1.4 + stir, y + 5);
  ctx.lineTo(x - 0.4 + stir, y + 5);
  ctx.closePath();
  ctx.moveTo(x + 0.4, y);
  ctx.lineTo(x + 1.6 - stir, y + 4.4);
  ctx.lineTo(x + 0.6 - stir, y + 4.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(x, y, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** A dried flower: five petals round a golden heart. */
function flower(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = colors.violet;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 1, y + Math.sin(a) * 1, 0.8, 0.5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.arc(x, y, 0.55, 0, Math.PI * 2);
  ctx.fill();
}

/** The first `count` decorations, the newest settling down from above `newest` ms after it was hung. */
export function decorations(
  ctx: CanvasRenderingContext2D,
  count: number,
  newest: number | null,
  time: number,
) {
  PLACES.slice(0, count).forEach(([x, px], n) => {
    const settling = n === count - 1 && newest !== null && newest < SETTLE_MS;
    const left = settling ? 1 - newest / SETTLE_MS : 0;
    const y = px - left * left * 6;
    if (settling) glow(ctx, x, y, 6, left);
    const kind = kindOf(n);
    if (kind === 'viburnum') viburnum(ctx, x, y);
    else if (kind === 'ribbon') ribbon(ctx, x, y, time);
    else flower(ctx, x, y);
  });
}
