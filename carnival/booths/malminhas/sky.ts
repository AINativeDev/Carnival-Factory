/**
 * What moves in the air over the North Pole: the northern lights rippling
 * slowly across the dusk sky, and snow drifting down over the whole scene.
 * Both move from `time` alone, slow enough never to flash.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The aurora's curtains: how high each hangs, its colour and how fast it ripples. */
const CURTAINS = [
  { y: 12, colour: colors.aurora, speed: 2_600, drop: 13 },
  { y: 19, colour: colors.mint, speed: 3_400, drop: 10 },
  { y: 9, colour: colors.violet, speed: 4_200, drop: 8 },
];

/** The northern lights: soft curtains of light that ripple and sway across the sky. */
export function aurora(ctx: CanvasRenderingContext2D, time: number) {
  CURTAINS.forEach(({ y, colour, speed, drop }, n) => {
    ctx.fillStyle = colour;
    for (let x = 0; x < 100; x += 1.5) {
      const wave = Math.sin(x / 13 + time / speed + n * 2.1) * 3.5 + Math.sin(x / 5 + n) * 0.8;
      const sway = 0.5 + 0.5 * Math.sin(x / 9 - time / (speed * 1.3) + n);
      const top = y + wave;
      ctx.globalAlpha = 0.05 + 0.11 * sway;
      ctx.fillRect(x, top, 1.6, drop * (0.6 + 0.4 * sway));
      ctx.globalAlpha = 0.04 + 0.06 * sway;
      ctx.fillRect(x, top - 2, 1.6, 2);
    }
  });
  ctx.globalAlpha = 1;
}

/** How many flakes fall at once. */
export const FLAKES = 26;

/** Where snowflake `n` is at `time`, in 0 to 100 units: falling slowly, swaying as it goes. */
export function flakeAt(n: number, time: number): { x: number; y: number; r: number } {
  const fall = 7_000 + (n % 4) * 1_800;
  const through = (time / fall + n * 0.383) % 1;
  return {
    x: (n * 37.7 + Math.sin(time / 1_900 + n) * 3 + 100) % 100,
    y: through * 104 - 2,
    r: 0.35 + (n % 3) * 0.18,
  };
}

/** Snow drifting down over everything. */
export function snowfall(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.85;
  for (let n = 0; n < FLAKES; n++) {
    const { x, y, r } = flakeAt(n, time);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
