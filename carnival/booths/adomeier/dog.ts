/**
 * The friendly golden retriever resting on the snow by the cabin's door: it
 * breathes slowly, wags its tail now and then, and lifts its head and wags
 * harder when the pointer comes near.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, pts } from './brushes';
import { DOG } from './layout';

const { colors } = theme;

/** How near, in the drawing's units, the pointer must come for the dog to notice it. */
const NOTICE = 16;

/** How far the tail swings at `time`, -1 to 1: a few wags every few seconds, and steady wagging while noticed. */
export function wagOf(time: number, noticed: boolean): number {
  const burst = time % 5200 < 1600;
  if (!noticed && !burst) return 0.15 * Math.sin(time / 900);
  return Math.sin(time / 110);
}

/** Whether the pointer at `look` is near enough to the dog for it to notice. */
export function notices(look: Point | undefined): boolean {
  return look !== undefined && Math.hypot(look.x - DOG.x, look.y - DOG.y) < NOTICE;
}

/** The dog, lying with its head towards the lake, turned towards `look` when it notices it. */
export function dog(ctx: Ctx, look: Point | undefined, time: number) {
  const { x, y } = DOG;
  const noticed = notices(look);
  const breathe = Math.sin(time / 1000) * 0.12;
  shadow(ctx, x + 0.5, y + 1, 10);
  const wag = wagOf(time, noticed);
  const tailBase = { x: x + 3.6, y: y - 0.6 };
  const tailTip = { x: tailBase.x + 2.6, y: tailBase.y - 1 - wag * 1.4 };
  line(ctx, tailBase, tailTip, colors.gingerbread, 0.9);
  line(ctx, tailBase, { x: tailTip.x - 0.3, y: tailTip.y + 0.2 }, colors.gold, 0.5);
  blob(ctx, x, y - 1 - breathe, 4.2, 1.9 + breathe, colors.gold);
  blob(ctx, x + 0.8, y - 0.4, 3.4, 1.1, colors.gingerbread, 0.55);
  blob(ctx, x + 2.6, y - 0.4, 1.4, 1, colors.gingerbread);
  for (const px of [-4.6, -3.3]) blob(ctx, x + px, y + 0.5, 1.2, 0.5, colors.gold);
  const lift = noticed ? 1 : 0;
  const tilt = look && noticed ? Math.max(-0.6, Math.min(0.6, (look.x - x) / 12)) : 0;
  const head = { x: x - 3.4 + tilt * 0.5, y: y - 2.6 - lift - breathe };
  blob(ctx, head.x, head.y, 1.6, 1.4, colors.gold);
  face(
    ctx,
    colors.gold,
    pts(
      head.x - 0.6,
      head.y - 0.3,
      head.x - 3,
      head.y + 0.4,
      head.x - 2.8,
      head.y + 1.2,
      head.x - 0.4,
      head.y + 1,
    ),
  );
  blob(ctx, head.x - 2.9, head.y + 0.55, 0.45, 0.35, colors.ink);
  blob(ctx, head.x + 0.7, head.y + 0.5, 0.8, 1.4, colors.gingerbread, 1, 0.3 + tilt * 0.2);
  const eye = noticed ? 0.22 : 0.07;
  blob(ctx, head.x - 0.6 + tilt * 0.2, head.y - 0.4, 0.2, eye, colors.ink);
  // A red collar with a little gold tag.
  line(
    ctx,
    { x: head.x + 0.4, y: head.y + 1.1 },
    { x: head.x + 1.2, y: head.y + 1.6 },
    colors.berry,
    0.5,
  );
  blob(ctx, head.x + 0.7, head.y + 1.8, 0.3, 0.3, colors.gold);
}
