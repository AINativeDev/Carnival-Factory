/**
 * The lanes the bathtubs wander in: each runs along one line from the great
 * lamp, high on the lighthouse, from the open water at the back of the
 * harbour, nearer the lamp, to the floes at the front, further from it. So the beam, held still, lights only the lanes it points
 * along, and the keeper must turn it to find the rest.
 */
import type { Point } from '../../../src/northpole/diorama';
import { LAMP } from './harbour';

/** A spot on the slab, in ground units, as `iso` takes them. */
export interface Spot {
  gx: number;
  gy: number;
}

/** One lane: its aim from the lamp, and how far from it its near (back) and far (front) ends lie. */
export interface Lane {
  aim: number;
  far: number;
  near: number;
}

/** The lanes' aims, from the lamp, nearest the dock first. */
export const LANE_AIMS = { low: 0.6, high: 1.4 };

/** How much of the water the lanes keep to, leaving a margin by its snowy rim. */
const OPEN_WATER = 0.82;

/** The spot on the slab under `point` on screen: the inverse of `iso` at the water's level. */
export function groundOf(point: Point): Spot {
  const across = point.x - 50;
  const down = 2 * (point.y - 66);
  return { gx: (down + across) / 2, gy: (down - across) / 2 };
}

/** The point `reach` from the lamp at `aim`, on screen. */
export function alongBeam(aim: number, reach: number): Point {
  return { x: LAMP.x + Math.cos(aim) * reach, y: LAMP.y + Math.sin(aim) * reach };
}

/** Whether `point` on screen is on the open water, inside its margin. */
export function onOpenWater(point: Point): boolean {
  return Math.abs(point.x - 50) / 38 + Math.abs(point.y - 66) / 19 <= OPEN_WATER;
}

/** The lane at `aim`: the stretch of open water along it. */
export function laneAt(aim: number): Lane {
  let far = 0;
  let near = Infinity;
  for (let reach = 10; reach <= 100; reach += 0.5) {
    if (!onOpenWater(alongBeam(aim, reach))) continue;
    far = Math.max(far, reach);
    near = Math.min(near, reach);
  }
  return { aim, far, near };
}

/** The lane a bathtub with `along` from 0 to 1 sails in, between the lowest and highest aims. */
export function laneFor(along: number): Lane {
  return laneAt(LANE_AIMS.low + (LANE_AIMS.high - LANE_AIMS.low) * along);
}
