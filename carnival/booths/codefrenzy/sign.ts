/**
 * The station's name over the cabin, lit like everything else at the North
 * Pole: a wooden board on two posts with a gold star on top, and the strings
 * of Christmas lights it and the cabin hang along their edges.
 */
import { type Point, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, face, lettering, star } from './brushes';

const { colors } = theme;

/** The bulbs' colours, warm and bright, in turn along each string. */
export const BULBS = [colors.berry, colors.gold, colors.mint, colors.lantern, colors.violet];

/** `count` points from `from` to `to`, sagging `sag` in the middle, where the bulbs hang. */
export function swag(from: Point, to: Point, count: number, sag: number): Point[] {
  return Array.from({ length: count }, (_, k) => {
    const t = k / (count - 1);
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * sag,
    };
  });
}

/** The station's name on a wooden board standing over the ridge, with a gold star on top. */
export function nameBoard(ctx: Ctx, time: number) {
  face(ctx, colors.cocoa, [
    { x: 38.4, y: 14 },
    { x: 39.8, y: 14 },
    { x: 39.8, y: 17.5 },
    { x: 38.4, y: 17.5 },
  ]);
  face(ctx, colors.cocoa, [
    { x: 55.6, y: 14 },
    { x: 57, y: 14 },
    { x: 57, y: 26 },
    { x: 55.6, y: 26 },
  ]);
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.roundRect(24, 4.5, 52, 12, 2.4);
  ctx.fill();
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(25.2, 5.7, 49.6, 9.6, 1.8);
  ctx.fill();
  lettering(
    ctx,
    'Mulled Wine Station',
    { x: 50, y: 10.7 },
    0.27,
    signFont('rounded', 26),
    colors.lantern,
    46,
  );
  stringLights(ctx, swag({ x: 24.5, y: 15.8 }, { x: 75.5, y: 15.8 }, 11, 1.6), BULBS, time);
  star(ctx, 50, 3.2, 2.6, colors.gold, Math.sin(time / 2_000) * 0.15);
}
