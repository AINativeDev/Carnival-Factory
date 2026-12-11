import { describe, expect, it } from 'vitest';
import {
  AIM_RANGE,
  aimAt,
  BEAM_REACH,
  clamp,
  FLARE,
  flareReady,
  idleAim,
  inBeam,
  inFlare,
  LAMP,
  turnToward,
} from './harbour';

/** A spot `reach` from the lamp at angle `aim`. */
const along = (aim: number, reach: number) => ({
  x: LAMP.x + Math.cos(aim) * reach,
  y: LAMP.y + Math.sin(aim) * reach,
});

describe('the beam', () => {
  it('sweeps the harbour slowly on its own, within its range', () => {
    for (let t = 0; t < 20_000; t += 250) {
      expect(idleAim(t)).toBeGreaterThanOrEqual(AIM_RANGE.low);
      expect(idleAim(t)).toBeLessThanOrEqual(AIM_RANGE.high);
    }
    expect(idleAim(0)).not.toBe(idleAim(4_000));
  });

  it('points at the pointer, but never up into the sky', () => {
    expect(aimAt(along(0.9, 30))).toBeCloseTo(0.9);
    expect(aimAt({ x: LAMP.x + 30, y: LAMP.y - 20 })).toBe(AIM_RANGE.low);
    expect(aimAt({ x: LAMP.x - 5, y: LAMP.y + 40 })).toBe(AIM_RANGE.high);
  });

  it('turns towards its target no faster than the keeper can turn it', () => {
    expect(turnToward(0.5, 1, 1)).toBe(1);
    expect(turnToward(0.5, 1, 0.1)).toBeCloseTo(0.74);
    expect(turnToward(1, 0.5, 0.1)).toBeCloseTo(0.76);
  });

  it('lights what lies along it, within its reach', () => {
    expect(inBeam(0.8, along(0.8, 40))).toBe(true);
    expect(inBeam(0.8, along(0.92, 40))).toBe(true);
    expect(inBeam(0.8, along(1.1, 40))).toBe(false);
    expect(inBeam(0.8, along(0.8, BEAM_REACH + 1))).toBe(false);
    expect(inBeam(0.8, along(0.8, 2))).toBe(false);
  });

  it('keeps values in range', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
  });
});

describe('a flare', () => {
  const flare = { x: 50, y: 60, at: 1_000 };

  it('lights round it while it burns', () => {
    expect(inFlare(flare, { x: 55, y: 62 }, 1_500)).toBe(true);
    expect(inFlare(flare, { x: 50 + FLARE.radius + 1, y: 60 }, 1_500)).toBe(false);
    expect(inFlare(flare, { x: 50, y: 60 }, 1_000 + FLARE.life)).toBe(false);
    expect(inFlare(null, { x: 50, y: 60 }, 1_000)).toBe(false);
  });

  it('may fire again once its cooldown is over', () => {
    expect(flareReady(null, 0)).toBe(true);
    expect(flareReady(flare, 1_000 + FLARE.cooldown - 1)).toBe(false);
    expect(flareReady(flare, 1_000 + FLARE.cooldown)).toBe(true);
  });
});
