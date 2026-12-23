/**
 * What surrounds the wagon: snowy pines at the slab's corners, a stack of
 * travel crates by its end, the string lights along its eave and soft snow
 * falling slowly over everything.
 */
import { box, iso, pine, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc } from './brushes';
import { lantern } from './wagon-parts';

const { colors } = theme;

/** The pines behind and beside the wagon, drawn before it. */
export function pines(ctx: Ctx) {
  pine(ctx, 13, 60, 20);
  pine(ctx, 21, 54, 15);
  pine(ctx, 88, 66, 17);
}

/** Travel crates stacked on the snow beyond the wagon's end, one wrapped in a gold ribbon. */
export function crates(ctx: Ctx) {
  box(ctx, 15, -5, 5, 5, 4, colors.gingerbread, colors.wood, colors.cocoa);
  box(ctx, 16, -4, 3, 3, 3, colors.violet, colors.dusk, colors.night, 4);
  box(ctx, 17.2, -4, 0.6, 3, 3.05, colors.gold, colors.gold, colors.gold, 4);
}

/** The lanterns at the wagon's eave corners and the string lights between them. */
export function lights(ctx: Ctx, time: number) {
  const bulbs = Array.from({ length: 10 }, (_, k) => {
    const u = -20 + k * 3.3;
    return iso(u, -6.5, 26.5 - Math.sin((k / 9) * Math.PI) * 1.6);
  });
  stringLights(ctx, bulbs, [colors.gold, colors.mint, colors.violet], time);
  lantern(ctx, iso(-21, -6.5, 28), time, 0);
  lantern(ctx, iso(11, -6.5, 28), time, 2);
}

/** Soft snow falling slowly over the scene, each flake on its own drifting path. */
export function snowfall(ctx: Ctx, time: number) {
  for (let k = 0; k < 26; k++) {
    const speed = 0.004 + (k % 5) * 0.0009;
    const y = ((k * 37 + time * speed) % 104) - 2;
    const x = ((k * 53) % 100) + Math.sin(time / 1_300 + k) * 2;
    disc(ctx, x, y, 0.35 + (k % 3) * 0.15, colors.snow, 0.75);
  }
}
