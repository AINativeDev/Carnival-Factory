/**
 * Where Club Flib's big pieces stand, in the drawing's 100 units, so the
 * pavilion, the guests, the woodpile and the bar all agree: the fire pit in
 * the middle of the slab under its roof, the guests on their logs round it,
 * the woodpile to the left and the bar to the right.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

/** The fire pit's middle on the snow, and how wide its ring of stones is. */
export const FIRE = { ...iso(0, 0), rx: 7.5 };

/** The roof: the middle of its eaves, their height `z`, how far they reach, the peak's height above them, and how far out the posts stand. */
export const ROOF = { x: FIRE.x, y: FIRE.y - 40, z: 40, rx: 32, h: 17, posts: 26 };

/** The guests round the fire: where each one's log is, at the back first so the front ones overlap them. */
export const SEATS = {
  fox: iso(-11, -3),
  bear: iso(-3, -11),
  human: iso(-10, 6),
  penguin: iso(6, -10),
  elf: iso(3, 10),
  chick: iso(10, 3),
} satisfies Record<string, Point>;

/** Which way along the ground the woodpile runs: from `gy` to `gy + d` at `gx`, `w` deep and `h` high. */
export const WOODPILE = { gx: -21, gy: 9, w: 3, d: 8, h: 7 };

/** The top of the woodpile, where a thrown log leaves from. */
export const WOODPILE_TOP = iso(WOODPILE.gx + 1.5, WOODPILE.gy + 3, WOODPILE.h + 1);

/** The bar: its counter along gx, and where the polar bear barkeep stands behind it. */
export const COUNTER = { gx: 13, gy: -17, w: 8, d: 3, h: 5, keeper: iso(17, -19.5) };
