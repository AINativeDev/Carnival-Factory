/**
 * The community that has turned out to watch the launch: who stands where in
 * front of the pad, in which scarf and bobble hat, with a couple of little
 * robots among them, and which of them the pointer is over, so that one waves
 * back. Plain data and plain functions; `people.ts` draws them.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** One onlooker: where their feet are, whether they are a person or a robot, and what they wear. */
export interface Onlooker extends Point {
  robot: boolean;
  coat: string;
  scarf: string;
  hat: string;
  skin: string;
}

const person = (x: number, y: number, coat: string, scarf: string, hat: string, skin: string) => ({
  x,
  y,
  robot: false,
  coat,
  scarf,
  hat,
  skin,
});
const robot = (x: number, y: number, scarf: string) => ({
  x,
  y,
  robot: true,
  coat: colors.slab,
  scarf,
  hat: colors.ice,
  skin: colors.slab,
});

/** The crowd from left to right, along the front of the snow. */
export const CROWD: readonly Onlooker[] = [
  person(25, 73.5, colors.violet, colors.berry, colors.gold, colors.horizon),
  robot(32.5, 77.5, colors.mint),
  person(40, 81, colors.pine, colors.gold, colors.berry, colors.gingerbread),
  person(47.5, 84, colors.berry, colors.mint, colors.violet, colors.horizon),
  person(55.5, 83, colors.cocoa, colors.berry, colors.mint, colors.wood),
  robot(63, 79.5, colors.gold),
  person(70, 76, colors.mountain, colors.violet, colors.gold, colors.horizon),
  person(77, 72, colors.berry, colors.mint, colors.snow, colors.gingerbread),
];

/** How far, in the drawing's units, the pointer may be from someone for them to notice it. */
export const NOTICE = 4.5;

/** Where someone's middle is, as the pointer finds them. */
export function middleOf(onlooker: Point): Point {
  return { x: onlooker.x, y: onlooker.y - 5.5 };
}

/** Which onlooker the pointer at `look` is over, the nearest if it is over two, or -1 for nobody. */
export function noticing(look: Point | undefined, crowd: readonly Point[] = CROWD): number {
  if (!look) return -1;
  let best = -1;
  let nearest = NOTICE;
  crowd.forEach((onlooker, n) => {
    const middle = middleOf(onlooker);
    const away = Math.hypot(middle.x - look.x, (middle.y - look.y) * 0.7);
    if (away < nearest) {
      nearest = away;
      best = n;
    }
  });
  return best;
}

/**
 * How far up someone's arms are, 0 at their sides to 1 thrown up: thrown up
 * with the crowd's `cheer`, with a little lag along the row so it ripples.
 */
export function armsUp(cheer: number, n: number): number {
  return Math.max(0, Math.min(1, cheer * 1.3 - (n % 3) * 0.12));
}
