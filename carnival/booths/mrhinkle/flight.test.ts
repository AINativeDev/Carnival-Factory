import { describe, expect, it } from 'vitest';
import {
  ASCENT,
  cheer,
  COUNTDOWN,
  CYCLE,
  DESCENT,
  FLIGHT,
  flying,
  LANTERNS,
  lanternsLit,
  LOOP,
  LOOP_RADIUS,
  PAD,
  robotStanding,
  rocketAt,
  TOP,
} from './flight';

describe('the flight', () => {
  it('takes about ten seconds from one countdown to the next', () => {
    expect(FLIGHT).toBe(ASCENT + LOOP + DESCENT);
    expect(CYCLE).toBeGreaterThanOrEqual(9_000);
    expect(CYCLE).toBeLessThanOrEqual(11_000);
  });

  it('stands on the pad before liftoff and after touchdown', () => {
    expect(rocketAt(-500)).toEqual({ ...PAD, tilt: 0, thrust: 0 });
    expect(rocketAt(FLIGHT)).toEqual({ ...PAD, tilt: 0, thrust: 0 });
    expect(flying(-1)).toBe(false);
    expect(flying(0)).toBe(true);
    expect(flying(FLIGHT)).toBe(false);
  });

  it('climbs straight up, faster as it goes, to the top of its climb', () => {
    const early = rocketAt(ASCENT / 4);
    const later = rocketAt(ASCENT / 2);
    expect(early.x).toBe(PAD.x);
    expect(early.y).toBeLessThan(PAD.y);
    expect(PAD.y - early.y).toBeLessThan(early.y - later.y);
    expect(early.thrust).toBe(1);
    expect(rocketAt(ASCENT - 0.001).y).toBeCloseTo(TOP, 1);
  });

  it('loops once, turning all the way round, and comes back upright', () => {
    const start = rocketAt(ASCENT);
    expect(start.x).toBeCloseTo(PAD.x);
    expect(start.y).toBeCloseTo(TOP);
    const top = rocketAt(ASCENT + LOOP / 4);
    expect(top.y).toBeCloseTo(TOP - LOOP_RADIUS);
    expect(top.tilt).toBeCloseTo(Math.PI / 2);
    const far = rocketAt(ASCENT + LOOP / 2);
    expect(far.x).toBeCloseTo(PAD.x + LOOP_RADIUS * 2);
    expect(rocketAt(ASCENT + LOOP - 0.001).tilt).toBeCloseTo(Math.PI * 2, 2);
  });

  it('settles back onto the pad, slowing as it lands', () => {
    const settling = rocketAt(ASCENT + LOOP + DESCENT / 2);
    expect(settling.tilt).toBe(0);
    expect(settling.thrust).toBeGreaterThan(0);
    expect(settling.y).toBeGreaterThan(TOP);
    expect(settling.y).toBeLessThan(PAD.y);
    expect(rocketAt(FLIGHT - 0.001).y).toBeCloseTo(PAD.y, 1);
  });
});

describe('the countdown lanterns', () => {
  it('are all dark before the countdown', () => {
    expect(lanternsLit(-COUNTDOWN - 100)).toEqual(Array<number>(LANTERNS).fill(0));
  });

  it('light one by one from the top through the countdown', () => {
    const halfway = lanternsLit(-COUNTDOWN / 2);
    expect(halfway[0]).toBe(1);
    expect(halfway[1]).toBe(1);
    expect(halfway[3]).toBe(0);
    expect(lanternsLit(0)).toEqual(Array<number>(LANTERNS).fill(1));
  });

  it('fade gently once the rocket loops', () => {
    expect(lanternsLit(ASCENT + 400)[0]).toBeCloseTo(0.5);
    expect(lanternsLit(ASCENT + 2_000)[4]).toBe(0);
  });
});

describe('the crowd and the little robot', () => {
  it('cheer at liftoff and at touchdown, and rest in between', () => {
    expect(cheer(-100)).toBe(0);
    expect(cheer(900)).toBeCloseTo(1);
    expect(cheer(ASCENT + LOOP)).toBe(0);
    expect(cheer(FLIGHT + 700)).toBeCloseTo(1);
    expect(cheer(FLIGHT + 1_500)).toBe(0);
  });

  it('stands up when the rocket lands, waves a while, then sits back down', () => {
    expect(robotStanding(undefined)).toBe(0);
    expect(robotStanding(-10)).toBe(0);
    expect(robotStanding(200)).toBeCloseTo(0.5);
    expect(robotStanding(1_500)).toBe(1);
    expect(robotStanding(3_000)).toBeCloseTo(0.5);
    expect(robotStanding(3_300)).toBe(0);
  });
});
