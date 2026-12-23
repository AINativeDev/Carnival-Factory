/**
 * The market round the kettle: the chalkboard menu, the counter with a tiny
 * Nuremberg prune-man on it, the elves queueing with their mugs who raise them
 * together for "Prost!", and the robin asleep on the kettle's warm rim, who
 * wakes when the pointer comes near.
 */
import { box, glow, type Point } from '../../../src/northpole/diorama';
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, line, pts } from './brushes';
import { elf } from './elf';
import { QUEUE, ROBIN } from './layout';

const { colors } = theme;

/** The queue's tunics and hats, by place in the queue. */
const TUNICS = [colors.berry, colors.pine, colors.violet, colors.gingerbread];
const HATS = [colors.pine, colors.berry, colors.gold, colors.berry];

/** The chalkboard menu on its easel at the front left. */
export function menuBoard(ctx: Ctx) {
  line(ctx, { x: 12, y: 74 }, { x: 14, y: 58 }, colors.cocoa, 0.9);
  line(ctx, { x: 28, y: 74 }, { x: 26, y: 58 }, colors.cocoa, 0.9);
  face(ctx, colors.wood, pts(10.5, 57, 29.5, 57, 29.5, 70, 10.5, 70));
  face(ctx, colors.ink, pts(11.5, 58, 28.5, 58, 28.5, 69, 11.5, 69));
  const chalk = signFont('rounded', 14);
  lettering(ctx, 'Punsch ·', { x: 20, y: 60.6 }, 0.15, chalk, colors.cream, 15);
  lettering(ctx, 'Kinderpunsch ·', { x: 20, y: 63.6 }, 0.15, chalk, colors.cream, 15.5);
  lettering(ctx, 'Lebkuchen', { x: 20, y: 66.6 }, 0.15, chalk, colors.gold, 15);
  line(ctx, { x: 10.5, y: 57 }, { x: 29.5, y: 57 }, colors.snow, 0.8);
}

/** A tiny Zwetschgenmännla on the counter: a figure of dried prunes with a walnut head and a little hat. */
function pruneMan(ctx: Ctx, at: Point) {
  line(ctx, { x: at.x - 0.6, y: at.y }, { x: at.x - 0.5, y: at.y - 1.6 }, colors.ink, 0.35);
  line(ctx, { x: at.x + 0.6, y: at.y }, { x: at.x + 0.5, y: at.y - 1.6 }, colors.ink, 0.35);
  blob(ctx, at.x, at.y - 2.4, 1, 1.2, colors.cocoa);
  blob(ctx, at.x - 0.3, at.y - 2.7, 0.35, 0.45, colors.violet, 0.4);
  line(ctx, { x: at.x - 0.8, y: at.y - 3 }, { x: at.x - 1.6, y: at.y - 1.9 }, colors.cocoa, 0.5);
  line(ctx, { x: at.x + 0.8, y: at.y - 3 }, { x: at.x + 1.6, y: at.y - 1.9 }, colors.cocoa, 0.5);
  blob(ctx, at.x, at.y - 4.2, 0.7, 0.7, colors.gingerbread);
  blob(ctx, at.x - 0.25, at.y - 4.2, 0.1, 0.1, colors.ink);
  blob(ctx, at.x + 0.25, at.y - 4.2, 0.1, 0.1, colors.ink);
  face(
    ctx,
    colors.ink,
    pts(
      at.x - 0.8,
      at.y - 4.7,
      at.x + 0.8,
      at.y - 4.7,
      at.x + 0.4,
      at.y - 5.5,
      at.x - 0.4,
      at.y - 5.5,
    ),
  );
}

/** The wooden counter on the right, with its lantern and the prune-man. */
export function counter(ctx: Ctx, time: number) {
  box(ctx, 2, -20, 14, 5, 5, colors.gingerbread, colors.wood, colors.cocoa);
  glow(ctx, 83, 56, 6, 0.85 + 0.15 * Math.sin(time / 1_200));
  blob(ctx, 83, 55.5, 0.8, 1, colors.lantern);
  pruneMan(ctx, { x: 76, y: 58.2 });
}

