/**
 * An elf of the market, as the pourer on the gallery and the queue at the
 * counter are drawn: felt boots, a belted tunic, pointed ears and a pointed hat
 * with a snowy bobble, eyes that turn to the pointer, and two arms posed as
 * the moment needs.
 */
import type { Point } from '../../../src/northpole/diorama';
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line } from './brushes';

const { colors } = theme;

/** How an elf looks and stands: its colours, size, where it looks, and its arms' angles (0 hangs down, PI points up). */
export interface Pose {
  tunic: string;
  hat: string;
  scale: number;
  look?: Point | undefined;
  left: number;
  right: number;
  /** A slow bob, so an elf standing still still breathes. */
  bob: number;
}

/** Both of an elf's hands, where they end up. */
export interface Hands {
  left: Point;
  right: Point;
}

/** Where one arm from the shoulder at `from`, at `angle`, puts its hand. */
function reach(from: Point, angle: number, length: number): Point {
  return { x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length };
}

/** An elf standing with its feet at `at`, in `pose`; returns where its hands are. */
export function elf(ctx: Ctx, at: Point, pose: Pose): Hands {
  const s = pose.scale;
  const y = at.y - pose.bob * s;
  const u = (dx: number, dy: number) => ({ x: at.x + dx * s, y: y - dy * s });
  shadow(ctx, at.x + s, at.y, 5 * s);
  // Boots and legs.
  for (const side of [-1, 1]) {
    const foot = u(side * 0.9, 0.3);
    blob(ctx, foot.x + side * 0.3 * s, foot.y, 0.9 * s, 0.5 * s, colors.cocoa);
    line(ctx, u(side * 0.8, 0.5), u(side * 0.8, 2.2), colors.ink, 0.9 * s);
  }
  // The tunic, lit on its left, with a belt and a gold buckle.
  const tunic = [u(-2.1, 2), u(-1.3, 6.2), u(1.3, 6.2), u(2.1, 2)];
  face(ctx, pose.tunic, tunic);
  face(ctx, colors.shadow, [u(0.5, 2), u(0.7, 6.2), u(1.3, 6.2), u(2.1, 2)], 0.3);
  face(ctx, colors.cocoa, [u(-1.85, 3.3), u(1.85, 3.3), u(1.8, 3.9), u(-1.8, 3.9)]);
  const buckle = u(0, 3.6);
  blob(ctx, buckle.x, buckle.y, 0.45 * s, 0.35 * s, colors.gold);
  // The arms, and a snowy cuff at each hand.
  const shoulderL = u(-1.3, 5.8);
  const shoulderR = u(1.3, 5.8);
  const hands = {
    left: reach(shoulderL, -pose.left, 2.6 * s),
    right: reach(shoulderR, pose.right, 2.6 * s),
  };
  line(ctx, shoulderL, hands.left, pose.tunic, 1 * s);
  line(ctx, shoulderR, hands.right, pose.tunic, 1 * s);
  blob(ctx, hands.left.x, hands.left.y, 0.5 * s, 0.5 * s, colors.horizon);
  blob(ctx, hands.right.x, hands.right.y, 0.5 * s, 0.5 * s, colors.horizon);
  // The head, its ears, and eyes turned towards the pointer.
  const head = u(0, 7.6);
  face(ctx, colors.horizon, [u(-1.5, 7.9), u(-2.5, 8.7), u(-1.4, 7.2)]);
  face(ctx, colors.horizon, [u(1.5, 7.9), u(2.5, 8.7), u(1.4, 7.2)]);
  blob(ctx, head.x, head.y, 1.6 * s, 1.6 * s, colors.horizon);
  const gaze = pose.look ? Math.max(-1, Math.min(1, (pose.look.x - at.x) / 25)) * 0.45 * s : 0;
  const lift = pose.look ? Math.max(-1, Math.min(1, (pose.look.y - head.y) / 25)) * 0.3 * s : 0;
  for (const side of [-0.6, 0.6])
    blob(ctx, head.x + side * s + gaze, head.y + lift, 0.24 * s, 0.28 * s, colors.ink);
  blob(ctx, head.x - 1 * s, head.y + 0.7 * s, 0.4 * s, 0.25 * s, colors.berry, 0.35);
  blob(ctx, head.x + 1 * s, head.y + 0.7 * s, 0.4 * s, 0.25 * s, colors.berry, 0.35);
  line(ctx, u(-0.4, 6.9), u(0.4, 6.9), colors.ink, 0.22 * s, 0.7);
  // The hat, its brim and its bobble.
  face(ctx, pose.hat, [u(-1.8, 8.4), u(-0.4, 11.8), u(1.6, 12.6), u(1.8, 8.4)]);
  const brim = u(0, 8.4);
  blob(ctx, brim.x, brim.y, 1.9 * s, 0.55 * s, colors.snow);
  const bobble = u(1.6, 12.6);
  blob(ctx, bobble.x, bobble.y, 0.6 * s, 0.6 * s, colors.snow);
  return hands;
}
