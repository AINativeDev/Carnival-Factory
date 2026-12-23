/**
 * The corner of the arcade on the right: a second, dimmer cabinet with
 * "INSERT COIN" glowing on its screen and a snowflake drifting down it, and a
 * penguin in front, watching the game, who hops and waves its flippers when
 * the uppercut cracks the ice and looks round at the pointer.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, pts, rect } from './brushes';
import { hum } from './room';

const { colors } = theme;

/** The dim cabinet at the right, half out of the picture. */
export function secondCabinet(ctx: Ctx, time: number) {
  shadow(ctx, 90, 92.5, 24);
  face(ctx, colors.ink, pts(76, 40, 79, 38, 79, 90, 76, 92));
  rect(ctx, 79, 38, 22, 54, colors.surface);
  rect(ctx, 79, 38, 22, 6, colors.cocoa);
  lettering(ctx, 'SNOW BLAST', { x: 90, y: 41 }, 0.1, signFont('slab', 26), colors.berry, 18);
  rect(ctx, 80.5, 46, 18, 14, colors.ink);
  rect(ctx, 81.5, 47, 16, 12, colors.night);
  const strength = hum(time, 3);
  lettering(ctx, 'INSERT', { x: 89.5, y: 51 }, 0.08, signFont('slab', 22), colors.mint, 14);
  ctx.globalAlpha = strength;
  lettering(ctx, 'COIN', { x: 89.5, y: 54 }, 0.08, signFont('slab', 22), colors.mint, 14);
  ctx.globalAlpha = 1;
  const drift = (time / 3_000) % 1;
  rect(ctx, 84 + Math.sin(time / 500) * 0.8, 47.5 + drift * 10, 0.8, 0.8, colors.snow, 1 - drift);
  face(ctx, colors.mountain, pts(78.5, 61, 101, 61, 101, 64, 77, 64));
  blob(ctx, 89.5, 53, 12, 9, colors.mint, 0.05 * strength);
}

/** The penguin watching, at `time`, hopping by `cheer` from 0 to 1 and looking towards `look`. */
export function penguin(ctx: Ctx, time: number, cheer: number, look: Point | undefined) {
  const hop = cheer * 2.4;
  const x = 86;
  const y = 89 - hop + Math.sin(time / 700) * 0.3;
  shadow(ctx, x, 95.4, 9 - hop);
  const flap = 0.4 + cheer * 1.2;
  face(ctx, colors.ink, pts(x - 3.2, y - 2, x - 5.2 - flap, y + 1 - flap * 2, x - 3, y + 2));
  face(ctx, colors.ink, pts(x + 3.2, y - 2, x + 5.2 + flap, y + 1 - flap * 2, x + 3, y + 2));
  blob(ctx, x, y, 3.6, 5.4, colors.ink);
  blob(ctx, x + 0.3, y + 1, 2.4, 4, colors.cream);
  blob(ctx, x - 1.4, 95, 1.2, 0.6, colors.gold);
  blob(ctx, x + 1.6, 95, 1.2, 0.6, colors.gold);
  const head = { x, y: y - 6.6 };
  blob(ctx, head.x, head.y, 2.9, 2.7, colors.ink);
  const gaze = look ? Math.max(-1, Math.min(1, (look.x - x) / 20)) : -0.8;
  for (const side of [-1, 1]) {
    blob(ctx, head.x + side * 1.1 + gaze * 0.5, head.y - 0.3, 0.7, 0.75, colors.cream);
    blob(ctx, head.x + side * 1.1 + gaze * 0.8, head.y - 0.3, 0.32, 0.36, colors.ink);
  }
  face(
    ctx,
    colors.gold,
    pts(
      head.x - 0.9 + gaze,
      head.y + 0.7,
      head.x + 0.9 + gaze,
      head.y + 0.7,
      head.x + gaze * 1.8,
      head.y + 2,
    ),
  );
}
