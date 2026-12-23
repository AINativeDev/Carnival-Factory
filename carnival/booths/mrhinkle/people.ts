/**
 * Drawing the crowd: people in coats, scarves and bobble hats and little
 * robots with glowing visors, each holding a mug of cocoa that steams, their
 * arms thrown up when the rocket lifts off and one of them waving back at the
 * pointer.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, disc, face, line, pts } from './brushes';
import { armsUp, CROWD, noticing, type Onlooker } from './crowd';

const { colors } = theme;

/** A mug of cocoa held at (x, y), with a curl of steam rising from it. */
function mug(ctx: Ctx, x: number, y: number, time: number, n: number) {
  face(
    ctx,
    colors.cream,
    pts(x - 0.8, y - 0.9, x + 0.8, y - 0.9, x + 0.7, y + 0.8, x - 0.7, y + 0.8),
  );
  blob(ctx, x, y - 0.9, 0.8, 0.3, colors.cocoa);
  const rise = (time / 1_400 + n * 0.37) % 1;
  disc(
    ctx,
    x + Math.sin(rise * 6 + n) * 0.5,
    y - 1.6 - rise * 3,
    0.45 + rise * 0.4,
    colors.snow,
    0.5 * (1 - rise),
  );
}

/** An arm from the shoulder at (x, y), `reach` long, at `angle` (0 hangs down, PI points up). */
function arm(ctx: Ctx, x: number, y: number, angle: number, colour: string) {
  const hand = { x: x + Math.sin(angle) * 3, y: y + Math.cos(angle) * 3 };
  line(ctx, { x, y }, hand, colour, 1.1);
  return hand;
}

/** A person's head: their face, a bobble hat with its bobble, and two dots of eyes and a smile. */
function head(ctx: Ctx, onlooker: Onlooker, x: number, y: number) {
  disc(ctx, x, y, 1.7, onlooker.skin);
  face(
    ctx,
    onlooker.hat,
    pts(x - 1.9, y - 0.4, x - 1.4, y - 1.9, x, y - 2.6, x + 1.4, y - 1.9, x + 1.9, y - 0.4),
  );
  disc(ctx, x, y - 2.9, 0.75, colors.snow);
  disc(ctx, x - 0.6, y + 0.3, 0.22, colors.ink);
  disc(ctx, x + 0.6, y + 0.3, 0.22, colors.ink);
  line(ctx, { x: x - 0.5, y: y + 1 }, { x: x + 0.5, y: y + 1 }, colors.ink, 0.25, 0.7);
}

/** A little robot's head: a box with an ice-blue visor and an antenna tipped with a warm bulb. */
function robotHead(ctx: Ctx, x: number, y: number, time: number, n: number) {
  line(ctx, { x, y: y - 1.5 }, { x, y: y - 3.4 }, colors.ink, 0.3);
  disc(ctx, x, y - 3.6, 0.6, colors.lantern, 0.8 + 0.2 * Math.sin(time / 600 + n));
  face(
    ctx,
    colors.slab,
    pts(x - 1.9, y - 1.6, x + 1.9, y - 1.6, x + 1.9, y + 1.5, x - 1.9, y + 1.5),
  );
  face(
    ctx,
    colors.slabShade,
    pts(x + 1.2, y - 1.6, x + 1.9, y - 1.6, x + 1.9, y + 1.5, x + 1.2, y + 1.5),
  );
  face(
    ctx,
    colors.night,
    pts(x - 1.4, y - 0.7, x + 1.4, y - 0.7, x + 1.4, y + 0.6, x - 1.4, y + 0.6),
  );
  disc(ctx, x - 0.6, y, 0.3, colors.ice);
  disc(ctx, x + 0.6, y, 0.3, colors.ice);
}

/** One onlooker standing with their feet at their spot, cheering as much as `up` says, waving when `waving`. */
function onlookerAt(
  ctx: Ctx,
  onlooker: Onlooker,
  n: number,
  up: number,
  waving: boolean,
  time: number,
) {
  const { x, y } = onlooker;
  const bob = Math.sin(time / 700 + n * 1.3) * 0.25 - up * 0.6;
  shadow(ctx, x, y, 5);
  line(ctx, { x: x - 0.8, y: y - 2.6 }, { x: x - 0.8, y: y - 0.2 }, colors.ink, 1);
  line(ctx, { x: x + 0.8, y: y - 2.6 }, { x: x + 0.8, y: y - 0.2 }, colors.ink, 1);
  const top = y - 7.6 + bob;
  face(ctx, onlooker.coat, pts(x - 1.6, top, x + 1.6, top, x + 2.3, y - 2.2, x - 2.3, y - 2.2));
  face(ctx, colors.shadow, pts(x + 0.6, top, x + 1.6, top, x + 2.3, y - 2.2, x + 1, y - 2.2), 0.25);
  const sleeve = onlooker.robot ? colors.slabShade : onlooker.coat;
  const wave = waving ? Math.PI * 0.78 + Math.sin(time / 140) * 0.35 : 0;
  const left = arm(ctx, x - 1.8, top + 0.8, -0.5 - up * 2.2, sleeve);
  const right = arm(ctx, x + 1.8, top + 0.8, waving ? wave : 0.5 + up * 2.2, sleeve);
  disc(ctx, right.x, right.y, 0.6, onlooker.skin);
  mug(ctx, left.x, left.y - 0.3, time, n);
  face(
    ctx,
    onlooker.scarf,
    pts(x - 1.8, top - 0.4, x + 1.8, top - 0.4, x + 1.7, top + 0.8, x - 1.7, top + 0.8),
  );
  face(
    ctx,
    onlooker.scarf,
    pts(
      x + 0.5,
      top + 0.6,
      x + 1.4,
      top + 0.6,
      x + 1.6 + Math.sin(time / 900 + n) * 0.3,
      top + 3.4,
      x + 0.6,
      top + 3.2,
    ),
  );
  if (onlooker.robot) robotHead(ctx, x, top - 2, time, n);
  else head(ctx, onlooker, x, top - 2);
}

/** The whole crowd, cheering together with `cheer` and one waving back at the pointer at `look`. */
export function crowd(
  ctx: Ctx,
  cheer: number,
  look: { x: number; y: number } | undefined,
  time: number,
) {
  const waving = noticing(look);
  CROWD.forEach((onlooker, n) => {
    onlookerAt(ctx, onlooker, n, armsUp(cheer, n), n === waving, time);
  });
}
