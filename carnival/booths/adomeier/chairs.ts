/**
 * The Adirondack chairs round the fishing holes, each painted its own colour
 * with a fan of back slats and wide arms, and a rod propped by its hole. The
 * visitor's chair has an angler in it, in a parka and a berry hat, holding
 * the rod over the hole with their stout beside them.
 */
import { glow, type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, pts } from './brushes';
import { CHAIR_COLOURS, CHAIRS, HOLES } from './layout';

const { colors } = theme;

/** Where hole `k`'s rod tip is, raised `lift` above where it rests. */
export function rodTip(k: number, lift: number, held: boolean): Point {
  const hole = HOLES.at(k) ?? { x: 0, y: 0 };
  return { x: hole.x + 0.4, y: hole.y - (held ? 8.5 : 6.5) - lift };
}

/** A chair's back: five slats fanned out, leaning back, lit on the left. */
function back(ctx: Ctx, at: Point, paint: string) {
  for (let n = 0; n < 5; n++) {
    const bx = at.x - 2.1 + n * 0.75;
    const by = at.y - 3.3 - n * 0.12;
    const tx = at.x - 3.1 + n * 1.05;
    const ty = at.y - 9.4 + Math.abs(n - 2) * 0.5;
    face(ctx, paint, pts(bx - 0.32, by, bx + 0.32, by, tx + 0.38, ty, tx - 0.38, ty + 0.2));
    if (n > 2)
      face(
        ctx,
        colors.shadow,
        pts(bx - 0.32, by, bx + 0.32, by, tx + 0.38, ty, tx - 0.38, ty + 0.2),
        0.25,
      );
  }
  line(ctx, { x: at.x - 3, y: at.y - 6.2 }, { x: at.x + 1.6, y: at.y - 6.6 }, paint, 0.45);
}

/** A chair's seat, legs and wide flat arms, in front of whoever sits in it. */
function seatAndArms(ctx: Ctx, at: Point, paint: string) {
  const { x, y } = at;
  for (const [lx, ly] of [
    [-1.8, -0.4],
    [2.2, 0.2],
    [0.2, 0.7],
  ] as const)
    line(ctx, { x: x + lx, y: y + ly }, { x: x + lx + 0.2, y: y + ly - 3 }, paint, 0.45);
  face(ctx, paint, pts(x - 2.2, y - 3.1, x + 1, y - 3.6, x + 2.5, y - 2.5, x - 0.7, y - 2));
  face(
    ctx,
    colors.shadow,
    pts(x - 0.7, y - 2, x + 2.5, y - 2.5, x + 2.5, y - 2.1, x - 0.7, y - 1.6),
    0.35,
  );
  face(ctx, paint, pts(x - 2.9, y - 4.7, x - 2.1, y - 5, x + 0.2, y - 3.5, x - 0.6, y - 3.2));
  face(ctx, paint, pts(x + 0.5, y - 5.4, x + 1.4, y - 5.6, x + 3.3, y - 3.9, x + 2.4, y - 3.6));
  face(
    ctx,
    colors.shadow,
    pts(x + 0.5, y - 5.4, x + 1.4, y - 5.6, x + 3.3, y - 3.9, x + 2.4, y - 3.6),
    0.3,
  );
}

/** The angler sitting in the chair at `at`: parka, scarf, berry hat, eyes on `look`, hands on the rod. */
function angler(ctx: Ctx, at: Point, look: Point | undefined, time: number) {
  const { x, y } = at;
  const breathe = Math.sin(time / 1100) * 0.15;
  blob(ctx, x - 0.4, y - 5.2 - breathe, 1.9, 2.3, colors.mountain);
  blob(ctx, x - 1, y - 5.6 - breathe, 0.8, 1.6, colors.hill, 0.5);
  face(
    ctx,
    colors.mountain,
    pts(x + 0.4, y - 3.4, x + 2.6, y - 3.1, x + 2.6, y - 2.2, x + 0.2, y - 2.5),
  );
  blob(ctx, x + 2.8, y - 2.2, 0.7, 0.45, colors.ink);
  const head = { x: x - 0.4, y: y - 8.2 - breathe };
  blob(ctx, head.x, head.y + 1.1, 1.5, 0.55, colors.berry);
  blob(ctx, head.x, head.y, 1.35, 1.35, colors.cream);
  blob(ctx, head.x + 0.75, head.y + 0.4, 0.35, 0.25, colors.horizon);
  const dx = look ? Math.max(-0.35, Math.min(0.35, (look.x - head.x) / 30)) : 0.25;
  const dy = look ? Math.max(-0.25, Math.min(0.25, (look.y - head.y) / 30)) : 0.1;
  for (const ex of [-0.2, 0.55])
    blob(ctx, head.x + ex + dx, head.y - 0.1 + dy, 0.18, 0.22, colors.ink);
  face(
    ctx,
    colors.berry,
    pts(head.x - 1.45, head.y - 0.4, head.x + 1.45, head.y - 0.4, head.x + 0.2, head.y - 2.9),
  );
  line(
    ctx,
    { x: head.x - 1.45, y: head.y - 0.45 },
    { x: head.x + 1.45, y: head.y - 0.45 },
    colors.snow,
    0.6,
  );
  blob(ctx, head.x + 0.2, head.y - 3, 0.5, 0.5, colors.snow);
}

/** A rod from `butt` to `tip` with its line down to the bobber at `bobber`, or no line once it is reeled in. */
function rod(ctx: Ctx, butt: Point, tip: Point, bobber: Point | undefined) {
  line(ctx, butt, tip, colors.cocoa, 0.35);
  line(
    ctx,
    { x: tip.x - (tip.x - butt.x) * 0.25, y: tip.y - (tip.y - butt.y) * 0.25 },
    tip,
    colors.gold,
    0.2,
  );
  if (bobber) line(ctx, tip, bobber, colors.snowLit, 0.12, 0.8);
}

/** How the visitor sits: in which chair, how high their rod is raised, and where they look. */
export interface Sitter {
  chair: number;
  lift: number;
  look?: Point | undefined;
}

/**
 * Chair `k`, its rod and whoever sits in it: the `sitter` when it is theirs,
 * glowing softly when `hovered`. `bobber` is where its line ends, if it is in the water.
 */
export function chair(
  ctx: Ctx,
  k: number,
  bobber: Point | undefined,
  hovered: boolean,
  sitter: Sitter | undefined,
  time: number,
) {
  const at = CHAIRS.at(k);
  const hole = HOLES.at(k);
  if (!at || !hole) return;
  const paint = CHAIR_COLOURS.at(k) ?? colors.berry;
  const held = sitter?.chair === k;
  if (hovered && !held) glow(ctx, at.x, at.y - 4, 6, 0.7);
  shadow(ctx, at.x + 0.8, at.y + 0.3, 6.5);
  back(ctx, at, paint);
  if (held) angler(ctx, at, sitter.look, time);
  seatAndArms(ctx, at, paint);
  const tip = rodTip(k, held ? sitter.lift : 0, held);
  const butt = held ? { x: at.x + 2.4, y: at.y - 3.6 } : { x: hole.x - 2.4, y: hole.y + 0.4 };
  rod(ctx, butt, tip, bobber);
  if (held) {
    blob(ctx, at.x + 2.3, at.y - 3.9, 0.55, 0.45, colors.cream);
  }
}
