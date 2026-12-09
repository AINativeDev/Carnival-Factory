/**
 * The magic in the air: sparkles drifting up all the time, the puff of snow and
 * stars the cart vanishes and reappears in, and the burst a spell makes as its
 * words float up from the apple it came from.
 */
import type { Point } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, lettering, sparkle } from './brushes';
import { CAST_LIFE, type Cast } from './game';

const { colors } = theme;
const SPARKLE_COLOURS = [colors.glow, colors.violet, colors.mint, colors.gold] as const;

/** Where drifting sparkle `n` is at `time`, from 0 to 100 across and down, and how bright, from 0 to 1. */
export function moteAt(n: number, time: number): { x: number; y: number; bright: number } {
  const rise = (time / (7_000 + (n % 4) * 1_300) + n * 0.37) % 1;
  return {
    x: (n * 23.7 + Math.sin(time / 1_900 + n) * 4 + 200) % 100,
    y: 96 - rise * 92,
    bright: Math.sin(rise * Math.PI) * (0.65 + 0.35 * Math.sin(time / 800 + n * 1.9)),
  };
}

/** The sparkles drifting up over the whole scene, slowly shimmering, never flashing. */
export function motes(ctx: Ctx, time: number) {
  for (let n = 0; n < 18; n++) {
    const m = moteAt(n, time);
    const colour = SPARKLE_COLOURS[n % SPARKLE_COLOURS.length] ?? colors.glow;
    sparkle(ctx, m.x, m.y, 0.7 + (n % 3) * 0.3, colour, Math.max(0, m.bright) * 0.8);
  }
}

/** Where spark `k` of `count` is, flung out from `at`, `age` ms after a burst `reach` wide. */
export function sparkOut(at: Point, k: number, count: number, age: number, reach: number): Point {
  const a = (k / count) * Math.PI * 2 + 0.3;
  const out = reach * (1 - Math.pow(1 - Math.min(1, age / 700), 2));
  return { x: at.x + Math.cos(a) * out, y: at.y + Math.sin(a) * out * 0.7 - age / 260 };
}

/** The puff the cart vanishes and reappears in at `middle`, thickest when the cart is smallest. */
export function puff(ctx: Ctx, middle: Point, scale: number, time: number) {
  if (scale >= 1) return;
  const thick = 1 - scale;
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + time / 900;
    const r = 7 + thick * 9;
    disc(
      ctx,
      middle.x + Math.cos(a) * r,
      middle.y - 10 + Math.sin(a) * r * 0.55,
      4 + thick * 3,
      colors.cloud,
      thick * 0.8,
    );
  }
  disc(ctx, middle.x, middle.y - 10, 8 * thick + 2, colors.snowLit, thick * 0.6);
  for (let k = 0; k < 10; k++) {
    const p = sparkOut({ x: middle.x, y: middle.y - 10 }, k, 10, thick * 700, 20);
    sparkle(ctx, p.x, p.y, 1.4, SPARKLE_COLOURS[k % 4] ?? colors.glow, thick);
  }
}

/** A spell's burst at the apple it came from, or a little sparkle where a tap missed, and its words floating up. */
function burst(ctx: Ctx, cast: Cast, time: number) {
  const age = time - cast.at;
  const fade = 1 - age / CAST_LIFE;
  if (fade <= 0) return;
  const count = cast.spell === undefined ? 5 : 12;
  const reach = cast.spell === undefined ? 5 : 14;
  for (let k = 0; k < count; k++) {
    const p = sparkOut(cast, k, count, age, reach);
    sparkle(
      ctx,
      p.x,
      p.y,
      cast.spell === undefined ? 0.9 : 1.6,
      SPARKLE_COLOURS[k % 4] ?? colors.glow,
      fade,
    );
  }
  if (cast.spell === undefined) return;
  // The words rise in a banner over the sky, clear of the cart's sign.
  const y = 10 - age / 700;
  const x = 50;
  ctx.globalAlpha = Math.min(1, fade * 2);
  ctx.fillStyle = colors.night;
  ctx.beginPath();
  ctx.roundRect(x - 24, y - 3.6, 48, 7.2, 3.6);
  ctx.fill();
  ctx.globalAlpha = 1;
  lettering(ctx, cast.spell, x, y, 0.19, canvasFont('body', 'bold'), colors.glow);
}

/** Every spell and sparkle still in the air at `time`. */
export function bursts(ctx: Ctx, casts: readonly Cast[], time: number) {
  for (const cast of casts) burst(ctx, cast, time);
}