/** A steaming mug held at `hand`. */
function mug(ctx: Ctx, hand: Point, time: number, n: number) {
  face(
    ctx,
    colors.cream,
    pts(
      hand.x - 0.8,
      hand.y - 1.4,
      hand.x + 0.8,
      hand.y - 1.4,
      hand.x + 0.7,
      hand.y + 0.3,
      hand.x - 0.7,
      hand.y + 0.3,
    ),
  );
  blob(ctx, hand.x, hand.y - 1.4, 0.8, 0.3, colors.berry);
  const rise = (time / 1_600 + n * 0.31) % 1;
  blob(
    ctx,
    hand.x + Math.sin(rise * 5 + n) * 0.4,
    hand.y - 2.2 - rise * 2.5,
    0.4 + rise * 0.4,
    0.4 + rise * 0.4,
    colors.snow,
    0.45 * (1 - rise),
  );
}

/** The queue at the counter, mugs in hand, raised together `cheer` of the way through a "Prost!". */
export function queue(ctx: Ctx, cheer: number | undefined, look: Point | undefined, time: number) {
  const up = cheer === undefined ? 0 : Math.sin(Math.PI * Math.min(1, cheer * 1.4));
  // The back of the queue first, so the nearer elves stand in front.
  for (const [n, at] of [...QUEUE.entries()].reverse()) {
    const hands = elf(ctx, at, {
      tunic: TUNICS[n] ?? colors.pine,
      hat: HATS[n] ?? colors.berry,
      scale: 0.85,
      look,
      left: 0.3,
      right: 1.9 + up * 1.1,
      bob: Math.sin(time / 900 + n * 1.4) * 0.2 + up * 0.5,
    });
    mug(ctx, hands.right, time, n);
  }
  if (cheer === undefined) return;
  // The "Prost!" bubble pops up over the queue, and fades at the end.
  const pop = Math.min(1, cheer * 6);
  const fade = Math.min(1, (1 - cheer) * 5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(75, 50);
  ctx.scale(pop, pop);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(-8, -4, 16, 7, 3);
  ctx.moveTo(-2, 3);
  ctx.lineTo(-4, 6.5);
  ctx.lineTo(1, 3);
  ctx.fill();
  ctx.strokeStyle = colors.berry;
  ctx.lineWidth = 0.4;
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (pop > 0.6)
    lettering(
      ctx,
      'Prost!',
      { x: 75, y: 49.6 },
      0.22,
      canvasFont('title', 'bold'),
      colors.berry,
      14,
    );
}

/** The robin on the kettle's rim: asleep with a slow "z", or awake and looking when the pointer is near. */
export function robin(ctx: Ctx, look: Point | undefined, time: number) {
  const { x, y } = ROBIN;
  const awake = look !== undefined && Math.hypot(look.x - x, look.y - y) < 12;
  const tilt = awake ? Math.max(-0.6, Math.min(0.6, (look.x - x) / 10)) : 0;
  const breathe = Math.sin(time / 1_100) * 0.12;
  face(ctx, colors.cocoa, pts(x + 1.4, y - 0.4, x + 3.2, y - 1.4, x + 2.8, y + 0.2));
  blob(ctx, x, y, 2, 1.5 + breathe, colors.cocoa);
  blob(ctx, x - 0.6, y + 0.2, 1.1, 1 + breathe, colors.berry);
  const head = { x: x - 1.2 + tilt * 0.3, y: y - 1.5 - (awake ? 0.5 : 0) };
  blob(ctx, head.x, head.y, 1.1, 1, colors.cocoa);
  face(
    ctx,
    colors.gold,
    pts(head.x - 1, head.y, head.x - 1.8 + tilt * 0.4, head.y + 0.3, head.x - 1, head.y + 0.5),
  );
  if (awake) blob(ctx, head.x - 0.4 + tilt * 0.3, head.y - 0.2, 0.22, 0.22, colors.ink);
  else
    line(
      ctx,
      { x: head.x - 0.7, y: head.y - 0.1 },
      { x: head.x - 0.1, y: head.y - 0.1 },
      colors.ink,
      0.2,
    );
  if (awake) return;
  const rise = (time / 2_400) % 1;
  ctx.globalAlpha = Math.sin(Math.PI * rise);
  lettering(
    ctx,
    'z',
    { x: x + 1 + rise * 2, y: y - 3 - rise * 4 },
    0.12 + rise * 0.06,
    canvasFont('body', 'bold'),
    colors.cream,
    5,
  );
  ctx.globalAlpha = 1;
}
