/**
 * Where the three cauldrons and their cats stand in the drawing's 100 units,
 * and which one a point is over: a cat and its cauldron are one target, so a
 * tap anywhere on either serves from that cauldron.
 */

/** A point in the drawing's 100 units. */
export interface Spot {
  x: number;
  y: number;
}

/** The middle of each cauldron's rim, left to right. */
export const CAULDRONS: readonly Spot[] = [
  { x: 30, y: 72 },
  { x: 51, y: 75 },
  { x: 72, y: 72 },
];

/** How far a cauldron's rim reaches each side of its middle. */
export const RIM = 8.5;

/** How far above its rim a cat's head reaches, and how far below it the fire burns. */
const REACH = { up: 34, down: 13 };

/** The cauldron, or the cat behind it, that `point` is over, by its number, or undefined. */
export function cauldronUnder(point: Spot): number | undefined {
  const n = CAULDRONS.findIndex(
    (c) =>
      Math.abs(point.x - c.x) <= RIM + 1.5 &&
      point.y >= c.y - REACH.up &&
      point.y <= c.y + REACH.down,
  );
  return n < 0 ? undefined : n;
}
