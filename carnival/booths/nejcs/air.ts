/**
 * What's in the air over the stand: snow drifting down at dusk, steam curling
 * off the glaze pot, and a puff of cinnamon sugar wherever a tap lands.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, sparkle } from './brushes';
import { POT } from './flight';
import { type Tap, TAP_LIFE } from './game';

const { colors } = theme;

/** Snowflakes falling slowly, each on its own drift, all from `time`. */
export function snow(ctx: Ctx, time: number) {
  for (let n = 0; n < 26; n++) {
    const speed = 0.004 + (n % 5) * 0.0012;
    const y = ((n * 37 + time * speed) % 110) - 5;
    const x = ((n * 53) % 100) + 2.5 * Math.sin(time / 1500 + n);
    disc(ctx, x, y, 0.35 + (n % 3) * 0.15, colors.snow, 0.75);
  }
}

/** Steam rising off the pot in soft curls. */
export function steam(ctx: Ctx, time: number) {
  for (let n = 0; n < 4; n++) {
    const t = (time / 2200 + n / 4) % 1;
    const x = POT.x - 1 + n * 0.7 + 2 * Math.sin(t * 5 + n);
    disc(ctx, x, POT.y - 2 - t * 13, 1 + t * 2, colors.cloud, 0.35 * (1 - t));
  }
}

/** A puff at every recent tap: a ring of cinnamon sugar on an apple, a little snow anywhere else. */
export function puffs(ctx: Ctx, taps: readonly Tap[], time: number) {
  for (const tap of taps) {
    const t = (time - tap.at) / TAP_LIFE;
    if (t < 0 || t >= 1) continue;
    const spread = 2 + t * 6;
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2;
      const x = tap.x + Math.cos(a) * spread;
      const y = tap.y + Math.sin(a) * spread * 0.8;
      if (tap.hit) sparkle(ctx, x, y, 1.3 * (1 - t), n % 2 ? colors.glow : colors.gingerbread);
      else disc(ctx, x, y, 0.6 * (1 - t), colors.snow, 0.8 * (1 - t));
    }
  }
}
