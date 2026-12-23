/**
 * Where the retreat's pieces stand, in the drawing's 100 units, so the
 * drawing and the taps agree: the three stout barrels at the front left, the
 * fishing holes in the frozen lake with an Adirondack chair beside each, the
 * cabin's door and the dog by it.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** A stout barrel: the middle of its foot, the word on its head, its full name and its band's colour. */
export interface Barrel extends Point {
  label: string;
  name: string;
  band: string;
}

/** The three barrels the stouts are aged in, left to right. */
export const BARRELS: readonly Barrel[] = [
  { x: 13, y: 66.5, label: 'Bourbon', name: 'Bourbon Barrel', band: colors.gold },
  { x: 21.5, y: 71, label: 'Brandy', name: 'Brandy Barrel', band: colors.gingerbread },
  { x: 30, y: 75.5, label: 'Wine', name: 'Wine Barrel', band: colors.berry },
];

/** How round a barrel is and how tall it stands. */
export const BARREL = { rx: 3.8, h: 10 };

/** The fishing holes in the ice, back to front. */
export const HOLES: readonly Point[] = [
  { x: 63, y: 70 },
  { x: 75.5, y: 71.5 },
  { x: 46.5, y: 75 },
  { x: 58.5, y: 79.5 },
];

/** Each hole's Adirondack chair, at the middle of its feet, a little up and left of the hole. */
export const CHAIRS: readonly Point[] = HOLES.map((hole) => ({ x: hole.x - 5.5, y: hole.y - 1.5 }));

/** Each chair's paint. */
export const CHAIR_COLOURS: readonly string[] = [
  colors.berry,
  colors.mint,
  colors.gold,
  colors.violet,
];

/** The frozen lake: one big oval of ice and a smaller one to its right. */
export const LAKE = [
  { x: 57, y: 74.5, rx: 20, ry: 8.5 },
  { x: 71, y: 70, rx: 9, ry: 4.5 },
];

/** Where the golden retriever lies, at the middle of its belly, by the cabin's door. */
export const DOG: Point = { x: 68.5, y: 58.5 };

/** How near a tap must land to a chair's middle to take it. */
const CHAIR_REACH = 4.5;

/** The barrel a tap at `at` lands on, by its number, or undefined. */
export function barrelAt(at: Point): number | undefined {
  const n = BARRELS.findIndex(
    (barrel) =>
      Math.abs(at.x - barrel.x) <= BARREL.rx + 1 &&
      at.y >= barrel.y - BARREL.h - 2 &&
      at.y <= barrel.y + 2.5,
  );
  return n < 0 ? undefined : n;
}

/** The chair a tap at `at` lands on, by its number, or undefined. */
export function chairAt(at: Point): number | undefined {
  const n = CHAIRS.findIndex(
    (chair) => Math.hypot(at.x - chair.x, at.y - (chair.y - 3)) <= CHAIR_REACH,
  );
  return n < 0 ? undefined : n;
}
