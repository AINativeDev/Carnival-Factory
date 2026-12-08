/**
 * The giant evergreen at the back of the plaza, the booth's hero: tiers of
 * needles lit on the left and shaded on the right, its lights, and the
 * glowing star on top, which shines brighter with a show.
 */
import { glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { drawBulbs, TREE, treeHalfWidth } from './tree-lights';

const { colors } = theme;

/** The tree's tiers, as fractions of its height from the tip: where each starts and ends. */
const TIERS: readonly (readonly [peak: number, bottom: number])[] = [
  [0, 0.3],
  [0.15, 0.5],
  [0.33, 0.7],
  [0.52, 0.86],
  [0.7, 1],
];

const height = TREE.foot - TREE.tip;

/** One tier of needles from `peak` to `bottom` on screen, its skirt in soft points. */
function tier(ctx: CanvasRenderingContext2D, peak: number, bottom: number, sway: number) {
  const half = treeHalfWidth(bottom) * 1.04;
  const points = 7;
  const skirt = (side: number) => {
    for (let k = 0; k <= points; k++) {
      const x = TREE.x + side * half * (1 - k / points);
      const dip = k % 2 ? 1.6 : 0;
      ctx.lineTo(x + sway * (1 - k / points), bottom + dip);
    }
  };
  ctx.fillStyle = colors.pine;
  ctx.beginPath();
  ctx.moveTo(TREE.x, peak);
  ctx.lineTo(TREE.x - half + sway, bottom);
  skirt(-1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.pineDark;
  ctx.beginPath();
  ctx.moveTo(TREE.x, peak);
  ctx.lineTo(TREE.x + half + sway, bottom);
  skirt(1);
  ctx.closePath();
  ctx.fill();
}

/** The star on the tree's tip, a little larger and warmer while the tree flares. */
function star(ctx: CanvasRenderingContext2D, time: number, flare: number) {
  const x = TREE.x;
  const y = TREE.tip - 2.2;
  const shine = 0.85 + 0.15 * Math.sin(time / 1100);
  glow(ctx, x, y, 9 + flare * 5, shine + flare * 0.6);
  const r = 3.4 + flare * 0.6;
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5 + Math.sin(time / 3000) * 0.06;
    const reach = k % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = shine;
  ctx.beginPath();
  ctx.arc(x - 0.4, y - 0.3, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The whole tree at `time`: its warm halo, its tiers, its lights and its star. */
export function drawTree(
  ctx: CanvasRenderingContext2D,
  time: number,
  flare: number,
  near: Point | undefined,
) {
  glow(ctx, TREE.x, TREE.tip + height * 0.55, 30, 0.55 + flare * 0.5);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(TREE.x - 1.4, TREE.foot - 2, 2.8, 4);
  for (const [peak, bottom] of TIERS) {
    const sway = Math.sin(time / 2400 + peak * 3) * 0.25 * peak;
    tier(ctx, TREE.tip + peak * height, TREE.tip + bottom * height, sway);
  }
  drawBulbs(ctx, time, flare, near);
  star(ctx, time, flare);
}
