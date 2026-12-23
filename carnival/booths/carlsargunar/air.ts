/**
 * What drifts through the air over the desk: the steam curling up from the
 * coffee and the snow falling slowly over the whole scene, each on its own
 * gentle loop from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc } from './brushes';

const { colors } = theme;

/** How long one wisp of steam takes to rise and fade, in ms. */
const WISP_LIFE = 2_400;

/** Three wisps of steam rising from the coffee at `from`, each curling as it goes. */
export function steam(ctx: Ctx, from: Point, time: number) {
  for (let n = 0; n < 3; n++) {
    const t = ((time + n * (WISP_LIFE / 3)) % WISP_LIFE) / WISP_LIFE;
    const x = from.x + Math.sin(t * 5 + n * 2) * 1.2;
    const y = from.y - 1 - t * 9;
    disc(ctx, x, y, 0.7 + t * 1.3, colors.snow, 0.45 * (1 - t));
  }
}

/** Snowflakes falling slowly over the scene, each drifting on its own path. */
export function snow(ctx: Ctx, time: number) {
  for (let n = 0; n < 26; n++) {
    const fall = (time / (9_000 + (n % 5) * 1_300) + n * 0.137) % 1;
    const x = ((n * 37.3) % 100) + 2 * Math.sin(time / 1_400 + n);
    disc(ctx, x, fall * 100, 0.35 + (n % 3) * 0.15, colors.snow, 0.7);
  }
}
