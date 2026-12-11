/**
 * The guests in their places round the fire, doing what they do: the fox
 * toasting its marshmallow, the person in the bobble hat poking the fire, the
 * polar bear with its mug, and, when a tap calls for it, everyone cheering or
 * the penguin on the right tumbling off its log and hopping back up.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line, towards } from './brushes';
import { bear, fox, penguin } from './animals';
import { elf, human, mug, seatLog, type Sitter } from './characters';
import { pokeSparks } from './fire';
import { FIRE, SEATS } from './layout';
import { poke, roast, toasted } from './routines';

const { colors } = theme;

/** What the guests are up to at a moment: where the pointer is, how hard they cheer, and the penguin's tumble. */
export interface Mood {
  time: number;
  look?: Point | undefined;
  cheer: { bounce: number; bubble: number };
  tumble: { tilt: number; hop: number };
}

/** A guest sitting at `at`, breathing at its own pace, bouncing when everyone cheers. */
function sitter(
  mood: Mood,
  at: Point,
  scale: number,
  phase: number,
  extra: Partial<Sitter> = {},
): Sitter {
  const bob = 0.25 * Math.sin(mood.time / 1_300 + phase) + mood.cheer.bounce * 1.6;
  return { at, scale, bob, look: mood.look, cheer: mood.cheer.bubble, ...extra };
}

/** The fox's stick out over the fire, with its marshmallow toasting on the end until it is eaten. */
function marshmallow(ctx: Ctx, mood: Mood): Point {
  const { reach, toast, held } = roast(mood.time);
  const hand = { x: SEATS.fox.x + 3.2, y: SEATS.fox.y - 5.6 };
  const tip = towards({ x: hand.x + 4, y: hand.y - 5 }, { x: FIRE.x - 1, y: FIRE.y - 9 }, reach);
  line(ctx, hand, tip, colors.wood, 0.5);
  if (held)
    blob(
      ctx,
      tip.x,
      tip.y,
      0.9,
      0.75,
      [colors.cream, colors.gingerbread, colors.cocoa][toasted(toast)] ?? colors.cream,
    );
  return hand;
}

/** The poking stick in the person's hand, jabbing into the embers now and then. */
function pokingStick(ctx: Ctx, mood: Mood): Point {
  const jab = poke(mood.time);
  const hand = { x: SEATS.human.x + 3.9, y: SEATS.human.y - 5.2 };
  const tip = towards({ x: FIRE.x - 7, y: FIRE.y - 3 }, { x: FIRE.x - 3, y: FIRE.y - 1 }, jab);
  line(ctx, hand, tip, colors.cocoa, 0.6);
  pokeSparks(ctx, tip, jab);
  return hand;
}

/** The guests behind the fire: the fox with its marshmallow and the polar bear with its mug. */
export function backRow(ctx: Ctx, mood: Mood) {
  seatLog(ctx, SEATS.fox, 1.25);
  seatLog(ctx, SEATS.bear, 1.35);
  const busy = mood.cheer.bubble < 0.1;
  const hand = busy ? marshmallow(ctx, mood) : undefined;
  fox(ctx, sitter(mood, SEATS.fox, 1.25, 0.4, { hand }));
  const paw = { x: SEATS.bear.x + 4, y: SEATS.bear.y - 6 };
  bear(ctx, sitter(mood, SEATS.bear, 1.35, 2.1, { hand: paw }));
  if (busy) mug(ctx, { x: paw.x, y: paw.y - 0.4 }, 1);
}

/** The tumbling penguin, tipped back off its log by `tilt`, lifted by its hop, with stars round it while it's down. */
function tumbler(ctx: Ctx, mood: Mood) {
  const at = SEATS.penguin;
  const { tilt, hop } = mood.tumble;
  ctx.save();
  ctx.translate(at.x + tilt * 2, at.y + tilt * 2);
  ctx.rotate(tilt * 1.45);
  ctx.translate(-at.x, -at.y);
  penguin(ctx, {
    ...sitter(mood, at, 1.25, 1.2),
    bob: hop * 4 + (tilt > 0 ? 0 : 0.25 * Math.sin(mood.time / 1_300 + 1.2)),
  });
  ctx.restore();
  if (tilt < 0.9) return;
  for (let k = 0; k < 3; k++) {
    const a = mood.time / 260 + (k * Math.PI * 2) / 3;
    blob(ctx, at.x + 9 + Math.cos(a) * 2.4, at.y - 2 + Math.sin(a) * 1, 0.5, 0.5, colors.gold);
  }
}

/** The guests beside and in front of the fire: the person poking it, the penguins and the elf. */
export function frontRow(ctx: Ctx, mood: Mood) {
  seatLog(ctx, SEATS.human, 1.3);
  seatLog(ctx, SEATS.penguin, 1.25);
  const busy = mood.cheer.bubble < 0.1;
  const hand = busy ? pokingStick(ctx, mood) : undefined;
  human(ctx, sitter(mood, SEATS.human, 1.3, 3, { hand }));
  tumbler(ctx, mood);
  seatLog(ctx, SEATS.elf, 1.35);
  seatLog(ctx, SEATS.chick, 1.1);
  elf(ctx, sitter(mood, SEATS.elf, 1.35, 4.4));
  penguin(ctx, sitter(mood, SEATS.chick, 1.1, 5.3));
}
