/**
 * The audience: three rows of elves in velvet seats, seen from behind, lit by
 * the screen. They sway when the sound is just right and clap when it stays
 * that way, cover their ears when it's too loud and lean in when it's too
 * quiet, turn their heads towards the pointer, and leave their seats one by
 * one as their patience runs out.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, scatter } from './brushes';
import type { Feeling } from './game';

const { colors } = theme;

/** What the audience is going through this frame. */
export interface Crowd {
  feeling: Feeling;
  /** Clapping, once the sound has stayed just right a while. */
  clapping: boolean;
  /** From 1 down to 0: each elf leaves its seat below its own limit. */
  patience: number;
  /** Where the pointer is across the drawing, from 0 to 100, for the heads to turn to. */
  lookAt: number | undefined;
}

/** The rows from the back to the front: how far down, how many seats and how big. */
const ROWS = [
  { y: 77, seats: 8, scale: 0.75 },
  { y: 88, seats: 7, scale: 0.9 },
  { y: 100, seats: 5, scale: 1.15 },
] as const;

const HATS = [colors.pine, colors.berry, colors.mint, colors.violet, colors.gold] as const;

/** Whether elf `n` is still in its seat at `patience`: the least patient leave first. */
export function stillSeated(n: number, patience: number): boolean {
  return patience > scatter(n + 7) * 0.6;
}

/** One elf from behind at (x, y), the top of its seat, `s` times its size. */
function elf(ctx: Ctx, x: number, y: number, s: number, n: number, crowd: Crowd, time: number) {
  const phase = scatter(n) * 6;
  const { feeling } = crowd;
  const sway = feeling === 'right' ? Math.sin(time / 700 + phase) * 0.7 : 0;
  const shake = feeling === 'loud' ? Math.sin(time / 120 + phase) * 0.35 : 0;
  const rise = feeling === 'quiet' ? -1.4 : 0;
  const turn =
    crowd.lookAt === undefined ? 0 : Math.max(-1, Math.min(1, (crowd.lookAt - x) / 30)) * 0.9;
  const hx = x + (sway + shake + turn * 0.6) * s;
  const hy = y - 4.2 * s + rise * s + Math.sin(time / 1_600 + phase) * 0.2;
  // Shoulders and the back of the head.
  ctx.fillStyle = colors.shadow;
  blob(ctx, x, y - 1 * s, 3.4 * s, 1.8 * s);
  ctx.fillStyle = colors.cocoa;
  blob(ctx, hx, hy, 2.3 * s, 2.5 * s);
  // Pointed ears, lit from the screen.
  ctx.fillStyle = colors.gingerbread;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + side * 1.9 * s, hy - 0.2 * s);
    ctx.lineTo(hx + side * 3.4 * s, hy - 1.6 * s);
    ctx.lineTo(hx + side * 2 * s, hy + 0.9 * s);
    ctx.fill();
  }
  // A pointed hat, its tip leaning towards the pointer, with a pom-pom.
  const tipX = hx + turn * 2.2 * s + sway * 0.6 * s;
  const tipY = hy - 6.2 * s;
  ctx.fillStyle = HATS[n % HATS.length] ?? colors.pine;
  ctx.beginPath();
  ctx.moveTo(hx - 2.4 * s, hy - 0.8 * s);
  ctx.quadraticCurveTo(hx, hy - 4 * s, tipX, tipY);
  ctx.lineTo(hx + 2.4 * s, hy - 0.8 * s);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(hx - 2.5 * s, hy - 1.4 * s, 5 * s, 1 * s);
  blob(ctx, tipX, tipY, 0.8 * s);
  // The screen's light along the top of the hat.
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 0.35;
  blob(ctx, hx - 0.4 * s, hy - 2.2 * s, 1.2 * s, 0.4 * s);
  ctx.globalAlpha = 1;
  hands(ctx, hx, hy, s, phase, crowd, time);
}

/** The hands: on the ears when it's too loud, clapping overhead when it's just right. */
function hands(
  ctx: Ctx,
  hx: number,
  hy: number,
  s: number,
  phase: number,
  crowd: Crowd,
  time: number,
) {
  ctx.fillStyle = colors.cream;
  if (crowd.feeling === 'loud') {
    blob(ctx, hx - 2.9 * s, hy + 0.2 * s, 1.2 * s);
    blob(ctx, hx + 2.9 * s, hy + 0.2 * s, 1.2 * s);
  } else if (crowd.feeling === 'quiet') {
    // One hand cupped behind an ear, straining to hear.
    blob(ctx, hx + (phase > 3 ? 1 : -1) * 3.3 * s, hy - 0.6 * s, 1.1 * s, 1.4 * s);
  } else if (crowd.clapping) {
    const gap = (0.4 + Math.abs(Math.sin(time / 160 + phase)) * 1.1) * s;
    const up = hy - 3.8 * s;
    blob(ctx, hx - gap, up, 1.1 * s);
    blob(ctx, hx + gap, up, 1.1 * s);
  }
}

/** An empty velvet seat back, where an elf sat or never came. */
function seat(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.roundRect(x - 3.4 * s, y - 3 * s, 6.8 * s, 9 * s, [1.8 * s, 1.8 * s, 0, 0]);
  ctx.fill();
  // Its shaded right side, and the gold seat number plate on its back.
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(x + 1.8 * s, y - 2.6 * s, 1.6 * s, 8.6 * s);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.gold;
  ctx.fillRect(x - 0.8 * s, y - 1.6 * s, 1.6 * s, 0.8 * s);
}

/** Every row, back to front, so the nearer rows stand in front of the further ones. */
export function audience(ctx: Ctx, crowd: Crowd, time: number): void {
  let n = 0;
  for (const row of ROWS) {
    const span = 84;
    for (let i = 0; i < row.seats; i++) {
      const x = 50 - span / 2 + (span * (i + 0.5)) / row.seats;
      if (stillSeated(n, crowd.patience))
        elf(ctx, x, row.y - 3 * row.scale, row.scale, n, crowd, time);
      seat(ctx, x, row.y, row.scale);
      n++;
    }
  }
}
