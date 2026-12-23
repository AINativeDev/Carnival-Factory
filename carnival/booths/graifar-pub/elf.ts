/**
 * The little elf who plays in the cave: a violet pointed hat with a gold
 * star at its tip, a green tunic and a red scarf that flutters as they run.
 * Their eyes follow the pointer, an arm swings up to throw, and a hit leaves
 * them wobbling with stars round their head for a moment.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, pts, sparkle } from './brushes';
import { FLOOR } from './icicles';

const { colors } = theme;

/** How much bigger than their drawn parts the elf stands, so they read as the cave's hero. */
const ELF_SCALE = 1.35;

/** How the elf is at this moment. */
export interface ElfPose {
  x: number;
  /** How fast they are running, from -1 left to 1 right. */
  run: number;
  /** From 1 the moment a snowball leaves their hand, down to 0. */
  throwing: number;
  /** From 1 the moment an icicle hits them, down to 0. */
  dazed: number;
  /** Where they are looking, in the drawing's units. */
  look?: { x: number; y: number } | undefined;
}

/** The elf's boots, stepping in turn while they run. */
function boots(ctx: Ctx, x: number, run: number, time: number) {
  const step = Math.abs(run) > 0.05 ? Math.sin(time / 70) * 1.2 : 0;
  disc(ctx, x - 1.3, FLOOR - 0.6 - Math.max(0, step), 1, colors.cocoa);
  disc(ctx, x + 1.3, FLOOR - 0.6 - Math.max(0, -step), 1, colors.cocoa);
}

/** The tunic, lit on the left, with a gold belt and an arm that swings up to throw. */
function body(ctx: Ctx, x: number, throwing: number) {
  face(ctx, colors.pine, pts(x - 3, FLOOR - 1.5, x - 2, FLOOR - 8, x, FLOOR - 8, x, FLOOR - 1.5));
  face(
    ctx,
    colors.pineDark,
    pts(x, FLOOR - 1.5, x, FLOOR - 8, x + 2, FLOOR - 8, x + 3, FLOOR - 1.5),
  );
  face(
    ctx,
    colors.gold,
    pts(x - 2.7, FLOOR - 4, x + 2.7, FLOOR - 4, x + 2.8, FLOOR - 3.2, x - 2.8, FLOOR - 3.2),
  );
  const lift = 0.3 + throwing * 1.6;
  const hand = { x: x + 2.4 + Math.cos(lift) * 2.4, y: FLOOR - 6.5 - Math.sin(lift) * 2.6 };
  ctx.strokeStyle = colors.pineDark;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 1.8, FLOOR - 6.8);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  disc(ctx, hand.x, hand.y, 0.75, colors.cream);
  if (throwing < 0.2) disc(ctx, hand.x + 0.2, hand.y - 0.9, 1, colors.snow);
}

/** The head with its pointed ears, rosy cheeks and eyes on `look`. */
function head(ctx: Ctx, x: number, y: number, look: ElfPose['look'], dazed: number) {
  face(ctx, colors.cream, pts(x - 2.6, y, x - 4.3, y - 1.6, x - 2.4, y - 1.2));
  face(ctx, colors.horizon, pts(x + 2.6, y, x + 4.3, y - 1.6, x + 2.4, y - 1.2));
  disc(ctx, x, y, 2.8, colors.cream);
  ctx.fillStyle = colors.horizon;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.arc(x, y, 2.8, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  disc(ctx, x - 1.7, y + 1, 0.7, colors.berry, 0.35);
  disc(ctx, x + 1.7, y + 1, 0.7, colors.berry, 0.35);
  const toward = look ? Math.atan2(look.y - y, look.x - x) : Math.PI / 2;
  const ex = Math.cos(toward) * 0.45;
  const ey = Math.sin(toward) * 0.45;
  if (dazed > 0.3) {
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 0.35;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * 1, y - 0.2, 0.45, 0, Math.PI * 1.6);
      ctx.stroke();
    }
  } else {
    disc(ctx, x - 1 + ex, y - 0.2 + ey, 0.45, colors.ink);
    disc(ctx, x + 1 + ex, y - 0.2 + ey, 0.45, colors.ink);
  }
  disc(ctx, x, y + 1.2, 0.35, colors.berry, 0.7);
}

/** The pointed hat, its tip bobbing behind as they run, with a gold star at the end. */
function hat(ctx: Ctx, x: number, y: number, run: number, time: number) {
  const tip = { x: x - run * 4 + Math.sin(time / 500) * 0.8, y: y - 8 + Math.abs(run) * 1.5 };
  face(ctx, colors.violet, pts(x - 3, y - 1.5, tip.x, tip.y, x, y - 2));
  face(ctx, colors.dusk, pts(x, y - 2, tip.x, tip.y, x + 3, y - 1.5));
  face(ctx, colors.snow, pts(x - 3.2, y - 2.1, x + 3.2, y - 2.1, x + 3.2, y - 1, x - 3.2, y - 1));
  sparkle(ctx, tip.x, tip.y, 1.3, colors.gold);
}

/** The scarf, streaming out behind the way they run. */
function scarf(ctx: Ctx, x: number, run: number, time: number) {
  const y = FLOOR - 8;
  face(
    ctx,
    colors.berry,
    pts(x - 2.4, y - 0.4, x + 2.4, y - 0.4, x + 2.3, y + 0.8, x - 2.3, y + 0.8),
  );
  const flap = Math.sin(time / 160) * 0.6;
  const end = {
    x: x - Math.sign(run || 1) * (1.5 + Math.abs(run) * 3),
    y: y + 3 - Math.abs(run) * 2,
  };
  face(
    ctx,
    colors.berry,
    pts(x - 0.6, y + 0.6, end.x, end.y + flap, end.x + 0.9, end.y + flap + 0.6, x + 0.6, y + 0.6),
  );
}

/** Draws the elf as `pose` says, standing on the cave floor. */
export function elf(ctx: Ctx, pose: ElfPose, time: number) {
  const { x, run, dazed } = pose;
  shadow(ctx, x, FLOOR, 9);
  ctx.save();
  // A hit knocks them into a little wobble that settles.
  const wobble = dazed * Math.sin(time / 60) * 0.15;
  ctx.translate(x, FLOOR);
  ctx.rotate(wobble + run * 0.08);
  ctx.scale(ELF_SCALE, ELF_SCALE);
  ctx.translate(-x, -FLOOR);
  boots(ctx, x, run, time);
  body(ctx, x, pose.throwing);
  scarf(ctx, x, run, time);
  const headY = FLOOR - 10.8 + Math.sin(time / 600) * 0.25;
  head(ctx, x, headY, pose.look, dazed);
  hat(ctx, x, headY, run, time);
  ctx.restore();
  for (let n = 0; n < 3 && dazed > 0; n++) {
    const a = time / 250 + (n * Math.PI * 2) / 3;
    sparkle(ctx, x + Math.cos(a) * 5, FLOOR - 20 + Math.sin(a) * 1.2, 1, colors.gold, dazed);
  }
}
