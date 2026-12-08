/**
 * What the booth says over the scene: its name in the corner, the round's
 * perfect spins and the visit's best, a word on each spin as it is judged,
 * the sparkle where a tap lands, and a one-line hint at the foot.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { label } from './lettering';
import { type Rink, TRIES } from './rink-show';

const { colors } = theme;

/** How long a spin's verdict and a tap's sparkle show, in ms. */
const VERDICT = 1600;
const SPARKLE = 700;

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha *= 0.78;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The hint at the foot of the square: what to do next, for whoever is there. */
function hintFor(rink: Rink, someone: boolean) {
  if (rink.tries >= TRIES) return `${rink.perfect} of ${TRIES} perfect! Tap to skate again`;
  if (!someone) return 'Tap the rink for a figure-eight';
  return 'Tap as the gold skater crosses the star';
}

/** A burst of little stars spreading from where the last tap landed. */
function sparkle(ctx: CanvasRenderingContext2D, rink: Rink, time: number) {
  const { spark } = rink;
  if (!spark || time - spark.at > SPARKLE) return;
  const k = (time - spark.at) / SPARKLE;
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 1 - k;
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(spark.x + Math.cos(a) * k * 7, spark.y + Math.sin(a) * k * 4, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The whole HUD at `time`; `star` is where the star on the ice is, for the verdict over it. */
export function drawHud(
  ctx: CanvasRenderingContext2D,
  rink: Rink,
  time: number,
  someone: boolean,
  star: Point,
) {
  panel(ctx, 2, 2, 31, 10);
  label(ctx, 'Rockefeller Center', { x: 4, y: 5.2, height: 3, width: 27 }, colors.glow, 'left');
  label(ctx, 'Christmas Rink', { x: 4, y: 9, height: 2.6, width: 27 }, colors.snow, 'left');
  panel(ctx, 71, 2, 27, 10);
  label(
    ctx,
    `★ ${rink.perfect} / ${rink.tries}`,
    { x: 73, y: 5.4, height: 3.4, width: 23 },
    colors.gold,
    'left',
  );
  label(ctx, `best ${rink.best}`, { x: 73, y: 9.2, height: 2.4, width: 23 }, colors.snow, 'left');
  const { verdict } = rink;
  if (verdict && time - verdict.at < VERDICT) {
    const rise = ((time - verdict.at) / VERDICT) * 4;
    const fade = 1 - Math.max(0, (time - verdict.at) / VERDICT - 0.6) / 0.4;
    ctx.globalAlpha = fade;
    panel(ctx, star.x - 13, star.y + 5.4 - rise, 26, 5.2);
    ctx.globalAlpha = fade;
    label(
      ctx,
      verdict.perfect ? 'Perfect spin!' : 'Missed it!',
      { x: star.x, y: star.y + 8 - rise, height: 3.6, width: 40 },
      verdict.perfect ? colors.gold : colors.snow,
    );
    ctx.globalAlpha = 1;
  }
  sparkle(ctx, rink, time);
  panel(ctx, 12, 91, 76, 7);
  label(ctx, hintFor(rink, someone), { x: 50, y: 94.6, height: 2.8, width: 72 }, colors.snow);
}
