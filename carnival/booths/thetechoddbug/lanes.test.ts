import { describe, expect, it } from 'vitest';
import { iso } from '../../../src/northpole/diorama';
import { alongBeam, groundOf, LANE_AIMS, laneAt, laneFor, onOpenWater } from './lanes';
import { LAMP } from './harbour';

describe('the lanes', () => {
  it('turn a point on screen back into its spot on the slab', () => {
    for (const [gx, gy] of [
      [0, 0],
      [10, -5],
      [-12, 7],
    ] as const) {
      const spot = groundOf(iso(gx, gy));
      expect(spot.gx).toBeCloseTo(gx);
      expect(spot.gy).toBeCloseTo(gy);
    }
  });

  it('run along a line from the lamp', () => {
    expect(alongBeam(0, 10)).toEqual({ x: LAMP.x + 10, y: LAMP.y });
    const down = alongBeam(Math.PI / 2, 10);
    expect(down.x).toBeCloseTo(LAMP.x);
    expect(down.y).toBeCloseTo(LAMP.y + 10);
  });

  it('keep to the open water, off the snowy rim', () => {
    expect(onOpenWater(iso(0, 0))).toBe(true);
    expect(onOpenWater(iso(18, 0))).toBe(false);
    expect(onOpenWater({ x: 50, y: 20 })).toBe(false);
  });

  it('span the harbour from the dock side to the lighthouse side, each with water along it', () => {
    expect(laneFor(0).aim).toBe(LANE_AIMS.low);
    expect(laneFor(1).aim).toBe(LANE_AIMS.high);
    for (let along = 0; along <= 1; along += 0.125) {
      const lane = laneFor(along);
      expect(lane.far).toBeGreaterThan(lane.near + 5);
      expect(onOpenWater(alongBeam(lane.aim, lane.near))).toBe(true);
      expect(onOpenWater(alongBeam(lane.aim, lane.far))).toBe(true);
    }
  });

  it('have no water at all along an aim into the sky', () => {
    expect(laneAt(-1)).toEqual({ aim: -1, far: 0, near: Infinity });
  });
});
