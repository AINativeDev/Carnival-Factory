/**
 * The second six artifacts' drawings, each round its middle in a box two units
 * across like the first six in `icons.ts`: an aurora orb, a golden key, an
 * atlas, a compass, a quill and an hourglass.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, disc, face, line, pts, sparkle } from './brushes';

const { colors } = theme;

/** A glass orb holding a borrowed aurora, on a little stand. */
export function orb(ctx: Ctx, time: number) {
  face(ctx, colors.wood, pts(-0.45, 0.95, 0.45, 0.95, 0.3, 0.65, -0.3, 0.65));
  disc(ctx, 0, -0.1, 0.8, colors.night);
  const wave = Math.sin(time / 900) * 0.15;
  ctx.strokeStyle = colors.aurora;
  ctx.lineWidth = 0.18;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-0.65, 0);
  ctx.bezierCurveTo(-0.3, -0.5 + wave, 0.2, 0.3 - wave, 0.65, -0.25);
  ctx.stroke();
  ctx.strokeStyle = colors.violet;
  ctx.beginPath();
  ctx.moveTo(-0.6, 0.25);
  ctx.bezierCurveTo(-0.2, -0.1 - wave, 0.2, 0.5 + wave, 0.6, 0.1);
  ctx.stroke();
  ctx.globalAlpha = 1;
  disc(ctx, -0.3, -0.45, 0.16, colors.snow, 0.6);
}

/** An ornate golden key with a round bow and two teeth. */
export function key(ctx: Ctx) {
  disc(ctx, -0.5, -0.5, 0.42, colors.gold);
  disc(ctx, -0.5, -0.5, 0.2, colors.night);
  line(ctx, { x: -0.25, y: -0.25 }, { x: 0.7, y: 0.7 }, colors.gold, 0.2);
  line(ctx, { x: 0.45, y: 0.45 }, { x: 0.25, y: 0.65 }, colors.gold, 0.16);
  line(ctx, { x: 0.65, y: 0.65 }, { x: 0.45, y: 0.85 }, colors.gold, 0.16);
  disc(ctx, -0.62, -0.62, 0.08, colors.cream, 0.8);
}

/** The atlas of possible worlds: a violet book with a golden star on its cover. */
export function book(ctx: Ctx) {
  face(ctx, colors.cream, pts(-0.7, -0.75, 0.8, -0.85, 0.8, 0.85, -0.7, 0.9));
  face(ctx, colors.violet, pts(-0.8, -0.8, 0.7, -0.9, 0.7, 0.8, -0.8, 0.85));
  face(ctx, colors.dusk, pts(-0.8, -0.8, -0.55, -0.82, -0.55, 0.84, -0.8, 0.85));
  sparkle(ctx, 0.1, -0.05, 0.42, colors.gold);
}

/** A compass whose needle swings slowly, looking for the next question. */
export function compass(ctx: Ctx, time: number) {
  disc(ctx, 0, 0, 0.9, colors.gold);
  disc(ctx, 0, 0, 0.72, colors.cream);
  const a = Math.sin(time / 1_100) * 0.9;
  const tip = { x: Math.sin(a) * 0.6, y: -Math.cos(a) * 0.6 };
  face(
    ctx,
    colors.berry,
    pts(
      tip.x,
      tip.y,
      Math.cos(a) * 0.12,
      Math.sin(a) * 0.12,
      -Math.cos(a) * 0.12,
      -Math.sin(a) * 0.12,
    ),
  );
  face(
    ctx,
    colors.ink,
    pts(
      -tip.x,
      -tip.y,
      Math.cos(a) * 0.12,
      Math.sin(a) * 0.12,
      -Math.cos(a) * 0.12,
      -Math.sin(a) * 0.12,
    ),
  );
  disc(ctx, 0, 0, 0.1, colors.gold);
}

/** A quill from a bird made of ideas, mint fading to snow. */
export function feather(ctx: Ctx, time: number) {
  const sway = Math.sin(time / 1_000) * 0.1;
  ctx.fillStyle = colors.mint;
  ctx.beginPath();
  ctx.moveTo(-0.6, 0.9);
  ctx.quadraticCurveTo(-0.6 + sway, -0.3, 0.6, -0.95);
  ctx.quadraticCurveTo(0.3, 0.2, -0.6, 0.9);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(-0.6, 0.9);
  ctx.quadraticCurveTo(-0.2 + sway, -0.4, 0.6, -0.95);
  ctx.quadraticCurveTo(-0.5 + sway, -0.1, -0.6, 0.9);
  ctx.fill();
  ctx.globalAlpha = 1;
  line(ctx, { x: -0.75, y: 1 }, { x: 0.5, y: -0.8 }, colors.cream, 0.06);
}

/** An hourglass whose sand drifts gently upwards. */
export function hourglass(ctx: Ctx, time: number) {
  const fill = (time / 4_000) % 1;
  blob(ctx, 0, -0.85, 0.7, 0.14, colors.wood);
  blob(ctx, 0, 0.85, 0.7, 0.14, colors.wood);
  face(
    ctx,
    colors.ice,
    pts(-0.5, -0.75, 0.5, -0.75, 0.08, 0, 0.5, 0.75, -0.5, 0.75, -0.08, 0),
    0.45,
  );
  const top = 0.1 + 0.55 * fill;
  face(ctx, colors.gold, pts(-0.08 - top * 0.6, -top, 0.08 + top * 0.6, -top, 0, -0.05));
  const low = 0.65 * (1 - fill);
  face(
    ctx,
    colors.gold,
    pts(-0.5 * (low / 0.75), 0.75 - low, 0.5 * (low / 0.75), 0.75 - low, 0.5, 0.75, -0.5, 0.75),
  );
  disc(ctx, 0, -0.1 - fill * 0.4, 0.05, colors.glow);
}
