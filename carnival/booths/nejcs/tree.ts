/**
 * The orchard behind the stand: a big apple tree at the back left and a small
 * one at the back right, leaves stirring in the breeze, hung with red and
 * yellow apples that sway, glow under the pointer and grow back once picked.
 */
import { glow, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';
import { apple } from './candy';
import { type Pick, ripeness } from './game';
import { swayOf, TREE_APPLES } from './orchard';

const { colors } = theme;

/** One leafy blob of a canopy: its middle and how round it is. */
type Blob = readonly [x: number, y: number, r: number];

/** The two trees: where each trunk stands, how tall it is, and its canopy, back blobs first. */
const TREES: readonly { x: number; y: number; h: number; blobs: readonly Blob[] }[] = [
  {
    x: 23,
    y: 61,
    h: 22,
    blobs: [
      [22, 26, 10],
      [13, 35, 9],
      [31, 33, 9],
      [22, 38, 10],
    ],
  },
  {
    x: 79,
    y: 59,
    h: 19,
    blobs: [
      [79, 31, 7],
      [74, 37, 6.5],
      [85, 38, 6.5],
      [79, 39, 6],
    ],
  },
];

/** A trunk standing on (x, y), `h` tall, lit on the left, with two boughs reaching up into the leaves. */
function trunk(ctx: Ctx, x: number, y: number, h: number) {
  shadow(ctx, x + 3, y, 16);
  face(ctx, colors.wood, [
    { x: x - 1.8, y },
    { x, y: y + 0.8 },
    { x, y: y - h },
    { x: x - 1.1, y: y - h },
  ]);
  face(ctx, colors.cocoa, [
    { x, y: y + 0.8 },
    { x: x + 1.8, y },
    { x: x + 1.1, y: y - h },
    { x, y: y - h },
  ]);
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - h * 0.6);
    ctx.lineTo(x + side * h * 0.3, y - h * 0.95);
    ctx.stroke();
  }
}

/** A leafy blob at (x, y), `r` round, darker on its shaded right, lit at the upper left, with snow on top. */
function blob(ctx: Ctx, [x, y, r]: Blob, stir: number) {
  const bx = x + stir;
  disc(ctx, bx, y, r, colors.pineDark);
  disc(ctx, bx - r * 0.18, y - r * 0.12, r * 0.82, colors.pine);
  disc(ctx, bx - r * 0.4, y - r * 0.35, r * 0.4, colors.mint, 0.22);
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(bx - r * 0.2, y - r * 0.82, r * 0.5, r * 0.18, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A wicker basket of picked apples at the big tree's foot. */
function basket(ctx: Ctx, time: number) {
  shadow(ctx, 15, 64, 9);
  apple(ctx, 13, 59.6, 1.5, 'red', time);
  apple(ctx, 16, 59.2, 1.5, 'yellow', time);
  apple(ctx, 14.6, 58, 1.4, 'red', time);
  face(ctx, colors.gingerbread, [
    { x: 10.5, y: 59.5 },
    { x: 15, y: 60.5 },
    { x: 14.4, y: 64.4 },
    { x: 11.6, y: 63.6 },
  ]);
  face(ctx, colors.wood, [
    { x: 15, y: 60.5 },
    { x: 19, y: 59.2 },
    { x: 17.8, y: 63.4 },
    { x: 14.4, y: 64.4 },
  ]);
}

/**
 * Both trees with their apples at `time`. An apple picked in `picks` shrinks to
 * a bud and grows back, and the one at `hovered` glows and swells.
 */
export function orchard(ctx: Ctx, time: number, picks: readonly Pick[], hovered?: number) {
  TREES.forEach((tree, t) => {
    trunk(ctx, tree.x, tree.y, tree.h);
    tree.blobs.forEach((b, n) => {
      blob(ctx, b, 0.5 * Math.sin(time / 1400 + n + t * 2));
    });
  });
  basket(ctx, time);
  TREE_APPLES.forEach((a, n) => {
    const ripe = ripeness(picks, n, time);
    if (ripe <= 0) return;
    const { dx, dy } = swayOf(n, time);
    const near = n === hovered;
    if (near) glow(ctx, a.x + dx, a.y + dy, 6, 0.9);
    const r = (near ? 2.7 : 2.2) * (0.3 + 0.7 * ripe);
    apple(ctx, a.x + dx, a.y + dy, r, a.colour, time);
  });
}
