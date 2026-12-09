import { describe, expect, it } from 'vitest';
import { DOOR, STAND } from './layout';
import {
  BITE,
  BITES,
  biteAt,
  biting,
  bobberDip,
  CAST,
  DIG,
  FISH_FROM,
  fisherSpot,
  FREEZE,
  HOME,
  holeOpen,
  jitter,
  newTrip,
  nextStart,
  OUT,
  REEL,
  stageOf,
} from './trip';

describe('a fishing trip', () => {
  const trip = newTrip(3, 1_000);

  it('steps out, digs, casts and then waits for a bite', () => {
    expect(stageOf(trip, 1_000).stage).toBe('out');
    expect(stageOf(trip, 1_000 + OUT / 2).k).toBeCloseTo(0.5);
    expect(stageOf(trip, 1_000 + OUT).stage).toBe('dig');
    expect(stageOf(trip, 1_000 + OUT + DIG).stage).toBe('cast');
    expect(stageOf(trip, 1_000 + OUT + DIG + CAST).stage).toBe('wait');
    expect(FISH_FROM).toBe(OUT + DIG + CAST);
    expect(stageOf(trip, 1_000_000).stage).toBe('wait');
  });

  it('reels in, walks home and goes inside once the line comes out', () => {
    const done = { ...trip, endAt: 20_000, caught: true };
    expect(stageOf(done, 19_999).stage).toBe('wait');
    expect(stageOf(done, 20_000).stage).toBe('reel');
    expect(stageOf(done, 20_000 + REEL).stage).toBe('home');
    expect(stageOf(done, 20_000 + REEL + HOME).stage).toBe('inside');
    expect(stageOf(done, 20_000 + REEL + HOME + FREEZE / 4).k).toBeCloseTo(0.25);
    expect(stageOf(done, 20_000 + REEL + HOME + FREEZE * 3).k).toBe(1);
    expect(nextStart(done)).toBe(20_000 + REEL + HOME + FREEZE);
    expect(nextStart(trip)).toBeNull();
  });

  it('opens the hole while digging and seals it while the fisher is inside', () => {
    const done = { ...trip, endAt: 20_000, caught: true };
    expect(holeOpen(done, 1_000)).toBe(0);
    expect(holeOpen(done, 1_000 + OUT + DIG / 2)).toBeGreaterThan(0);
    expect(holeOpen(done, 1_000 + OUT + DIG / 2)).toBeLessThan(1);
    expect(holeOpen(done, 10_000)).toBe(1);
    expect(holeOpen(done, 20_000 + REEL + HOME)).toBe(1);
    expect(holeOpen(done, 20_000 + REEL + HOME + FREEZE / 2)).toBeCloseTo(0.5);
    expect(holeOpen(done, 20_000 + REEL + HOME + FREEZE)).toBe(0);
  });

  it('has its bites one after another, at times that differ from trip to trip', () => {
    for (let k = 1; k < BITES; k++)
      expect(biteAt(trip, k)).toBeGreaterThan(biteAt(trip, k - 1) + BITE);
    expect(biteAt(trip, 0)).toBeGreaterThan(trip.start + FISH_FROM);
    expect(biteAt(newTrip(4, 1_000), 0)).not.toBe(biteAt(trip, 0));
    for (let n = 0; n < 50; n++) {
      expect(jitter(n, 0)).toBeGreaterThanOrEqual(0);
      expect(jitter(n, 0)).toBeLessThan(1);
    }
  });

  it('dips the bobber only while a fish bites, and never after the line is out', () => {
    const at = biteAt(trip, 1);
    expect(biting(trip, at - 1)).toBe(false);
    expect(biting(trip, at)).toBe(true);
    expect(biting(trip, at + BITE - 1)).toBe(true);
    expect(biting(trip, at + BITE)).toBe(false);
    expect(bobberDip(trip, at + BITE / 2)).toBeCloseTo(1);
    expect(bobberDip(trip, at - 1)).toBe(0);
    expect(biting({ ...trip, endAt: at + 1 }, at + 2)).toBe(false);
    expect(bobberDip({ ...trip, endAt: at + 1 }, at + 2)).toBe(0);
  });

  it('walks the fisher from the door to the hole and back, and hides them inside', () => {
    const done = { ...trip, endAt: 20_000, caught: true };
    const leaving = fisherSpot(done, 1_000);
    expect(leaving.x).toBeCloseTo(DOOR.x);
    expect(leaving.emerging).toBe(0);
    expect(fisherSpot(done, 1_000 + OUT * 0.15).emerging).toBeCloseTo(0.6);
    const there = fisherSpot(done, 1_000 + OUT);
    expect(there.x).toBeCloseTo(STAND.x);
    expect(there.walking).toBe(false);
    expect(fisherSpot(done, 1_000 + OUT * 0.6).walking).toBe(true);
    expect(fisherSpot(done, 1_000 + OUT * 0.6).facing).toBe(1);
    expect(fisherSpot(done, 20_000 + REEL + HOME * 0.4).facing).toBe(-1);
    expect(fisherSpot(done, 20_000 + REEL + HOME * 0.4).walking).toBe(true);
    const home = fisherSpot(done, 20_000 + REEL + HOME - 1);
    expect(home.x).toBeCloseTo(DOOR.x);
    expect(home.emerging).toBeLessThan(0.01);
    expect(fisherSpot(done, 20_000 + REEL + HOME + 1).inside).toBe(true);
  });
});
