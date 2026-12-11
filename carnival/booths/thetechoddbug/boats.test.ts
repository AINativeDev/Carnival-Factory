import { describe, expect, it } from 'vitest';
import {
  arrived,
  boatAt,
  fateAt,
  floesFor,
  laneOf,
  lightUp,
  newBoat,
  SAIL_IN,
  sailedIn,
  scatter,
  setOut,
  SPOT_TIME,
  strayed,
  SWAY,
  tripHome,
  WANDER,
  wanderAt,
} from './boats';
import { DOCK, LAMP } from './harbour';
import { groundOf } from './lanes';
import { iso } from '../../../src/northpole/diorama';

/** How far a spot on the slab is from the lamp, and at what aim. */
const fromLamp = (spot: { gx: number; gy: number }) => {
  const p = iso(spot.gx, spot.gy);
  return {
    reach: Math.hypot(p.x - LAMP.x, p.y - LAMP.y),
    aim: Math.atan2(p.y - LAMP.y, p.x - LAMP.x),
  };
};

describe('a bathtub', () => {
  it('keeps its own lane for its seed', () => {
    for (let seed = 1; seed < 40; seed++) {
      expect(scatter(seed)).toBeGreaterThanOrEqual(0);
      expect(scatter(seed)).toBeLessThan(1);
      expect(laneOf(seed)).toEqual(laneOf(seed));
    }
    expect(scatter(1)).not.toBe(scatter(2));
  });

  it('sets out at the back of its lane and wanders to the floes at its front', () => {
    const boat = newBoat(3, 1_000);
    const from = wanderAt(boat, 1_000);
    expect(from.gx).toBeCloseTo(setOut(3).gx);
    const end = wanderAt(boat, 1_000 + WANDER);
    expect(end.gx).toBeCloseTo(floesFor(3).gx);
    expect(end.gy).toBeCloseTo(floesFor(3).gy);
    expect(setOut(3).gx + setOut(3).gy).toBeLessThan(floesFor(3).gx + floesFor(3).gy);
    expect(strayed(boat, 1_000 + WANDER - 1)).toBe(false);
    expect(strayed(boat, 1_000 + WANDER)).toBe(true);
  });

  it('keeps near its lane, swaying no further than its sway', () => {
    for (let t = 0; t <= WANDER; t += 100) {
      const { aim } = fromLamp(wanderAt(newBoat(5, 0), t));
      expect(Math.abs(aim - laneOf(5).aim)).toBeLessThanOrEqual(SWAY + 1e-9);
    }
    const sways = [2_000, 4_000, 6_000].map((t) => fromLamp(wanderAt(newBoat(5, 0), t)).aim);
    expect(new Set(sways.map((aim) => aim.toFixed(4))).size).toBe(3);
  });

  it('cannot be lit while it is still sailing in from the open sea', () => {
    const boat = newBoat(1, 0);
    expect(sailedIn(boat, SAIL_IN / 2)).toBe(0.5);
    expect(lightUp(boat, true, 500, SAIL_IN - 1).light).toBe(0);
    expect(lightUp(boat, true, 500, SAIL_IN).light).toBe(500);
  });

  it('turns for home only once the light has stayed on it for a second', () => {
    let boat = newBoat(1, -SAIL_IN);
    boat = lightUp(boat, true, SPOT_TIME - 100, 900);
    expect(boat.turned).toBeNull();
    boat = lightUp(boat, false, 100, 1_000);
    expect(boat.light).toBe(SPOT_TIME - 500);
    boat = lightUp(boat, true, 500, 1_500);
    expect(boat.turned).toEqual({ ...wanderAt(boat, 1_500), at: 1_500 });
    expect(lightUp(boat, false, 5_000, 6_000)).toBe(boat);
    expect(lightUp(newBoat(1, -SAIL_IN), false, 500, 500).light).toBe(0);
  });

  it('turns at the moment the light has had a second, and never once it reached the floes', () => {
    const boat = { ...newBoat(3, 0), light: SPOT_TIME - 40 };
    const deadline = fateAt(boat);
    expect(deadline).toBe(WANDER);
    expect(lightUp(boat, true, 50, deadline + 5).turned?.at).toBe(deadline - 5);
    expect(strayed(lightUp(boat, true, 50, deadline + 5), deadline + 5)).toBe(false);
    const late = lightUp(boat, true, 50, deadline + 20);
    expect(late.turned).toBeNull();
    expect(strayed(late, deadline + 20)).toBe(true);
    expect(lightUp(boat, true, 50, deadline + 10).turned?.at).toBe(deadline);
  });

  it('paddles straight to the dock and ties up there, never straying once turned', () => {
    let boat = lightUp(newBoat(4, 0), true, SPOT_TIME, SAIL_IN + 200);
    const turned = boat.turned;
    expect(turned).not.toBeNull();
    if (!turned) return;
    const trip = tripHome(turned);
    expect(trip).toBeGreaterThan(0);
    const at = SAIL_IN + 200;
    expect(boatAt(boat, at)).toEqual({ gx: turned.gx, gy: turned.gy });
    const half = boatAt(boat, at + trip / 2);
    expect(half.gx).toBeCloseTo((turned.gx + DOCK.gx) / 2);
    expect(boatAt(boat, at + trip * 3)).toEqual(DOCK);
    expect(arrived(boat, at + trip - 1)).toBe(false);
    expect(arrived(boat, at + trip + 1)).toBe(true);
    expect(fateAt(boat)).toBe(at + trip);
    boat = { ...boat, born: -WANDER * 2 };
    expect(strayed(boat, 10_000)).toBe(false);
    expect(arrived(newBoat(1, 0), 99_999)).toBe(false);
    expect(groundOf(iso(DOCK.gx, DOCK.gy)).gx).toBeCloseTo(DOCK.gx);
  });
});
