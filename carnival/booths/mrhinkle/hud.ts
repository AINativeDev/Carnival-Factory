/**
 * The words and small signs on the booth: the "T-minus ten sleeps" board on
 * its post, the board by the pad counting the presents caught this visit, the
 * name plate along the front with what to do next, and the sparkles where a
 * tap lands. The words are the booth's own, drawn with `fillText`.
 */
import { theme, canvasFont, signFont } from '../../../src/northpole/theme';
import { type Ctx, disc, face, lettering, line, panel, pts, sparkle } from './brushes';
import type { Burst } from './game';
import { BURST_FOR } from './game';

const { colors } = theme;

/** A tiny wrapped present, `w` wide, its box's middle at (x, y), with a ribbon and a bow. */
export function giftBox(ctx: Ctx, x: number, y: number, w: number, alpha = 1) {
  const h = w * 0.8;
  face(
    ctx,
    colors.berry,
    pts(x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2),
    alpha,
  );
  face(
    ctx,
    colors.shadow,
    pts(
      x + w * 0.15,
      y - h / 2,
      x + w / 2,
      y - h / 2,
      x + w / 2,
      y + h / 2,
      x + w * 0.15,
      y + h / 2,
    ),
    0.25 * alpha,
  );
  face(
    ctx,
    colors.gold,
    pts(
      x - w * 0.1,
      y - h / 2,
      x + w * 0.1,
      y - h / 2,
      x + w * 0.1,
      y + h / 2,
      x - w * 0.1,
      y + h / 2,
    ),
    alpha,
  );
  disc(ctx, x - w * 0.18, y - h / 2 - w * 0.1, w * 0.16, colors.gold, alpha);
  disc(ctx, x + w * 0.18, y - h / 2 - w * 0.1, w * 0.16, colors.gold, alpha);
}

/** The little board on its post at the back of the pad: "T-minus ten sleeps". */
export function tMinus(ctx: Ctx) {
  line(ctx, { x: 17, y: 60 }, { x: 17, y: 49 }, colors.wood, 0.8);
  panel(ctx, 9.5, 50.5, 15, 5, colors.cocoa, 1);
  panel(ctx, 10, 51, 14, 4, colors.night, 0.9);
  lettering(
    ctx,
    'T-minus ten sleeps',
    { x: 17, y: 53.1 },
    0.14,
    signFont('rounded', 18),
    colors.glow,
    13,
  );
}

/** The board by the pad counting this visit's catches, under a present. */
export function counter(ctx: Ctx, caught: number) {
  line(ctx, { x: 81.5, y: 58.5 }, { x: 81.5, y: 52 }, colors.wood, 0.8);
  panel(ctx, 75, 44.5, 13, 8, colors.cocoa, 1);
  panel(ctx, 75.6, 45.1, 11.8, 6.8, colors.night, 0.9);
  giftBox(ctx, 78.6, 48.6, 3.2);
  lettering(
    ctx,
    String(caught),
    { x: 84.6, y: 48.7 },
    0.2,
    signFont('rounded', 26),
    colors.gold,
    5.5,
  );
}

/** The name plate along the front, and the hint for what to do now. */
export function namePlate(ctx: Ctx, flying: boolean, time: number) {
  panel(ctx, 14, 89.5, 72, 9, colors.night, 0.86);
  lettering(
    ctx,
    'All Things AI Launchpad',
    { x: 50, y: 92.4 },
    0.2,
    signFont('rounded', 22),
    colors.ice,
    68,
  );
  const hint = flying
    ? 'Tap the falling presents to catch them!'
    : 'Tap the rocket to launch it early';
  const breathe = 0.75 + 0.25 * Math.sin(time / 600);
  ctx.globalAlpha = breathe;
  lettering(ctx, hint, { x: 50, y: 96 }, 0.17, canvasFont('body'), colors.snow, 66);
  ctx.globalAlpha = 1;
}

/** The sparkles where taps landed: gold stars round a catch, a soft puff of snow for a miss. */
export function bursts(ctx: Ctx, taps: readonly Burst[], time: number) {
  for (const tap of taps) {
    const u = (time - tap.at) / BURST_FOR;
    if (u < 0 || u > 1) continue;
    const fade = 1 - u;
    for (let k = 0; k < (tap.caught ? 6 : 4); k++) {
      const a = (k / (tap.caught ? 6 : 4)) * Math.PI * 2 + tap.at;
      const out = 1.5 + u * (tap.caught ? 7 : 4);
      const x = tap.x + Math.cos(a) * out;
      const y = tap.y + Math.sin(a) * out;
      if (tap.caught) sparkle(ctx, x, y, 1.4, colors.gold, fade);
      else disc(ctx, x, y, 0.8, colors.snow, 0.7 * fade);
    }
    if (tap.caught)
      lettering(
        ctx,
        '+1',
        { x: tap.x, y: tap.y - 4 - u * 4 },
        0.18,
        signFont('rounded', 20),
        colors.gold,
        8,
      );
  }
}
