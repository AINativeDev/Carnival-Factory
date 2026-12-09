/**
 * A mug of mulled wine, as the cats serve it and the order bar shows it: a
 * cream mug with a berry band, the wine's colour at its brim, a cinnamon stick
 * and a curl of steam.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, line, oval } from './brushes';
import type { Spot } from './stand';

const { colors } = theme;

/** A mug of mulled wine at `at`, `colour` in it, with a cinnamon stick and a curl of steam. */
export function mug(ctx: Ctx, at: Spot, colour: string, time: number) {
  ctx.strokeStyle = colors.cream;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(at.x + 2.1, at.y + 1.6, 1.2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(at.x - 2, at.y, 4, 4, [0.3, 0.3, 1, 1]);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.fillRect(at.x - 2, at.y + 1.6, 4, 0.7);
  oval(ctx, at.x, at.y, 2, 0.6, colour);
  line(
    ctx,
    { x: at.x + 0.6, y: at.y + 0.2 },
    { x: at.x + 1.6, y: at.y - 2 },
    0.6,
    colors.gingerbread,
  );
  for (let k = 0; k < 2; k++) {
    const p = (time / 1_400 + k / 2) % 1;
    disc(
      ctx,
      at.x - 0.5 + Math.sin(p * 6 + k) * 0.8,
      at.y - 1.5 - p * 5,
      0.7 + p,
      colors.snow,
      0.5 * (1 - p),
    );
  }
}
