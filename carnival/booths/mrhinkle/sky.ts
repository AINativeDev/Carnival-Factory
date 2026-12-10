/**
 * What is up among the stars: a few extra stars twinkling slowly over the
 * mountains, a light fall of snow, and the presents drifting down under their
 * tiny parachutes.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line, sparkle } from './brushes';
import { giftBox } from './hud';
import type { Present } from './presents';

const { colors } = theme;

/** Where the extra stars sit, in the open sky round the rocket's loop. */
const STARS: readonly (readonly [number, number])[] = [
  [12, 10],
  [27, 18],
  [60, 6],
  [79, 12],
  [90, 24],
  [41, 8],
  [70, 22],
  [6, 30],
];

/** The extra stars, each twinkling slowly in its own rhythm. */
export function stars(ctx: Ctx, time: number) {
  STARS.forEach(([x, y], n) => {
    const twinkle = 0.45 + 0.35 * Math.sin(time / (900 + n * 130) + n * 2);
    sparkle(ctx, x, y, 1.1, colors.glow, twinkle);
  });
}

/** A light snowfall drifting down across the whole square. */
export function snowfall(ctx: Ctx, time: number) {
  for (let k = 0; k < 18; k++) {
    const fall = ((time / (9_000 + (k % 5) * 1_300) + k * 0.137) % 1) * 104 - 2;
    const x = ((k * 37.3) % 100) + Math.sin(time / 1_700 + k) * 1.5;
    blob(ctx, x, fall, 0.4, 0.4, colors.snow, 0.55);
  }
}

/** A present under its parachute, the canopy swaying a little as it drifts, sinking into the snow as `sunk` says. */
export function parachute(ctx: Ctx, present: Present, time: number) {
  const { x, y } = present;
  const fade = 1 - present.sunk;
  const tilt = Math.sin(time / 500 + present.n) * 0.8;
  const canopy = { x: x + tilt, y: y - 6.5 };
  ctx.globalAlpha = fade;
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.ellipse(canopy.x, canopy.y, 4, 2.6, tilt * 0.08, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = present.n % 2 ? colors.mint : colors.berry;
  ctx.beginPath();
  ctx.ellipse(canopy.x, canopy.y, 1.5, 2.6, tilt * 0.08, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const side of [-3.8, 0, 3.8])
    line(ctx, { x: canopy.x + side, y: canopy.y }, { x, y: y - 1.4 }, colors.ink, 0.15, 0.6 * fade);
  giftBox(ctx, x, y, 3, fade);
}
