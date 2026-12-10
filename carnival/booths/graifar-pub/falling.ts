/**
 * Everything in the air: the falling icicles, bright and glinting so they
 * stand out from the still ones on the ceiling, trembling before they drop;
 * the elf's snowballs arcing up to meet them; and the bursts of ice and snow
 * where anything shatters.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, pts, sparkle } from './brushes';
import { FLOOR, ICICLE_LENGTH, type Icicle, tipAt } from './icicles';
import { BURST_LIFE, type Burst } from './round';

const { colors } = theme;

/** One falling icicle at `time`, ringed in violet when it is `aimed` at. */
export function icicle(ctx: Ctx, one: Icicle, time: number, aimed: boolean) {
  const tip = tipAt(one, time);
  const root = tip - ICICLE_LENGTH;
  ctx.save();
  // Before it drops, it trembles at the ceiling: the warning to look up.
  const shake = time < one.drop ? Math.sin(time / 35) * 0.09 : 0;
  ctx.translate(one.x, root);
  ctx.rotate(shake);
  ctx.translate(-one.x, -root);
  if (aimed) disc(ctx, one.x, root + ICICLE_LENGTH / 2, 6, colors.violet, 0.3);
  disc(ctx, one.x, root + 3, 3.4, colors.ice, 0.22);
  face(ctx, colors.snow, pts(one.x - 2.3, root, one.x, root, one.x, tip));
  face(ctx, colors.ice, pts(one.x, root, one.x + 2.3, root, one.x, tip));
  face(
    ctx,
    colors.snowLit,
    pts(one.x - 1, root + 0.5, one.x - 0.4, root + 0.5, one.x - 0.1, tip - 2),
  );
  face(
    ctx,
    colors.snowShade,
    pts(
      one.x - 2.2,
      root - 0.8,
      one.x + 2.2,
      root - 0.8,
      one.x + 1.9,
      root + 0.4,
      one.x - 1.9,
      root + 0.4,
    ),
  );
  sparkle(ctx, one.x - 0.6, root + 2 + Math.sin(time / 300 + one.k) * 1.5, 0.9, colors.glow, 0.8);
  ctx.restore();
}

/** A snowball from the elf at `from` to (x, y), `p` of the way there, on a gentle arc. */
export function snowball(ctx: Ctx, from: number, x: number, y: number, p: number) {
  const startY = FLOOR - 12;
  const bx = from + (x - from) * p;
  const by = startY + (y - startY) * p - Math.sin(p * Math.PI) * 6;
  disc(ctx, bx, by, 1.4, colors.snow);
  disc(ctx, bx + 0.4, by + 0.4, 0.9, colors.snowShade, 0.7);
  disc(ctx, bx - 0.5, by - 0.5, 0.45, colors.snowLit);
}

/** A starburst of ice shards and fairy sparkles at (x, y), `age` ms after the icicle shattered. */
export function shatter(ctx: Ctx, x: number, y: number, age: number) {
  const p = age / BURST_LIFE;
  if (p < 0 || p >= 1) return;
  const fade = 1 - p;
  disc(ctx, x, y, 2 + p * 7, colors.violet, 0.25 * fade);
  for (let n = 0; n < 9; n++) {
    const a = (n / 9) * Math.PI * 2 + 0.3;
    const r = 2 + p * 10;
    const sx = x + Math.cos(a) * r;
    const sy = y + Math.sin(a) * r + p * p * 6;
    face(
      ctx,
      n % 2 ? colors.ice : colors.snow,
      pts(sx, sy - 1, sx + 0.6, sy, sx, sy + 1.4, sx - 0.6, sy),
      fade,
    );
  }
  const tints = [colors.mint, colors.glow, colors.violet];
  for (let n = 0; n < 5; n++) {
    const a = (n / 5) * Math.PI * 2 + p * 2;
    sparkle(
      ctx,
      x + Math.cos(a) * p * 6,
      y + Math.sin(a) * p * 6,
      1.4 * fade + 0.3,
      tints[n % 3] ?? colors.glow,
      fade,
    );
  }
}

/** Shards skittering up and out where an icicle hit the floor, a rock or the elf. */
function splinter(ctx: Ctx, burst: Burst, p: number) {
  const fade = 1 - p;
  const spread = burst.kind === 'hit' ? 9 : 6;
  for (let n = 0; n < 7; n++) {
    const side = (n / 6) * 2 - 1;
    const sx = burst.x + side * spread * p;
    const sy = burst.y - (1 - side * side) * 5 * Math.sin(p * Math.PI) - 0.5;
    face(
      ctx,
      n % 2 ? colors.ice : colors.snowLit,
      pts(sx, sy - 0.9, sx + 0.5, sy, sx, sy + 0.9, sx - 0.5, sy),
      fade,
    );
  }
  if (burst.kind === 'hit') disc(ctx, burst.x, burst.y - 9, 3 + p * 6, colors.berry, 0.25 * fade);
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.5 * fade;
  ctx.beginPath();
  ctx.ellipse(burst.x, burst.y, 2 + p * 5, 0.6 + p, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A puff of snow where a snowball found nothing to hit. */
function puff(ctx: Ctx, burst: Burst, p: number) {
  const fade = 1 - p;
  for (let n = 0; n < 5; n++) {
    const a = (n / 5) * Math.PI * 2;
    disc(
      ctx,
      burst.x + Math.cos(a) * p * 4,
      burst.y + Math.sin(a) * p * 4 + p * 2,
      1.2 * fade + 0.3,
      colors.snow,
      0.8 * fade,
    );
  }
}

/** Every burst still showing at `time`. */
export function bursts(ctx: Ctx, list: readonly Burst[], time: number) {
  for (const burst of list) {
    const p = (time - burst.at) / BURST_LIFE;
    if (p < 0 || p >= 1) continue;
    if (burst.kind === 'miss') puff(ctx, burst, p);
    else splinter(ctx, burst, p);
  }
}
