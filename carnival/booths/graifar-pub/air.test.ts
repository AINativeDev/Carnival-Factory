import { describe, expect, it } from 'vitest';
import { restAir, roundAir } from './air';
import { advance, newGame } from './game';
import { icicleAt, REST_EVERY, restIcicle, tipAt } from './icicles';
import { FLIGHT, settle } from './round';

const SIZE = 400;

describe('what is in the air', () => {
  it('shows an icicle trembling loose at rest, a snowball meeting it and a burst after', () => {
    const show = restIcicle(2);
    expect(restAir(show.start + 10).icicles).toHaveLength(1);
    const thrown = restAir(show.meet - FLIGHT / 2);
    expect(thrown.snowballs.at(0)?.p).toBeCloseTo(0.5);
    expect(thrown.elf.throwing).toBeGreaterThan(0);
    const after = restAir(show.meet + 100);
    expect(after.shatters.at(0)?.age).toBe(100);
    expect(after.icicles.some((one) => one.icicle.k === 2)).toBe(false);
    expect(restAir(2 * REST_EVERY - 1).elf.dazed).toBe(0);
  });

  it('shows the round’s falling icicles, ringing the one the pointer aims at', () => {
    const g = advance(newGame(0), 0, { x: 200, y: 120, down: true, presses: 1 }, SIZE);
    const icicle = icicleAt(0, 0);
    const now = icicle.drop + 100;
    const aim = { x: icicle.x, y: tipAt(icicle, now) - 5 };
    const air = roundAir(settle(g, now), now, aim);
    expect(air.icicles).toEqual([{ icicle, aimed: true }]);
    expect(roundAir(settle(g, now), now).icicles.at(0)?.aimed).toBe(false);
  });

  it('follows a snowball to its icicle, then shows it shattering', () => {
    let g = advance(newGame(0), 0, { x: 200, y: 120, down: true, presses: 1 }, SIZE);
    const icicle = icicleAt(0, 0);
    const now = icicle.drop + 100;
    const y = tipAt(icicle, now) - 5;
    g = advance(
      g,
      now,
      { x: (icicle.x * SIZE) / 100, y: (y * SIZE) / 100, down: true, presses: 1 },
      SIZE,
    );
    const flying = roundAir(g, now + FLIGHT / 2);
    expect(flying.snowballs).toHaveLength(1);
    expect(flying.icicles).toHaveLength(1);
    const burst = roundAir(g, now + FLIGHT + 50);
    expect(burst.shatters).toHaveLength(1);
    expect(burst.icicles).toHaveLength(0);
    expect(roundAir(g, now + 5_000).shatters).toHaveLength(0);
  });

  it('shows the elf leaning into a run and dazed after a hit', () => {
    const g = { ...newGame(0), phase: 'playing' as const, elf: 40, goal: 70, hitAt: 0 };
    const air = roundAir(g, 100);
    expect(air.elf.run).toBe(1);
    expect(air.elf.dazed).toBeGreaterThan(0.5);
    expect(roundAir({ ...g, goal: 37 }, 100).elf.run).toBeCloseTo(-0.5);
  });
});
