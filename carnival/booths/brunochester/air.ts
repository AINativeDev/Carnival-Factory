/**
 * What moves through the air: falling snow, steam curling up from the fryer,
 * the churros flying, sugar shaken from the pointer, and the puff of sugar or
 * "+1" where a tap lands. Each moves from `time` alone.
 */
import type { Point } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { churro, type Ctx } from './churro';
import { type Churro, FRYER } from './flight';
import { type Pop, POP_LIFE } from './game';

const { colors } = theme;

/** Wraps `n` into 0 to `span`. */
export function wrap(n: number, span: number): number {
  return ((n % span) + span) % span;
}

/** Snowflake `n` drifting down at `time`, as a point in the drawing's 100 units. */
export function flake(n: number, time: number): Point {
  const fall = 9_000 + (n % 4) * 2_000;
  return {
    x: wrap(n * 17.3 + Math.sin(time / 1_900 + n) * 3, 100),
    y: wrap((time / fall) * 100 + n * 23.7, 100),
  };
}

/** Gentle snow falling over the whole scene. */
export function snow(ctx: Ctx, time: number) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 26; n++) {
    const p = flake(n, time);
    ctx.globalAlpha = 0.5 + (n % 3) * 0.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.35 + (n % 3) * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Steam curling up from the fryer in soft puffs that rise and fade. */
export function steam(ctx: Ctx, time: number) {
  ctx.fillStyle = colors.cloud;
  for (let n = 0; n < 5; n++) {
    const t = wrap(time / 2_600 + n / 5, 1);
    ctx.globalAlpha = 0.35 * (1 - t);
    ctx.beginPath();
    ctx.arc(
      FRYER.x + Math.sin(t * 6 + n) * 1.5,
      FRYER.y - 1 - t * 9,
      0.9 + t * 1.8,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The churros in the air, each with a faint warm trail of sugar behind it. */
export function flying(ctx: Ctx, churros: readonly Churro[]) {
  for (const c of churros) {
    ctx.fillStyle = colors.glow;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    churro(ctx, c.x, c.y, 9, 2.2, c.spin);
  }
}

/** A sugar shaker at the pointer, tipping a little, with sugar sifting down from it. */
export function shaker(ctx: Ctx, at: Point, time: number) {
  ctx.save();
  ctx.translate(at.x + 2.5, at.y - 3);
  ctx.rotate(0.5 + Math.sin(time / 180) * 0.12);
  ctx.fillStyle = colors.slabShade;
  ctx.beginPath();
  ctx.roundRect(-1.2, -2.6, 2.4, 1.2, 0.5);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(-1.4, -1.6, 2.8, 3.8, 0.8);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-1.4, 0.2, 2.8, 0.7);
  ctx.restore();
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 6; n++) {
    const t = wrap(time / 700 + n / 6, 1);
    ctx.globalAlpha = 0.9 * (1 - t);
    ctx.fillRect(at.x + 1 + Math.sin(n * 2.3) * 1.2 - t * 1.5, at.y - 4 + t * 7, 0.45, 0.45);
  }
  ctx.globalAlpha = 1;
}

/** Each tap's mark: a burst of sugar and a "+1" for a catch, a small puff for a miss. */
export function pops(ctx: Ctx, list: readonly Pop[], time: number) {
  for (const pop of list) {
    const t = Math.min(Math.max((time - pop.at) / POP_LIFE, 0), 1);
    const reach = (pop.caught ? 7 : 3.5) * (0.3 + t);
    ctx.fillStyle = pop.caught ? colors.gold : colors.snowLit;
    ctx.globalAlpha = 1 - t;
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.arc(pop.x + Math.cos(a) * reach, pop.y + Math.sin(a) * reach, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pop.caught) {
      ctx.font = canvasFont('title', 'bold');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.save();
      ctx.translate(pop.x, pop.y - 4 - t * 5);
      ctx.scale(0.17, 0.17);
      ctx.fillStyle = colors.glow;
      ctx.fillText('+1', 0, 0);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
