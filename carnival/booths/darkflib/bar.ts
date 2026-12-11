/**
 * The little bar beside the fire: a log counter with a plank top, a shelf of
 * bottles and mugs behind it under a "Bar" board, and the friendly polar bear
 * who keeps it, waving, sliding mugs of cocoa along the counter, and raising
 * two of its own when everyone cheers for another round.
 */
import { box, glow, iso, type Point, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, line } from './brushes';
import { mug } from './characters';
import { COUNTER } from './layout';
import { pour } from './routines';

const { colors } = theme;

/** The shelf behind the bar, with its bottles, its board and a lantern hung from it. */
function shelf(ctx: Ctx, time: number) {
  const { gx, gy, w } = COUNTER;
  box(ctx, gx, gy - 5, w, 1.6, 12, colors.wood, colors.gingerbread, colors.cocoa);
  const bottles = [colors.mint, colors.berry, colors.gold, colors.violet, colors.ice];
  for (const [row, lift] of [4.5, 8.5].entries()) {
    for (let k = 0; k < 5; k++) {
      const p = iso(gx + 1 + k * 1.5, gy - 3.4, lift);
      const bottle = bottles[(k + row * 2) % bottles.length] ?? colors.mint;
      blob(ctx, p.x, p.y - 1.3, 0.55, 1.3, bottle, 0.9);
      line(ctx, { x: p.x, y: p.y - 2.4 }, { x: p.x, y: p.y - 3.2 }, bottle, 0.35);
    }
  }
  const board = iso(gx + w / 2, gy - 3.4, 13.6);
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(board.x - 6, board.y - 2.4, 12, 4.4, 1.2);
  ctx.fill();
  lettering(ctx, 'Bar', board, 0.2, signFont('slab', 16), colors.glow, 10);
  const lantern = iso(gx + 0.4, gy - 3.4, 11);
  glow(ctx, lantern.x, lantern.y, 6, 0.8 + 0.1 * Math.sin(time / 1_100));
  blob(ctx, lantern.x, lantern.y, 0.9, 1.1, colors.lantern);
}

/** The polar bear barkeep standing behind the counter, eyes on the pointer, waving one paw or raising two mugs. */
function barkeep(ctx: Ctx, time: number, look: Point | undefined, cheer: number) {
  const at = COUNTER.keeper;
  const bob = Math.sin(time / 1_500) * 0.3 + cheer * Math.abs(Math.sin(time / 180)) * 1.2;
  const y = at.y - bob;
  shadow(ctx, at.x + 1, at.y, 9);
  blob(ctx, at.x, y - 6.5, 4.2, 6.5, colors.snow);
  blob(ctx, at.x + 1.6, y - 6.5, 2.4, 6.2, colors.snowShade, 0.7);
  // A striped apron.
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.roundRect(at.x - 2.6, y - 9, 5.2, 7, 1);
  ctx.fill();
  line(ctx, { x: at.x - 2.6, y: y - 6.5 }, { x: at.x + 2.6, y: y - 6.5 }, colors.cream, 0.6);
  const wave = Math.sin(time / 420) * 0.8;
  const left = cheer > 0.3 ? { x: at.x - 5, y: y - 17 } : { x: at.x - 4.5, y: y - 8 };
  const right = cheer > 0.3 ? { x: at.x + 5, y: y - 17 } : { x: at.x + 5 + wave, y: y - 15 };
  for (const paw of [left, right]) {
    line(ctx, { x: at.x + Math.sign(paw.x - at.x) * 3, y: y - 10.5 }, paw, colors.snow, 2.2);
    blob(ctx, paw.x, paw.y, 1, 1, colors.snowShade);
    if (cheer > 0.3) mug(ctx, { x: paw.x, y: paw.y - 0.8 }, 1.2);
  }
  const head = { x: at.x, y: y - 14.5 };
  for (const side of [-2.2, 2.2])
    blob(ctx, head.x + side, head.y - 2.4, 1.1, 1.1, colors.snowShade);
  blob(ctx, head.x, head.y, 3.3, 3, colors.snow);
  blob(ctx, head.x, head.y + 1.3, 1.6, 1.1, colors.cream);
  blob(ctx, head.x, head.y + 0.8, 0.6, 0.45, colors.ink);
  const gaze = look ? Math.max(-1, Math.min(1, (look.x - head.x) / 25)) * 0.45 : 0;
  for (const side of [-1.1, 1.1])
    blob(ctx, head.x + side + gaze, head.y - 0.8, 0.32, 0.38, colors.ink);
  line(
    ctx,
    { x: head.x - 0.7, y: head.y + 2 },
    { x: head.x + 0.7, y: head.y + 2 },
    colors.ink,
    0.25,
    0.6,
  );
}

/** The counter in front of the barkeep, with a mug sliding along it towards the fire. */
function counter(ctx: Ctx, time: number) {
  const { gx, gy, w, d, h } = COUNTER;
  shadow(ctx, iso(gx + w, gy + d).x, iso(gx + w, gy + d).y, 10);
  box(ctx, gx, gy, w, d, h, colors.gingerbread, colors.wood, colors.cocoa);
  for (let k = 1; k < 3; k++) {
    const a = iso(gx, gy + d, (h * k) / 3);
    const b = iso(gx + w, gy + d, (h * k) / 3);
    line(ctx, a, b, colors.cocoa, 0.35, 0.7);
  }
  const slide = pour(time);
  const at = iso(gx + w * 0.55 - slide * w * 0.45, gy + d / 2, h);
  mug(ctx, at, 1.1);
}

/** The whole bar, back to front: the shelf, the barkeep and the counter. */
export function drinksBar(ctx: Ctx, time: number, look: Point | undefined, cheer: number) {
  shelf(ctx, time);
  barkeep(ctx, time, look, cheer);
  counter(ctx, time);
}
