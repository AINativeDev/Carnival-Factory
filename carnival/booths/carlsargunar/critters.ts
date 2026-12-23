/**
 * The bugs as they look: little red beetles scuttling over the screen, the
 * desk and the snow, legs going, and what a tap leaves behind, a green tick
 * with a ring of sparkles where a bug was fixed, or a puff of curly brackets
 * where it missed.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, lettering, sparkle } from './brushes';
import type { Crawler } from './bugs';
import { SQUASH_LIFE, type Squash } from './game';

const { colors } = theme;

/** One bug, drawn facing the way it crawls, its six legs scuttling. */
export function bug(ctx: Ctx, crawler: Crawler, alpha = 1) {
  const { at, age, heading } = crawler;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading);
  // Drawn larger than life, so a bug reads at a glance and a finger can find it.
  ctx.scale(1.4, 1.4);
  ctx.globalAlpha = alpha * 0.3;
  ctx.fillStyle = colors.shadow;
  ctx.beginPath();
  ctx.ellipse(0.4, 0.9, 2.2, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.3;
  for (let leg = 0; leg < 3; leg++) {
    const step = 0.5 * Math.sin(age / 60 + leg * 2);
    const x = -0.9 + leg * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + step, -1.9);
    ctx.moveTo(x, 0);
    ctx.lineTo(x - step, 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.ellipse(-0.2, 0, 1.6, 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.fillRect(-1.7, -0.08, 3, 0.16);
  disc(ctx, 1.5, 0, 0.7, colors.ink, alpha);
  disc(ctx, -0.7, -0.5, 0.25, colors.ink, alpha);
  disc(ctx, 0.2, 0.55, 0.25, colors.ink, alpha);
  disc(ctx, -0.6, -0.45, 0.35, colors.glow, alpha * 0.5);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** A green tick, drawn by `progress` from 0 to 1. */
function tick(ctx: Ctx, x: number, y: number, progress: number) {
  ctx.strokeStyle = colors.mint;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 2, y);
  ctx.lineTo(x - 0.6, y + 1.5);
  ctx.lineTo(x + 2.2, y - 2 * Math.min(1, progress * 2));
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** What each tap left at `time`: a tick and sparkles for a fixed bug, a puff of brackets for a miss. */
export function squashes(ctx: Ctx, all: readonly Squash[], time: number) {
  for (const squash of all) {
    const t = (time - squash.at) / SQUASH_LIFE;
    if (t < 0 || t >= 1) continue;
    const fade = 1 - t;
    ctx.globalAlpha = fade;
    if (squash.hit) {
      tick(ctx, squash.x, squash.y - t * 3, t);
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * Math.PI * 2;
        const r = 2 + t * 5;
        sparkle(
          ctx,
          squash.x + Math.cos(a) * r,
          squash.y + Math.sin(a) * r * 0.7,
          0.9,
          colors.glow,
          fade,
        );
      }
      ctx.globalAlpha = fade;
      lettering(
        ctx,
        'fixed!',
        squash.x,
        squash.y - 4 - t * 3,
        0.14,
        canvasFont('body', 'bold'),
        colors.mint,
      );
    } else {
      lettering(
        ctx,
        '{ }',
        squash.x,
        squash.y - t * 3,
        0.12 + t * 0.06,
        canvasFont('body', 'bold'),
        colors.violet,
      );
    }
    ctx.globalAlpha = 1;
  }
}
