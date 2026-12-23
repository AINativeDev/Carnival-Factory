/**
 * The player: an elf at the cabinet, seen from behind, one mitten on the
 * joystick and the other over the buttons, bopping along to the game. The
 * elf's head turns towards the pointer, showing a cheek and an eye, and the
 * screen's light catches the edges of the coat and hat.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, pts, rect } from './brushes';

const { colors } = theme;

/** Where the elf stands, by the middle of its back. */
const MIDDLE = 49;

/** How far the elf's head turns towards `look`, from -1 (left) to 1 (right), or 0 with nobody there. */
export function headTurn(look: Point | undefined): number {
  if (!look) return 0;
  return Math.max(-1, Math.min(1, (look.x - MIDDLE) / 30));
}

/** The elf's legs, coat, belt and scarf, `bob` lower as it bops. */
function body(ctx: Ctx, bob: number, time: number) {
  shadow(ctx, MIDDLE + 1, 95.5, 18);
  rect(ctx, 44.5, 85, 3, 9, colors.pineDark);
  rect(ctx, 50.5, 85, 3, 9, colors.pineDark);
  blob(ctx, 46, 94.4, 2.3, 1.2, colors.cocoa);
  blob(ctx, 52.6, 94.4, 2.3, 1.2, colors.cocoa);
  face(ctx, colors.pine, pts(41.5, 69 + bob, 56.5, 69 + bob, 58, 87, 40, 87));
  face(ctx, colors.pineDark, pts(52, 69 + bob, 56.5, 69 + bob, 58, 87, 53.5, 87), 0.75);
  rect(ctx, 40, 85.5, 18, 1.8, colors.cream);
  rect(ctx, 41, 78.5, 16.4, 1.5, colors.ink);
  line(ctx, { x: 41.5, y: 69 + bob }, { x: 40, y: 87 }, colors.violet, 0.4, 0.6);
  line(ctx, { x: 56.5, y: 69 + bob }, { x: 58, y: 87 }, colors.mint, 0.4, 0.5);
  const sway = Math.sin(time / 650) * 1.2;
  face(ctx, colors.berry, pts(42.5, 67.4 + bob, 55.5, 67.4 + bob, 56, 70.4 + bob, 42, 70.4 + bob));
  face(ctx, colors.berry, pts(46.5, 69 + bob, 49.5, 69 + bob, 50 + sway, 80, 47 + sway, 80));
  for (const y of [73, 76.5]) rect(ctx, 46.8 + sway * ((y - 69) / 11), y, 3, 0.8, colors.gold);
}

/** The elf's head from behind, turned by `turn`, with pointed ears and a hat with a bobble. */
function head(ctx: Ctx, bob: number, turn: number, time: number) {
  const x = MIDDLE + turn * 0.8;
  const y = 63 + bob;
  face(ctx, colors.horizon, pts(x - 4.3, y, x - 7, y - 3.2, x - 3.8, y - 1.8));
  face(ctx, colors.horizon, pts(x + 4.3, y, x + 7, y - 3.2, x + 3.8, y - 1.8));
  blob(ctx, x, y, 4.6, 4.4, colors.cocoa);
  if (Math.abs(turn) > 0.25) {
    const side = Math.sign(turn);
    blob(ctx, x + side * 3.4, y + 0.6, 1.7, 2.6, colors.horizon);
    blob(ctx, x + side * 4, y - 0.3, 0.45, 0.55, colors.ink);
    blob(ctx, x + side * 3.6, y + 1.8, 0.8, 0.5, colors.berry, 0.35);
  }
  const swing = Math.sin(time / 800) * 1.5;
  const tip = { x: x - 4 + swing, y: y - 12 };
  face(ctx, colors.pine, pts(x - 5, y - 3, x + 5, y - 3, tip.x + 1.2, tip.y + 1, tip.x, tip.y));
  face(ctx, colors.pineDark, pts(x + 1.5, y - 3, x + 5, y - 3, tip.x + 1.2, tip.y + 1), 0.7);
  line(ctx, { x: x - 5, y: y - 3 }, tip, colors.violet, 0.35, 0.6);
  blob(ctx, x, y - 3, 5.6, 1.3, colors.cream);
  blob(ctx, tip.x, tip.y, 1.3, 1.3, colors.gold);
}

/** An arm from `shoulder` to a mitten at `hand`. */
function arm(ctx: Ctx, shoulder: Point, hand: Point) {
  line(ctx, shoulder, hand, colors.pine, 2.6);
  blob(ctx, hand.x, hand.y, 1.4, 1.2, colors.berry);
}

/** The elf at `time`, its head turned by `turn`, its hands on `stick` and over `button`, `press` from 0 to 1. */
export function player(
  ctx: Ctx,
  time: number,
  turn: number,
  stick: Point,
  button: Point,
  press: number,
) {
  const bob = Math.abs(Math.sin(time / 420)) * 0.7;
  body(ctx, bob, time);
  arm(ctx, { x: 43, y: 71 + bob }, stick);
  arm(ctx, { x: 55, y: 71 + bob }, { x: button.x, y: button.y - 1.4 + press * 0.9 });
  head(ctx, bob, turn, time);
}
