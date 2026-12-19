/**
 * The guests round the fire, each sitting on a log facing the visitor, and
 * what every one of them shares: eyes that turn to the pointer, a slow bob as
 * they breathe, and arms with a hand free to hold a stick or raise a mug.
 * Here are the elf and the person in a bobble hat; the animals are in animals.ts.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line } from './brushes';

const { colors } = theme;

/** How a guest sits: its log, its size, its slow bob, where it looks, where its right hand is and how hard it cheers. */
export interface Sitter {
  at: Point;
  scale: number;
  bob: number;
  look?: Point | undefined;
  /** Where the right hand reaches, such as to the end of a stick; resting on the knee when left out. */
  hand?: Point | undefined;
  /** From 0 to 1: both arms up with a mug in each paw. */
  cheer: number;
}

/** The log a guest sits on: lying across, lit along its top, its cut ends showing. */
export function seatLog(ctx: Ctx, at: Point, scale: number) {
  shadow(ctx, at.x + 1, at.y + 0.6, 9 * scale);
  line(
    ctx,
    { x: at.x - 3.6 * scale, y: at.y },
    { x: at.x + 3.6 * scale, y: at.y },
    colors.cocoa,
    2.4 * scale,
  );
  line(
    ctx,
    { x: at.x - 3.4 * scale, y: at.y - 0.7 * scale },
    { x: at.x + 3.4 * scale, y: at.y - 0.7 * scale },
    colors.wood,
    0.8 * scale,
  );
  blob(ctx, at.x - 3.8 * scale, at.y, 0.9 * scale, 1.2 * scale, colors.gingerbread);
}

/** A point on a guest, `dx` across and `dy` up from its log, scaled, bobbing. */
export function on(s: Sitter, dx: number, dy: number): Point {
  return { x: s.at.x + dx * s.scale, y: s.at.y - (dy + s.bob) * s.scale };
}

/** Two eyes either side of `head`, `apart` from its middle, turned towards where the guest looks. */
export function eyes(ctx: Ctx, s: Sitter, head: Point, apart: number) {
  const k = s.scale;
  const gaze = s.look ? Math.max(-1, Math.min(1, (s.look.x - head.x) / 25)) * 0.35 * k : 0;
  const lift = s.look ? Math.max(-1, Math.min(1, (s.look.y - head.y) / 25)) * 0.25 * k : 0;
  for (const side of [-apart, apart])
    blob(ctx, head.x + side * k + gaze, head.y + lift, 0.26 * k, 0.3 * k, colors.ink);
}

/** Where both hands are: resting, reaching to `hand`, or raised as the guest cheers. */
function hands(s: Sitter, reach: number): { left: Point; right: Point } {
  const rest = { left: on(s, -2.4, 3), right: on(s, 2.4, 3) };
  const up = { left: on(s, -3.6, 10.5), right: on(s, 3.6, 10.5) };
  const mix = (a: Point, b: Point) => ({
    x: a.x + (b.x - a.x) * s.cheer,
    y: a.y + (b.y - a.y) * s.cheer,
  });
  return {
    left: mix(rest.left, up.left),
    right:
      s.hand && s.cheer < 0.1
        ? s.hand
        : mix({ x: rest.right.x + reach, y: rest.right.y }, up.right),
  };
}

/** Both arms from the shoulders out to the hands in `colour`, with a mug of cocoa in each raised paw. */
export function arms(ctx: Ctx, s: Sitter, colour: string, paw: string, width = 1.1, reach = 0) {
  const { left, right } = hands(s, reach);
  for (const [shoulder, hand] of [
    [on(s, -2, 6.4), left],
    [on(s, 2, 6.4), right],
  ] as const) {
    line(ctx, shoulder, hand, colour, width * s.scale);
    blob(ctx, hand.x, hand.y, 0.6 * s.scale, 0.6 * s.scale, paw);
    if (s.cheer > 0.3) mug(ctx, { x: hand.x, y: hand.y - 0.8 * s.scale }, s.scale);
  }
}

/** A mug of cocoa, a little cream on top. */
export function mug(ctx: Ctx, at: Point, scale: number) {
  face(ctx, colors.berry, [
    { x: at.x - 0.9 * scale, y: at.y },
    { x: at.x + 0.9 * scale, y: at.y },
    { x: at.x + 0.8 * scale, y: at.y - 1.8 * scale },
    { x: at.x - 0.8 * scale, y: at.y - 1.8 * scale },
  ]);
  blob(ctx, at.x, at.y - 1.8 * scale, 0.8 * scale, 0.35 * scale, colors.cream);
}

/** A person in winter clothes: a padded coat, a gold scarf, mittens and a bobble hat. */
export function human(ctx: Ctx, s: Sitter) {
  const k = s.scale;
  for (const side of [-1, 1])
    blob(ctx, s.at.x + side * 1.3 * k, s.at.y + 0.4 * k, 1.1 * k, 0.6 * k, colors.cocoa);
  face(ctx, colors.violet, [on(s, -2.6, 0.6), on(s, -2, 7), on(s, 2, 7), on(s, 2.6, 0.6)]);
  face(ctx, colors.shadow, [on(s, 0.6, 0.6), on(s, 0.8, 7), on(s, 2, 7), on(s, 2.6, 0.6)], 0.3);
  arms(ctx, s, colors.violet, colors.mint, 1.3);
  face(ctx, colors.gold, [on(s, -2, 7.5), on(s, 2, 7.5), on(s, 1.8, 6.4), on(s, -1.8, 6.4)]);
  const head = on(s, 0, 9);
  blob(ctx, head.x, head.y, 1.7 * k, 1.8 * k, colors.horizon);
  face(ctx, colors.mint, [on(s, -1.9, 9.6), on(s, -1.2, 11.6), on(s, 1.2, 11.6), on(s, 1.9, 9.6)]);
  blob(ctx, head.x, head.y - 3 * k, 0.8 * k, 0.8 * k, colors.snow);
  eyes(ctx, s, head, 0.6);
  blob(ctx, head.x, head.y + 1 * k, 0.6 * k, 0.3 * k, colors.berry, 0.4);
}

/** An elf in a green tunic and a pointed berry hat with a snowy bobble. */
export function elf(ctx: Ctx, s: Sitter) {
  const k = s.scale;
  face(ctx, colors.pine, [on(s, -2.2, 0.5), on(s, -1.6, 6.5), on(s, 1.6, 6.5), on(s, 2.2, 0.5)]);
  face(ctx, colors.cocoa, [on(s, -2, 2.4), on(s, 2, 2.4), on(s, 2, 3), on(s, -2, 3)]);
  arms(ctx, s, colors.pine, colors.horizon, 1);
  const head = on(s, 0, 8.2);
  for (const side of [-1, 1])
    face(ctx, colors.horizon, [
      on(s, side * 1.4, 8.6),
      on(s, side * 2.6, 9.4),
      on(s, side * 1.3, 7.8),
    ]);
  blob(ctx, head.x, head.y, 1.6 * k, 1.6 * k, colors.horizon);
  face(ctx, colors.berry, [on(s, -1.7, 9.1), on(s, -0.2, 12.4), on(s, 1.8, 13), on(s, 1.7, 9.1)]);
  blob(ctx, on(s, 1.8, 13).x, on(s, 1.8, 13).y, 0.6 * k, 0.6 * k, colors.snow);
  eyes(ctx, s, head, 0.55);
}
