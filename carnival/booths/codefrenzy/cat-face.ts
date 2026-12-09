/**
 * A cat's head, drawn cute and anime-style: big glossy eyes that follow the
 * pointer and close in a happy smile, pink ears and blush, a tiny nose and an
 * "ω" mouth, whiskers, and each cat's own markings.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, line, oval } from './brushes';
import type { Spot } from './stand';

const { colors } = theme;

/** How one cat looks: its fur, a second colour for its markings, its eyes and which markings it has. */
export interface CatLook {
  fur: string;
  patch: string;
  eyes: string;
  marks: 'tabby' | 'patch' | 'muzzle';
}

/** One big anime eye at (x, y), its iris turned towards `look`, each part from -1 to 1. */
function eye(ctx: Ctx, x: number, y: number, look: Spot, iris: string) {
  oval(ctx, x, y, 1.9, 2.4, colors.ink);
  oval(ctx, x + look.x * 0.35, y + 0.5 + look.y * 0.3, 1.45, 1.7, iris);
  oval(ctx, x + look.x * 0.4, y + 0.6 + look.y * 0.3, 0.75, 1, colors.ink);
  disc(ctx, x - 0.6 + look.x * 0.3, y - 0.9, 0.75, colors.snow);
  disc(ctx, x + 0.7, y + 1.1, 0.35, colors.snow, 0.9);
}

/** A closed, smiling eye: a little upturned arc, for a cat that's pleased. */
function happyEye(ctx: Ctx, x: number, y: number) {
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.55;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + 1, 1.5, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
}

/** One ear at `side` (-1 left, 1 right) of a head at (x, y), twitching by `twitch`. */
function ear(ctx: Ctx, x: number, y: number, side: number, look: CatLook, twitch: number) {
  const tip = { x: x + side * (5.6 + twitch), y: y - 10 + Math.abs(twitch) };
  face(ctx, look.marks === 'patch' && side > 0 ? look.patch : look.fur, [
    { x: x + side * 7.6, y: y - 2 },
    tip,
    { x: x + side * 1.2, y: y - 6 },
  ]);
  face(ctx, colors.horizon, [
    { x: x + side * 6.4, y: y - 3.2 },
    { x: tip.x - side * 0.4, y: tip.y + 1.8 },
    { x: x + side * 2.6, y: y - 5.8 },
  ]);
}

/** The markings that tell the cats apart: tabby stripes, a patch over one eye or a pale muzzle. */
function markings(ctx: Ctx, x: number, y: number, look: CatLook) {
  if (look.marks === 'tabby')
    for (const dx of [-1.6, 0, 1.6])
      face(ctx, look.patch, [
        { x: x + dx - 0.5, y: y - 6.6 },
        { x: x + dx + 0.5, y: y - 6.6 },
        { x: x + dx * 0.8, y: y - 3.8 },
      ]);
  else if (look.marks === 'patch') oval(ctx, x + 3.6, y - 2.8, 3.4, 3, look.patch);
  else oval(ctx, x, y + 3.2, 3.6, 2.4, colors.cream);
}

/**
 * A cat's head centred on `at`: its eyes on `look` (each part -1 to 1) or
 * shut in a smile when `happy`, blinking now and then from `time`.
 */
export function catHead(
  ctx: Ctx,
  at: Spot,
  cat: CatLook,
  look: Spot,
  happy: boolean,
  time: number,
  n: number,
) {
  const { x, y } = at;
  const twitch = Math.max(0, Math.sin(time / 520 + n * 3)) ** 8 * 1.2;
  ear(ctx, x, y, -1, cat, 0);
  ear(ctx, x, y, 1, cat, twitch);
  oval(ctx, x, y, 8.2, 7.1, cat.fur);
  // Cheek fluff, wider than the head, the way anime cats are drawn.
  face(ctx, cat.fur, [
    { x: x - 7.6, y: y + 1 },
    { x: x - 9.2, y: y + 3.4 },
    { x: x - 6, y: y + 4.4 },
  ]);
  face(ctx, cat.fur, [
    { x: x + 7.6, y: y + 1 },
    { x: x + 9.2, y: y + 3.4 },
    { x: x + 6, y: y + 4.4 },
  ]);
  oval(ctx, x - 2.6, y - 3.4, 3.4, 2.2, colors.snowLit, 0.18);
  markings(ctx, x, y, cat);
  const blinking = (time + n * 1_700) % 4_600 < 130;
  for (const side of [-1, 1]) {
    const ex = x + side * 3.3;
    if (happy || blinking) happyEye(ctx, ex, y + 0.6);
    else eye(ctx, ex, y + 0.6, look, cat.eyes);
    oval(ctx, x + side * 5.4, y + 3.4, 1.6, 0.85, colors.horizon, 0.7);
    line(
      ctx,
      { x: x + side * 6.4, y: y + 2.4 },
      { x: x + side * 10, y: y + 1.6 },
      0.22,
      colors.ink,
      0.5,
    );
    line(
      ctx,
      { x: x + side * 6.4, y: y + 3.2 },
      { x: x + side * 10, y: y + 3.6 },
      0.22,
      colors.ink,
      0.5,
    );
  }
  face(ctx, colors.horizon, [
    { x: x - 0.7, y: y + 2.4 },
    { x: x + 0.7, y: y + 2.4 },
    { x, y: y + 3.2 },
  ]);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.arc(x - 0.6, y + 3.3, 0.6, 0, Math.PI);
  ctx.moveTo(x + 1.2, y + 3.3);
  ctx.arc(x + 0.6, y + 3.3, 0.6, 0, Math.PI);
  ctx.stroke();
}
