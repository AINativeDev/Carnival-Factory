/**
 * Where everything stands in the booth's 0 to 100 units: the igloo at the back
 * left of the slab, its door at the front, and the frozen lake to the right
 * with the fishing hole in it. The rules and the drawing both read these, so
 * the fisher walks to the hole the drawing shows.
 */

/** A place on the drawing, in 0 to 100 units. */
export interface Spot {
  x: number;
  y: number;
}

/** The igloo's dome: the middle of its base, how wide it reaches each way and how tall it stands. */
export const IGLOO = { x: 33, y: 67, rx: 23, h: 26 };

/** The doorway at the end of the igloo's entrance tunnel, where the fisher steps out. */
export const DOOR: Spot = { x: 50, y: 80 };

/** The frozen lake: its middle and how far it reaches across and down. */
export const LAKE = { x: 71, y: 73, rx: 21, ry: 9.5 };

/** The fishing hole in the lake. */
export const HOLE: Spot = { x: 75, y: 75 };

/** Where the fisher stands to dig and fish, just left of the hole. */
export const STAND: Spot = { x: 64, y: 77 };
