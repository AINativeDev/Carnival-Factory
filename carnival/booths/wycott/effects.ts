/**
 * What drifts through the scene: steam off the milk, notes of the children's
 * silent carol rising and floating away, the snow, and the little bursts a
 * tap leaves behind: hearts for a served order, a splash of milk for a spilt
 * one, and notes where a tap lands on nothing.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { BURST_MS, type Burst } from './game';
import { heart } from './counter';

const { colors } = theme;

/** Soft wisps of steam rising from (x, y), `strength` from 0 to 1. */
export function drawSteam(ctx: CanvasRenderingContext2D, from: Point, time: number, strength = 1) {
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 4; n++) {
    const t = (time / 1800 + n / 4) % 1;
    ctx.globalAlpha = 0.45 * strength * Math.sin(t * Math.PI);
    ctx.beginPath();
    ctx.arc(from.x + Math.sin(t * 5 + n) * 1.4, from.y - t * 9, 0.8 + t * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A quaver at (x, y), `s` tall: its head, stem and flag. */
function note(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.32, s * 0.24, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + s * 0.22, y - s, s * 0.1, s);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.32, y - s);
  ctx.quadraticCurveTo(x + s * 0.8, y - s * 0.7, x + s * 0.55, y - s * 0.35);
  ctx.lineTo(x + s * 0.32, y - s * 0.75);
  ctx.fill();
}

const NOTE_COLOURS = [colors.gold, colors.snow, colors.mint] as const;

/** The children's carol: notes rising from each singer, `joy` making more of them. */
export function drawCarol(
  ctx: CanvasRenderingContext2D,
  singers: readonly Point[],
  time: number,
  joy: number,
) {
  const count = 3 + Math.round(joy * 3);
  singers.forEach((singer, s) => {
    for (let n = 0; n < count; n++) {
      const t = (time / 3200 + n / count + s * 0.37) % 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
      ctx.fillStyle = NOTE_COLOURS[(n + s) % NOTE_COLOURS.length] ?? colors.gold;
      note(ctx, singer.x + Math.sin(t * 6 + n) * 3 + (s ? 3 : -3) * t, singer.y - 22 - t * 16, 2.4);
    }
  });
  ctx.globalAlpha = 1;
}

/** Snow falling softly over everything, each flake at its own pace. */
export function drawSnow(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 36; n++) {
    const speed = 50 + (n % 5) * 9;
    const y = ((n * 23.3 + time / speed) % 110) - 5;
    const x = ((n * 37.7) % 100) + Math.sin(time / 1500 + n) * 2;
    ctx.globalAlpha = 0.5 + (n % 3) * 0.2;
    ctx.beginPath();
    ctx.arc(x, y, 0.35 + (n % 3) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** One burst, `t` from 0 to 1 through its life: hearts rising, milk splashing or notes spreading. */
function burst(ctx: CanvasRenderingContext2D, b: Burst, t: number) {
  ctx.globalAlpha = 1 - t;
  for (let n = 0; n < 6; n++) {
    const a = (n / 6) * Math.PI * 2 + 0.3;
    if (b.kind === 'yay') {
      const x = b.x + Math.cos(a) * 9 * t;
      const y = b.y - 10 * t + Math.sin(a) * 4 * t;
      heart(ctx, x, y, 3, n % 2 ? colors.berry : colors.gold);
    } else if (b.kind === 'oops') {
      ctx.fillStyle = colors.cream;
      ctx.beginPath();
      ctx.arc(
        b.x + Math.cos(a) * 6 * t,
        b.y + Math.sin(a) * 3 * t + 8 * t * t,
        0.9,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else {
      ctx.fillStyle = NOTE_COLOURS[n % NOTE_COLOURS.length] ?? colors.gold;
      note(ctx, b.x + Math.cos(a) * 7 * t, b.y + Math.sin(a) * 7 * t - 4 * t, 2.2);
    }
  }
  ctx.globalAlpha = 1;
}

/** Every burst still fading at `time`. */
export function drawBursts(ctx: CanvasRenderingContext2D, bursts: readonly Burst[], time: number) {
  for (const b of bursts) burst(ctx, b, Math.min(1, Math.max(0, (time - b.at) / BURST_MS)));
}
