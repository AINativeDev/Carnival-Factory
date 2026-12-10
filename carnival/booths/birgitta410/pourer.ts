/**
 * The elf on the gallery with the long-handled ladle: dipping it into the rum
 * barrel, swinging it out over the kettle, tipping it to pour a stream of rum
 * over the sugarloaf, and, after a miss, the splash on the gallery and the
 * elf's shrug.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line } from './brushes';
import { elf } from './elf';
import type { Ladle } from './ladle';
import { BARREL, LADLE, LOAF, POURER, SUGAR } from './layout';

const { colors } = theme;

/** Where the ladle's bowl is: in the barrel, over the kettle, or on its way between. */
export function bowlAt(ladle: Ladle): Point {
  const ease = ladle.over * ladle.over * (3 - 2 * ladle.over);
  const barrel = { x: BARREL.x, y: BARREL.y - BARREL.h - 0.6 + ladle.dip * 1.6 };
  const over = { x: SUGAR.x + ladle.offset * LADLE.reach, y: LADLE.y };
  return { x: barrel.x + (over.x - barrel.x) * ease, y: barrel.y + (over.y - barrel.y) * ease };
}

/**
 * The pouring elf and its ladle at `time`: `shrug` is how far through a shrug
 * it is after a miss, and `splash` how far the missed rum has splashed.
 */
export function pourer(
  ctx: Ctx,
  ladle: Ladle,
  look: Point | undefined,
  shrug: number | undefined,
  time: number,
) {
  const bowl = bowlAt(ladle);
  const up = shrug === undefined ? 0 : Math.sin(Math.PI * shrug);
  // The arm holding the ladle points along its handle, towards the bowl.
  const toward = Math.atan2(bowl.x - POURER.x - 1, bowl.y - POURER.y + 4.4);
  const hands = elf(ctx, POURER, {
    tunic: colors.pine,
    hat: colors.berry,
    scale: 0.95,
    look,
    left: 0.4 + up * 2.2,
    right: up > 0 ? 2.6 : toward,
    bob: Math.sin(time / 800) * 0.15 + up * 0.4,
  });
  const grip = shrug === undefined ? hands.right : { x: hands.right.x + 1, y: hands.right.y + 1 };
  // The handle runs from the elf's hands past the bowl's rim.
  line(ctx, grip, bowl, colors.cocoa, 0.75);
  line(ctx, { x: grip.x, y: grip.y - 0.25 }, { x: bowl.x, y: bowl.y - 0.25 }, colors.wood, 0.3);
  ctx.save();
  ctx.translate(bowl.x, bowl.y);
  ctx.rotate(ladle.tilt * 1.4);
  ctx.fillStyle = colors.slabShade;
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.3, 1.8, 0, 0, Math.PI);
  ctx.fill();
  blob(ctx, 0, 0, 2.3, 0.7, colors.slab);
  if (ladle.tilt < 0.5) blob(ctx, 0, 0.1, 1.8, 0.5, colors.gold, 0.8);
  ctx.restore();
}

/** The stream of rum from the tipped ladle down onto the sugarloaf, or beside it for a miss. */
export function rumStream(ctx: Ctx, ladle: Ladle, missed: boolean) {
  if (ladle.tilt < 0.25 || ladle.over < 1) return;
  const bowl = bowlAt(ladle);
  const lip = { x: bowl.x + 1.4, y: bowl.y + 0.6 };
  const end = { x: lip.x, y: missed ? 42 : SUGAR.y - LOAF + 1 };
  line(ctx, lip, end, colors.gold, 0.8 * ladle.tilt, 0.75);
  line(ctx, lip, end, colors.glow, 0.25 * ladle.tilt, 0.8);
}

/** The rum a miss splashed onto the gallery, `age` 0 to 1 through its splash, under the ladle's `offset`. */
export function rumSplash(ctx: Ctx, offset: number, age: number) {
  const x = SUGAR.x + offset * LADLE.reach + 1.4;
  const y = 42;
  blob(ctx, x, y + 0.6, 2.5 + age * 4, 0.9 + age * 1.2, colors.gold, 0.55 * (1 - age));
  for (let k = 0; k < 6; k++) {
    const a = Math.PI * (0.15 + (k / 5) * 0.7);
    const out = 1.5 + age * 5;
    const drop = { x: x - Math.cos(a) * out, y: y - Math.sin(a) * out * 1.2 + age * age * 6 };
    blob(ctx, drop.x, drop.y, 0.65, 0.65, colors.gold, 0.9 * (1 - age));
  }
}
