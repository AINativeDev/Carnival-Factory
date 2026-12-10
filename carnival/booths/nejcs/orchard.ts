/**
 * The two apple trees behind the stand, as plain numbers: where each apple
 * hangs, whether it is red or yellow, which one a tap picks, how it sways in
 * the breeze, and which colour the next guest at the counter wants.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The two colours of apple the orchard grows. */
export type AppleColour = 'red' | 'yellow';

/** One apple on a tree, in the drawing's 100 units. */
export interface TreeApple {
  x: number;
  y: number;
  colour: AppleColour;
}

/** Every apple on the big tree at the back left, then on the small one at the back right. */
export const TREE_APPLES: readonly TreeApple[] = [
  { x: 11, y: 37, colour: 'red' },
  { x: 17, y: 27, colour: 'yellow' },
  { x: 26, y: 21, colour: 'red' },
  { x: 33, y: 30, colour: 'yellow' },
  { x: 27, y: 39, colour: 'red' },
  { x: 17, y: 44, colour: 'yellow' },
  { x: 21, y: 34, colour: 'red' },
  { x: 75, y: 34, colour: 'yellow' },
  { x: 81, y: 30, colour: 'red' },
  { x: 85, y: 40, colour: 'yellow' },
];

/** How far from an apple's middle a tap still picks it. */
const REACH = 4.4;

/** The apple a tap at `point` picks, the nearest within reach, or undefined. */
export function appleUnder(point: Point): number | undefined {
  let best: number | undefined;
  let bestDistance = REACH;
  TREE_APPLES.forEach((apple, n) => {
    const distance = Math.hypot(apple.x - point.x, apple.y - point.y);
    if (distance < bestDistance) {
      best = n;
      bestDistance = distance;
    }
  });
  return best;
}

/** How far apple `n` has swung from where it hangs at `time`: a slow breeze, each apple out of step. */
export function swayOf(n: number, time: number) {
  return {
    dx: 0.7 * Math.sin(time / 900 + n * 1.7),
    dy: 0.4 * Math.abs(Math.sin(time / 1300 + n)),
  };
}

/** The guests' orders, red or yellow, round and round. */
const ORDERS: readonly AppleColour[] = [
  'red',
  'yellow',
  'yellow',
  'red',
  'yellow',
  'red',
  'red',
  'yellow',
];

/** The colour the guest wants once `served` candy apples have gone across the counter. */
export function orderFor(served: number): AppleColour {
  const n = ((served % ORDERS.length) + ORDERS.length) % ORDERS.length;
  return ORDERS.at(n) ?? 'red';
}
