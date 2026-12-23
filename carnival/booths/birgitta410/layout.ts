/**
 * Where the market square's big pieces stand, in the drawing's 100 units, so
 * the kettle, its gallery, the elf and the ladle all meet in the same places.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The copper kettle: its rim's middle and size, its widest belly and its round bottom. */
export const KETTLE = { x: 50, rim: 34, rx: 18, ry: 6, belly: 46, bottom: 61, bottomRx: 12 };

/** The punch inside the rim. */
export const PUNCH = { x: 50, y: 35, rx: 15.5, ry: 4.6 };

/** The wooden gallery round the rim: its middle, its outer size, and how far in its deck reaches. */
export const GALLERY = { x: 50, y: 37, rx: 27, ry: 9, inner: 19.5 };

/** The stone fire pit the kettle stands in: where its drum stands, how round and how high. */
export const PIT = { x: 50, y: 70, rx: 17, h: 5 };

/** Where the sugarloaf rests on the fire-tongs rack, at its base. */
export const SUGAR: Point = { x: 50, y: 34 };

/** How tall a whole sugarloaf is. */
export const LOAF = 9;

/** The rum barrel on the gallery: the middle of its foot, how round and how high. */
export const BARREL = { x: 24, y: 40, rx: 3, h: 5 };

/** The pouring elf's feet, on the gallery's back left. */
export const POURER: Point = { x: 30, y: 36 };

/** How high the ladle swings over the sugarloaf, and how far it swings to either side. */
export const LADLE = { y: 19, reach: 13 };

/** Where the elves at the counter stand, at their feet, the front of the queue first. */
export const QUEUE: readonly Point[] = [
  { x: 64, y: 75 },
  { x: 71, y: 72.5 },
  { x: 78, y: 70 },
  { x: 85, y: 67.5 },
];

/** Where the robin sleeps on the kettle's warm rim. */
export const ROBIN: Point = { x: 60.5, y: 39.3 };
