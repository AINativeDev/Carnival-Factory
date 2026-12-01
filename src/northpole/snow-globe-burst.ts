/**
 * What playing with The Factory's snow globe adds to its drawing (issue
 * #337): a green glow inside the glass that grows with each click, and the
 * burst's white flash, its ring of sparkles as the mark's pieces lock back
 * together, and the puff of snow out of the top that falls over the roof.
 * Each moves from how long the burst has been going, nothing stored.
 */
import { PLAY } from './globe-play';
import { seeded } from './snow-globe-shake';
import { theme } from './theme';
import type { Tile } from './world';

const { colors } = theme;

/** How long the flash lasts, and how many flakes the puff throws out, in milliseconds and flakes. */
export const BURST = { flash: 300, puff: 44, sparkles: 12 };

/** How strong the green glow inside the glass is: more with each click, and at its brightest mid-burst. */
export const windGlow = (wound: number, apart: number) => Math.min(0.4, 0.08 * wound + apart * 0.3);

/** Fills the glass, `radius` round (0, `middle`), with the green glow of a wound-up globe. */
export function drawWindGlow(
  ctx: CanvasRenderingContext2D,
  middle: number,
  radius: number,
  glow: number,
) {
  if (glow <= 0) return;
  ctx.globalAlpha = glow;
  ctx.fillStyle = colors.aurora;
  ctx.fillRect(-radius, middle - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

/** The glass flashes white as it bursts, fading over its first moments. */
export function drawFlash(
  ctx: CanvasRenderingContext2D,
  middle: number,
  radius: number,
  age: number,
) {
  if (age >= BURST.flash) return;
  ctx.globalAlpha = 0.6 * (1 - age / BURST.flash);
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.arc(0, middle, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * A ring of green sparkles round the mark's middle, `at`, spreading as the
 * pieces lock back into the logo over the burst's last fifth; `scale` is the
 * mark's, so the ring fits it.
 */
export function drawSparkles(ctx: CanvasRenderingContext2D, at: Tile, scale: number, age: number) {
  const lock = (age - PLAY.burst * 0.8) / (PLAY.burst * 0.2);
  if (lock <= 0) return;
  ctx.fillStyle = colors.aurora;
  ctx.globalAlpha = 1 - lock;
  for (let n = 0; n < BURST.sparkles; n++) {
    const angle = (n / BURST.sparkles) * Math.PI * 2;
    const reach = (10 + lock * 10) * scale;
    ctx.beginPath();
    ctx.arc(
      at.x + Math.cos(angle) * reach,
      at.y + Math.sin(angle) * reach,
      0.9 * scale,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Where puff flake `n` is at `age`: thrown up and out of the globe's top, `top`, then falling over the roof. */
export function puffFlake(n: number, age: number, top: number): Tile {
  return {
    x: (seeded(n, 11) * 2 - 1) * 0.08 * age,
    y: top - (0.12 + seeded(n, 12) * 0.08) * age + 0.00007 * age * age,
  };
}

/** The puff of snow the burst throws out of the top of the globe, fading as it falls. */
export function drawPuff(ctx: CanvasRenderingContext2D, top: number, age: number) {
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 1 - age / PLAY.burst;
  for (let n = 0; n < BURST.puff; n++) {
    const flake = puffFlake(n, age, top);
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, 1.2 + seeded(n, 13), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
