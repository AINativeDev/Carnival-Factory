/**
 * The magic of a summoning: sparkles bursting where a tap landed and motes
 * streaming from there into the crystal, then the artifact itself rising out
 * of the crystal's light, growing from a speck into a floating treasure.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { ARTIFACTS } from './artifacts';
import { type Ctx, disc, halo, sparkle } from './brushes';
import { BURST_FOR, materialized, type Showing, type Tap } from './game';
import { artifact } from './icons';

const { colors } = theme;

/** How far an artifact has risen and grown, eased so it slows as it arrives, from 0 to 1. */
export function risen(at: number, time: number): number {
  const m = materialized(at, time);
  return 1 - (1 - m) ** 3;
}

/** The artifact being shown, rising out of the crystal at `centre` and then bobbing gently over it. */
export function reveal(ctx: Ctx, shown: Showing, centre: Point, time: number) {
  const one = ARTIFACTS.at(shown.index);
  if (!one) return;
  const m = materialized(shown.at, time);
  const ease = risen(shown.at, time);
  const bob = Math.sin(time / 1_000) * 0.8 * ease;
  const at = { x: centre.x, y: centre.y - 6 - 15 * ease + bob };
  const r = 1 + 5 * ease;
  disc(ctx, at.x, at.y, r * 1.6, colors.night, 0.35 * ease);
  halo(ctx, at.x, at.y, r * 2.5, colors.mint, ease);
  halo(ctx, at.x, at.y, r * 1.5, colors.glow, 0.5 * ease);
  // Motes gathering into the artifact as it forms.
  for (let k = 0; k < 8 && m < 1; k++) {
    const a = (k * Math.PI) / 4 + time / 700;
    const far = (1 - m) * 14;
    sparkle(
      ctx,
      at.x + Math.cos(a) * far,
      at.y + Math.sin(a) * far * 0.6,
      1.1,
      k % 2 ? colors.gold : colors.mint,
      1 - m,
    );
  }
  artifact(ctx, one.shape, at.x, at.y, r, time);
}

/** The sparkles where each recent tap landed, and the motes streaming from it into the crystal. */
export function tapBursts(ctx: Ctx, taps: readonly Tap[], centre: Point, time: number) {
  for (const tap of taps) {
    const age = Math.min(1, Math.max(0, (time - tap.at) / BURST_FOR));
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + age;
      const far = 2 + 9 * age;
      sparkle(
        ctx,
        tap.x + Math.cos(a) * far,
        tap.y + Math.sin(a) * far,
        1.6 * (1 - age) + 0.2,
        k % 2 ? colors.gold : colors.violet,
        1 - age,
      );
    }
    for (let k = 0; k < 3; k++) {
      const p = Math.min(1, age * 2 + k * 0.12);
      if (p >= 1) continue;
      const lift = Math.sin(p * Math.PI) * 8;
      const x = tap.x + (centre.x - tap.x) * p;
      const y = tap.y + (centre.y - tap.y) * p - lift;
      disc(ctx, x, y, 1.6, colors.mint, 0.3 * (1 - p));
      disc(ctx, x, y, 0.6, colors.snow, 1 - p);
    }
  }
}
