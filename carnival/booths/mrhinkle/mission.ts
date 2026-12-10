/**
 * The two corners of the pad: mission control, a snowman in headphones at a
 * folding desk with a big lever he pulls at liftoff, and the workbench, where
 * someone taps away at a little robot that stands up and waves each time the
 * rocket comes home.
 */
import { box, glow, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, line, pts } from './brushes';

const { colors } = theme;

/** How far the lever is pulled, 0 back to 1 forward, `since` ms after liftoff: thrown just before, eased back after. */
export function leverPull(since: number): number {
  if (since < -400 || since > 2_000) return 0;
  if (since < 0) return (since + 400) / 400;
  return Math.max(0, 1 - Math.max(0, since - 1_200) / 800);
}

/** The snowman at mission control: three snowballs, a carrot nose, coal eyes and big headphones. */
function snowman(ctx: Ctx, x: number, y: number, time: number, pull: number) {
  shadow(ctx, x, y, 7);
  disc(ctx, x, y - 2.8, 3.2, colors.snow);
  disc(ctx, x + 1, y - 2.4, 2.4, colors.snowShade, 0.5);
  disc(ctx, x, y - 7, 2.4, colors.snow);
  const nod = Math.sin(time / 900) * 0.3;
  const hx = x + nod;
  const hy = y - 10.4;
  disc(ctx, hx, hy, 1.9, colors.snowLit);
  disc(ctx, hx - 0.6, hy - 0.3, 0.25, colors.ink);
  disc(ctx, hx + 0.6, hy - 0.3, 0.25, colors.ink);
  face(ctx, colors.gingerbread, pts(hx, hy + 0.2, hx + 2, hy + 0.6, hx, hy + 0.8));
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(hx, hy, 2.2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  disc(ctx, hx - 2.1, hy + 0.2, 0.8, colors.berry);
  disc(ctx, hx + 2.1, hy + 0.2, 0.8, colors.berry);
  line(ctx, { x: hx - 2.1, y: hy + 0.6 }, { x: hx - 0.6, y: hy + 1.6 }, colors.ink, 0.25);
  line(ctx, { x: x + 2, y: y - 7.3 }, { x: x + 4.4, y: y - 8.6 + pull * 2.4 }, colors.wood, 0.5);
  disc(ctx, x, y - 6.6, 0.3, colors.ink);
  disc(ctx, x, y - 5, 0.3, colors.ink);
}

/** The folding desk with its little glowing screen and the big lever on its corner. */
function desk(ctx: Ctx, pull: number, time: number) {
  box(ctx, -14, 19, 5, 3, 3, colors.gingerbread, colors.wood, colors.cocoa);
  face(ctx, colors.night, pts(15, 66.6, 18.4, 68.3, 18.4, 65.1, 15, 63.4));
  face(
    ctx,
    colors.ice,
    pts(15.4, 66.2, 18, 67.5, 18, 65.4, 15.4, 64.1),
    0.65 + 0.15 * Math.sin(time / 700),
  );
  const pivot = { x: 21.3, y: 67.6 };
  const angle = -0.6 + pull * 1.3;
  const knob = { x: pivot.x + Math.sin(angle) * 4.5, y: pivot.y - Math.cos(angle) * 4.5 };
  line(ctx, pivot, knob, colors.slabShade, 0.7);
  disc(ctx, knob.x, knob.y, 1.1, colors.berry);
  disc(ctx, knob.x - 0.3, knob.y - 0.3, 0.35, colors.snowLit, 0.8);
}

/** Mission control on the left of the pad, its lever pulled as `since` (ms after liftoff) says. */
export function missionControl(ctx: Ctx, since: number, time: number) {
  const pull = leverPull(since);
  snowman(ctx, 11.5, 66.5, time, pull);
  desk(ctx, pull, time);
}

/** The little robot being built: lying on the bench, or standing and waving as much as `standing` says. */
function littleRobot(ctx: Ctx, x: number, y: number, standing: number, time: number) {
  const lift = standing * 3;
  const top = y - 1.6 - lift;
  line(ctx, { x: x - 0.6, y }, { x: x - 0.6, y: y - lift }, colors.slabShade, 0.6);
  line(ctx, { x: x + 0.6, y }, { x: x + 0.6, y: y - lift }, colors.slabShade, 0.6);
  face(
    ctx,
    colors.ice,
    pts(x - 1.3, top - 1.6, x + 1.3, top - 1.6, x + 1.3, top + 1.6, x - 1.3, top + 1.6),
  );
  face(
    ctx,
    colors.slab,
    pts(x - 1.1, top - 4.2, x + 1.1, top - 4.2, x + 1.1, top - 2, x - 1.1, top - 2),
  );
  disc(ctx, x - 0.45, top - 3.1, 0.3, standing > 0.5 ? colors.lantern : colors.ink);
  disc(ctx, x + 0.45, top - 3.1, 0.3, standing > 0.5 ? colors.lantern : colors.ink);
  const wave = standing * (2.4 + Math.sin(time / 130) * 0.4);
  line(
    ctx,
    { x: x + 1.3, y: top - 1 },
    { x: x + 1.3 + Math.sin(wave) * 2.2, y: top - 1 + Math.cos(wave) * 2.2 },
    colors.slabShade,
    0.55,
  );
  line(ctx, { x: x - 1.3, y: top - 1 }, { x: x - 2.2, y: top + 0.8 }, colors.slabShade, 0.55);
  if (standing > 0.5) glow(ctx, x, top - 3, 3, standing);
}

/** The workbench on the right of the pad, its builder tapping away and the little robot as `standing` says. */
export function workbench(ctx: Ctx, standing: number, time: number) {
  const builder = { x: 88, y: 63.5 };
  shadow(ctx, builder.x, builder.y, 5);
  line(
    ctx,
    { x: builder.x - 0.7, y: builder.y - 2.4 },
    { x: builder.x - 0.7, y: builder.y },
    colors.ink,
    1,
  );
  line(
    ctx,
    { x: builder.x + 0.7, y: builder.y - 2.4 },
    { x: builder.x + 0.7, y: builder.y },
    colors.ink,
    1,
  );
  face(
    ctx,
    colors.pine,
    pts(
      builder.x - 1.6,
      builder.y - 7.4,
      builder.x + 1.6,
      builder.y - 7.4,
      builder.x + 2.2,
      builder.y - 2.2,
      builder.x - 2.2,
      builder.y - 2.2,
    ),
  );
  face(
    ctx,
    colors.gold,
    pts(
      builder.x - 1.8,
      builder.y - 7.8,
      builder.x + 1.8,
      builder.y - 7.8,
      builder.x + 1.7,
      builder.y - 6.7,
      builder.x - 1.7,
      builder.y - 6.7,
    ),
  );
  disc(ctx, builder.x, builder.y - 9.4, 1.7, colors.horizon);
  face(
    ctx,
    colors.berry,
    pts(
      builder.x - 1.9,
      builder.y - 9.8,
      builder.x - 1.3,
      builder.y - 11.3,
      builder.x + 1.3,
      builder.y - 11.3,
      builder.x + 1.9,
      builder.y - 9.8,
    ),
  );
  disc(ctx, builder.x, builder.y - 11.6, 0.7, colors.snow);
  disc(ctx, builder.x - 0.6, builder.y - 9.3, 0.22, colors.ink);
  disc(ctx, builder.x + 0.5, builder.y - 9.3, 0.22, colors.ink);
  box(ctx, 13.5, -14.5, 6, 3.5, 3, colors.gingerbread, colors.wood, colors.cocoa);
  const tap = standing > 0 ? 0 : Math.max(0, Math.sin(time / 260));
  const hand = { x: builder.x - 3.6, y: builder.y - 6.4 + tap * 1.4 };
  line(ctx, { x: builder.x - 1.6, y: builder.y - 6.6 }, hand, colors.pine, 1);
  line(ctx, hand, { x: hand.x - 0.6, y: hand.y - 1.6 }, colors.wood, 0.4);
  face(
    ctx,
    colors.slabShade,
    pts(
      hand.x - 1.6,
      hand.y - 2.2,
      hand.x + 0.4,
      hand.y - 1.6,
      hand.x + 0.2,
      hand.y - 1,
      hand.x - 1.6,
      hand.y - 1.6,
    ),
  );
  littleRobot(ctx, 81, 64.6, standing, time);
}
