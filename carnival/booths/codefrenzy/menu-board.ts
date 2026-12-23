/**
 * The chalkboard on its easel by the cabin that tells customers what's
 * pouring: each flavour with its colour, the alcohol-free one marked, and,
 * while someone plays, the flavour of the order wanted ringed in gold.
 */
import { shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, heart, lettering } from './brushes';
import { FLAVOURS } from './menu';

const { colors } = theme;

/** Where the board hangs: its left edge, its top and its size. */
const BOARD = { x: 2.5, y: 30, w: 21, h: 26 };

/** The menu board, with flavour `wanted` ringed when an order is waiting for it. */
export function menuBoard(ctx: Ctx, time: number, wanted: number | undefined) {
  const { x, y, w, h } = BOARD;
  shadow(ctx, x + w / 2 + 2, 70, 18);
  face(ctx, colors.cocoa, [
    { x: x + 3, y: y + h },
    { x: x + 4.4, y: y + h },
    { x: x + 2.6, y: 70 },
    { x: x + 1.2, y: 70 },
  ]);
  face(ctx, colors.cocoa, [
    { x: x + w - 4.4, y: y + h },
    { x: x + w - 3, y: y + h },
    { x: x + w - 1.2, y: 70 },
    { x: x + w - 2.6, y: 70 },
  ]);
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 1.6);
  ctx.fill();
  ctx.fillStyle = colors.night;
  ctx.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
  face(
    ctx,
    colors.shadow,
    [
      { x: x + w - 1.2, y: y + 1.2 },
      { x: x + w - 1.2, y: y + h - 1.2 },
      { x: x + w - 6, y: y + h - 1.2 },
    ],
    0.4,
  );
  lettering(
    ctx,
    'Menu',
    { x: x + w / 2, y: y + 4.2 },
    0.2,
    signFont('rounded', 24),
    colors.lantern,
    w - 4,
  );
  heart(ctx, x + 3.4, y + 4.3, 0.9, colors.berry, 0.6 + 0.4 * Math.sin(time / 1_100));
  heart(ctx, x + w - 3.4, y + 4.3, 0.9, colors.berry, 0.6 + 0.4 * Math.sin(time / 1_100 + 2));
  FLAVOURS.forEach((flavour, n) => {
    const row = y + 9.6 + n * 5.4;
    if (wanted === n) {
      ctx.strokeStyle = colors.gold;
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time / 300);
      ctx.beginPath();
      ctx.roundRect(x + 1.8, row - 2.3, w - 3.6, flavour.alcoholFree ? 6.6 : 4.6, 1.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    disc(ctx, x + 4, row, 1.2, flavour.colour);
    lettering(
      ctx,
      flavour.name,
      { x: x + w / 2 + 1.6, y: row + 0.1 },
      0.15,
      signFont('rounded', 22),
      colors.snow,
      w - 8,
    );
    if (flavour.alcoholFree)
      lettering(
        ctx,
        'alcohol-free',
        { x: x + w / 2 + 1.6, y: row + 2.9 },
        0.12,
        signFont('rounded', 20, false, true),
        colors.mint,
        w - 8,
      );
  });
}
