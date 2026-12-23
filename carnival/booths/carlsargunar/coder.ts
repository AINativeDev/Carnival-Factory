/**
 * The coder at the desk: a little elf in a green hoodie and headphones, seen
 * from behind in a big comfy swivel chair, typing away, nodding along to the
 * music and turning to look at the pointer. A role, not anyone real.
 */
import { box, iso, type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';
import { DESK_TOP } from './screens';

const { colors } = theme;

/** Where the chair stands on the ground, in front of the keyboard. */
const SEAT = { gx: 1, gy: 3 };
/** How high the seat's cushion is. */
const SEAT_TOP = 7.6;

/** The swivel chair's five-legged foot and its lift, on the snow. */
function chairFoot(ctx: Ctx, turn: number) {
  const ground = iso(SEAT.gx + 2, SEAT.gy + 3.5);
  shadow(ctx, ground.x, ground.y + 0.5, 12);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.7;
  for (let leg = 0; leg < 5; leg++) {
    const a = turn + (leg / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(ground.x, ground.y - 0.8);
    ctx.lineTo(ground.x + Math.cos(a) * 4, ground.y - 0.4 + Math.sin(a) * 2);
    ctx.stroke();
    disc(ctx, ground.x + Math.cos(a) * 4, ground.y + Math.sin(a) * 2, 0.5, colors.night);
  }
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(ground.x - 0.5, ground.y - 6, 1, 5.4);
}

/** One arm from the shoulder at `from` to the hand on the keyboard at `to`, lifting as it types. */
function arm(ctx: Ctx, from: Point, to: Point, lift: number) {
  ctx.strokeStyle = colors.pine;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(from.x + 1, to.y + 1, to.x, to.y - lift);
  ctx.stroke();
  ctx.lineCap = 'butt';
  disc(ctx, to.x, to.y - lift, 0.8, colors.cream);
}

/** The elf's head from behind: hair, headphones and a tall elf's hat, turned a little by `turn`. */
function head(ctx: Ctx, at: Point, turn: number, nod: number) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(nod);
  disc(ctx, 0, 0, 3, colors.cocoa);
  disc(ctx, -1, -1, 1.4, colors.wood, 0.6);
  face(ctx, colors.cream, [
    { x: -3.6 + turn, y: -0.4 },
    { x: -2.6 + turn, y: -1.4 },
    { x: -2.4 + turn, y: 0.6 },
  ]);
  face(ctx, colors.cream, [
    { x: 3.6 + turn, y: -0.4 },
    { x: 2.6 + turn, y: -1.4 },
    { x: 2.4 + turn, y: 0.6 },
  ]);
  face(ctx, colors.berry, [
    { x: -3, y: -1.5 },
    { x: 3, y: -1.5 },
    { x: 1.6 + turn * 2, y: -8 },
  ]);
  face(
    ctx,
    colors.shadow,
    [
      { x: 0.8, y: -1.5 },
      { x: 3, y: -1.5 },
      { x: 1.6 + turn * 2, y: -8 },
    ],
    0.25,
  );
  ctx.fillStyle = colors.snow;
  ctx.fillRect(-3.2, -2.2, 6.4, 1.2);
  disc(ctx, 1.6 + turn * 2, -8.2, 1, colors.snow);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(0, -0.4, 3.3, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  disc(ctx, -3.1, 0.2, 1.1, colors.mint);
  disc(ctx, 3.1, 0.2, 1.1, colors.mint);
  disc(ctx, 3.3, 0.4, 0.8, colors.shadow, 0.3);
  ctx.restore();
}

/**
 * The coder in the chair at `time`, typing at `speed`, looking toward the
 * pointer at `here` when there is one.
 */
export function coder(ctx: Ctx, time: number, speed: number, here: Point | undefined) {
  const sway = 0.12 * Math.sin(time / 1_700);
  chairFoot(ctx, sway);
  box(
    ctx,
    SEAT.gx - 1,
    SEAT.gy + 0.5,
    8,
    6.5,
    1.6,
    colors.violet,
    colors.violet,
    colors.dusk,
    SEAT_TOP - 1.6,
  );
  // The coder sits well back in the chair, so the chair's back hides their hoodie from behind.
  const shoulders = iso(SEAT.gx + 1, SEAT.gy + 3.5, SEAT_TOP + 9);
  const typing = (phase: number) => 0.7 * Math.max(0, Math.sin((time * speed) / 95 + phase));
  arm(ctx, { x: shoulders.x - 3, y: shoulders.y + 0.5 }, iso(-2, -3, DESK_TOP + 0.9), typing(0));
  arm(ctx, { x: shoulders.x + 3, y: shoulders.y + 0.5 }, iso(4, -4, DESK_TOP + 0.9), typing(2.1));
  face(ctx, colors.pine, [
    { x: shoulders.x - 3.6, y: shoulders.y + 9 },
    { x: shoulders.x - 3.4, y: shoulders.y },
    { x: shoulders.x + 3.4, y: shoulders.y },
    { x: shoulders.x + 3.6, y: shoulders.y + 9 },
  ]);
  face(ctx, colors.pineDark, [
    { x: shoulders.x + 0.6, y: shoulders.y + 9 },
    { x: shoulders.x + 0.6, y: shoulders.y },
    { x: shoulders.x + 3.4, y: shoulders.y },
    { x: shoulders.x + 3.6, y: shoulders.y + 9 },
  ]);
  const look = here
    ? Math.max(-1, Math.min(1, (here.x - shoulders.x) / 25))
    : 0.3 * Math.sin(time / 3_100);
  head(ctx, { x: shoulders.x, y: shoulders.y - 3 }, look, 0.06 * Math.sin(time / 430) + sway * 0.3);
  box(
    ctx,
    SEAT.gx - 1,
    SEAT.gy + 4.8,
    8,
    1.6,
    10.5,
    colors.violet,
    colors.violet,
    colors.dusk,
    SEAT_TOP,
  );
  const back = iso(SEAT.gx + 3, SEAT.gy + 6.4, SEAT_TOP + 7);
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 0.18;
  ctx.fillRect(back.x - 3.4, back.y - 2.6, 1.4, 7);
  ctx.globalAlpha = 1;
}
