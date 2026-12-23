/**
 * Drawing the toffee apples: glossy berry-red fruit under a golden glaze, each
 * on its stick with a little spell tag, growing back after it's picked and
 * glowing when the pointer comes near, its spell shown above it.
 */
import type { Point } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { spellFor } from './apples';
import { type Ctx, disc, face, lettering, sparkle } from './brushes';
import { type Game, REGROW } from './game';

const { colors } = theme;

/** One toffee apple at (x, y), `r` round. */
function toffeeApple(ctx: Ctx, x: number, y: number, r: number, time: number, n: number) {
  disc(ctx, x + r * 0.25, y + r * 0.95, r * 0.8, colors.shadow, 0.3);
  disc(ctx, x, y, r, colors.berry);
  // The shaded right of the fruit, turned from the upper-left light.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  disc(ctx, x + r * 0.7, y + r * 0.4, r, colors.shadow, 0.35);
  // The toffee glaze over the top, with drips down the sides.
  face(
    ctx,
    colors.gold,
    [
      { x: x - r, y: y - r * 0.1 },
      { x: x - r * 0.5, y: y + r * 0.25 },
      { x: x - r * 0.1, y: y + r * (0.05 + 0.2 * Math.sin(time / 900 + n)) },
      { x: x + r * 0.35, y: y + r * 0.35 },
      { x: x + r, y: y - r * 0.05 },
      { x: x + r, y: y - r },
      { x: x - r, y: y - r },
    ],
    0.6,
  );
  ctx.restore();
  disc(ctx, x - r * 0.4, y - r * 0.45, r * 0.25, colors.snowLit, 0.85);
  // The stick, and the little spell tag tied to it.
  ctx.fillStyle = colors.wood;
  ctx.fillRect(x - r * 0.1, y - r * 2, r * 0.2, r * 1.2);
  const sway = Math.sin(time / 700 + n * 1.7) * r * 0.15;
  face(ctx, colors.cream, [
    { x: x + r * 0.1, y: y - r * 1.8 },
    { x: x + r * 0.75 + sway, y: y - r * 1.95 },
    { x: x + r * 0.8 + sway, y: y - r * 1.45 },
    { x: x + r * 0.15, y: y - r * 1.35 },
  ]);
  disc(ctx, x + r * 0.5 + sway, y - r * 1.65, r * 0.12, colors.violet);
}

/** The spell an apple holds, written on a scroll over the counter below it while the pointer is near. */
function spellTag(ctx: Ctx, at: Point, text: string) {
  const width = Math.min(46, 6 + text.length * 1.45);
  const y = at.y + 7;
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.roundRect(at.x - width / 2, y - 3, width, 6, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  lettering(ctx, text, at.x, y, 0.15, canvasFont('body', 'bold'), colors.glow);
}

/**
 * Every apple on the counter at `time`: grown ones bobbing, picked ones
 * swelling back, and the one under the pointer glowing.
 */
export function apples(
  ctx: Ctx,
  points: readonly Point[],
  game: Game,
  time: number,
  hovered: number | undefined,
  scale: number,
) {
  points.forEach((p, n) => {
    const apple = game.apples.at(n);
    if (!apple) return;
    const grown = Math.min(1, Math.max(0, (time - apple.pickedAt) / REGROW));
    if (grown <= 0) return;
    const near = n === hovered && grown >= 1;
    if (near) {
      disc(ctx, p.x, p.y, 4.4 * scale, colors.glow, 0.35);
      sparkle(ctx, p.x - 2.5 * scale, p.y - 3 * scale, scale, colors.glow);
    }
    toffeeApple(ctx, p.x, p.y, (near ? 2.4 : 2.05) * scale * grown, time, n);
  });
}

/** The spell of the apple under the pointer, once it has grown back and the cart stands still. */
export function hoveredSpell(
  ctx: Ctx,
  points: readonly Point[],
  game: Game,
  time: number,
  hovered: number | undefined,
) {
  if (hovered === undefined) return;
  const at = points.at(hovered);
  const apple = game.apples.at(hovered);
  if (at && apple && time - apple.pickedAt >= REGROW)
    spellTag(ctx, at, spellFor(hovered, apple.eaten));
}
