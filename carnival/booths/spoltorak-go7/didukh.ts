/**
 * The didukh: a standing sheaf of wheat, its bundles tied with red thread and
 * stacked in steps, on split legs, hung with viburnum, ribbons and dried
 * flowers. Drawn round its foot at (0, 0), about 46 units tall, so each scene
 * places and scales it where it stands. Lit from the upper left like the rest
 * of the North Pole: the left of every ear catches the light.
 */
import { glow, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { decorations } from './decorations';
import { BUNDLES } from './story';

const { colors } = theme;

/** What the didukh looks like this frame. */
export interface Sheaf {
  /** Bundles tied so far, from 0 to 12. */
  bundles: number;
  /** How far its legs have split so it stands by itself, from 0 to 1. */
  standing: number;
  /** Decorations hung so far, from 0 to 9. */
  decorations: number;
  /** How long ago, in ms, the newest bundle or decoration was added, so it settles in; null for none. */
  newest: number | null;
  /** How warmly it glows from within, from 0 to 1. */
  inner: number;
  /** How far it leans towards the pointer, in units at its top. */
  lean: number;
}

/** The steps the bundles stack in, from the bottom: how many in each, how wide, how high. */
export const TIERS: readonly (readonly [count: number, width: number, y: number])[] = [
  [5, 21, -26],
  [4, 15, -33],
  [2, 8, -39],
  [1, 0, -44],
];

/** Where bundle `n` sits on the sheaf, and which way it fans, filling the steps from the bottom. */
export function bundleAt(n: number): { x: number; y: number; tilt: number } {
  let first = 0;
  for (const [count, width, y] of TIERS) {
    if (n < first + count) {
      const k = n - first;
      const across = count === 1 ? 0 : k / (count - 1) - 0.5;
      return { x: across * width, y, tilt: across * 0.7 };
    }
    first += count;
  }
  return { x: 0, y: -44, tilt: 0 };
}

/** One ear of wheat at (x, y), pointing up at `tilt` radians, lit on its left. */
function ear(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, len: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.ellipse(0.3, -len / 2, len * 0.2, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.ellipse(-0.15, -len / 2, len * 0.15, len * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  // The awns, the fine whiskers each ear holds up.
  ctx.strokeStyle = colors.glow;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 0.15;
  ctx.beginPath();
  ctx.moveTo(-0.3, -len);
  ctx.lineTo(-0.8, -len - 2);
  ctx.moveTo(0.3, -len);
  ctx.lineTo(0.8, -len - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** A bundle: a fan of ears on short straw, bound below them with red thread. */
export function bundle(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = colors.gingerbread;
  ctx.fillRect(-1.1, 0, 2.2, 5);
  for (let k = -3; k <= 3; k++) ear(ctx, k * 0.75, 0.5, k * 0.15, 4.8);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-1.4, 1.2, 2.8, 0.9);
  ctx.restore();
}

/** The stems below the tie, split into legs as the didukh stands. */
function legs(ctx: CanvasRenderingContext2D, standing: number) {
  const spread = [-6, -2.4, 2.4, 6];
  spread.forEach((foot, n) => {
    const x = foot * (0.25 + 0.75 * standing);
    ctx.fillStyle = n < 2 ? colors.gold : colors.gingerbread;
    ctx.beginPath();
    ctx.moveTo(-1.4 + n * 0.9, -14);
    ctx.lineTo(n * 0.9 - 0.5, -14);
    ctx.lineTo(x + 1, 0);
    ctx.lineTo(x - 1, 0);
    ctx.closePath();
    ctx.fill();
  });
}

/** The straw column from the tie up to the bundles, lit on its left. */
function column(ctx: CanvasRenderingContext2D, lean: number) {
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.moveTo(-2.2, -14);
  ctx.lineTo(2.2, -14);
  ctx.lineTo(1.6 + lean * 0.5, -40);
  ctx.lineTo(-1.6 + lean * 0.5, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.fillRect(-2, -26, 1.8, 12);
}

/** The didukh, with its foot at (x, y), `scale` times its own size. */
export function didukh(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sheaf: Sheaf,
  time: number,
) {
  shadow(ctx, x, y, 16 * scale);
  if (sheaf.inner > 0) glow(ctx, x, y - 30 * scale, 26 * scale, sheaf.inner * 1.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  legs(ctx, sheaf.standing);
  column(ctx, sheaf.lean);
  // The last sheaf of the harvest, the heart the other bundles are tied round.
  ctx.save();
  ctx.translate(sheaf.lean * 0.6, -40);
  ctx.scale(1.3, 1.3);
  bundle(ctx, 0, 0, 0);
  ctx.restore();
  const sway = Math.sin(time / 1300) * 0.03;
  for (let n = 0; n < Math.min(sheaf.bundles, BUNDLES); n++) {
    const at = bundleAt(n);
    const isNewest = n === sheaf.bundles - 1 && sheaf.newest !== null;
    const drop = isNewest ? Math.max(0, 1 - (sheaf.newest ?? 0) / 400) : 0;
    const lean = sheaf.lean * ((-at.y - 20) / 24);
    bundle(ctx, at.x + lean, at.y - drop * 8, at.tilt + sway);
  }
  // The red thread round its waist, where the legs split from the column.
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-2.6, -15.5, 5.2, 1.8);
  ctx.fillStyle = colors.cream;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(-2.6, -15.5, 2, 0.6);
  ctx.globalAlpha = 1;
  decorations(ctx, sheaf.decorations, sheaf.newest, time);
  ctx.restore();
}
