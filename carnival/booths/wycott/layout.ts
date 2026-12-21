/**
 * Where everything stands in the booth's 0 to 100 units: the chalet, the
 * counter and its four painted mugs, the three flavour jars on their barrels
 * and the customer waiting with an order. The drawing and the game read the
 * same spots, so a tap lands on exactly what the visitor sees.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

/** The chalet on the slab: its corner, its length along gx, its depth along gy and its height. */
export const CHALET = { gx: -18, gy: -20, w: 34, d: 10, h: 26 };

/** The serving counter in front of the chalet, as a box on the slab. */
export const COUNTER = { gx: -21, gy: -6, w: 33, d: 5, h: 9 };

/** The ground spots the two children dance on, between the counter and the hatch. */
export const DANCERS: readonly Point[] = [iso(-10, -8.5), iso(2, -8.5)];

/** Where the milk pot stands on the counter. */
export const POT = iso(8.5, -3.5, COUNTER.h);

/** Where each painted mug stands on the counter, left to right. */
export const MUG_BASES: readonly Point[] = [-15, -9, -3, 3].map((gx) => iso(gx, -3.5, COUNTER.h));

/** How tall a mug is, so its middle is where a tap aims. */
export const MUG_HEIGHT = 5;

/** The middle of each mug, where a tap picks it. */
export const MUG_SPOTS: readonly Point[] = MUG_BASES.map((p) => ({
  x: p.x,
  y: p.y - MUG_HEIGHT / 2,
}));

/** Where each flavour's barrel stands on the snow: chocolate, nutmeg, cinnamon. */
export const BARRELS: readonly Point[] = [
  { x: 62, y: 79 },
  { x: 71, y: 74.5 },
  { x: 80, y: 70 },
];

/** How tall a barrel is, with its jar on top. */
export const BARREL_HEIGHT = 6.5;

/** The middle of each flavour jar, where a tap picks it. */
export const JAR_SPOTS: readonly Point[] = BARRELS.map((p) => ({ x: p.x, y: p.y - 9 }));

/** Where the customer stands waiting, and where their order bubble floats. */
export const CUSTOMER = iso(-13, 10);

/** How near, in units, a tap must land to a mug's or jar's middle to pick it. */
const MUG_REACH = 3.2;
const JAR_REACH = 5.5;

/** Something on the counter a tap can pick: one of the mugs or one of the flavour jars. */
export type Target = { kind: 'mug'; index: number } | { kind: 'flavour'; index: number };

/** The mug or flavour jar nearest (x, y), if one is in reach. */
export function targetAt(x: number, y: number): Target | undefined {
  const near = (spots: readonly Point[], reach: number) =>
    spots.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= reach);
  const mug = near(MUG_SPOTS, MUG_REACH);
  if (mug >= 0) return { kind: 'mug', index: mug };
  const jar = near(JAR_SPOTS, JAR_REACH);
  if (jar >= 0) return { kind: 'flavour', index: jar };
  return undefined;
}
