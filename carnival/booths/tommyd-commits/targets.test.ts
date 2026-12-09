import { describe, expect, it } from 'vitest';
import {
  hitAt,
  LANES,
  LEFT,
  PRESENT,
  RIGHT,
  standing,
  targetsAt,
  travel,
  type Knock,
} from './targets';

describe('the targets', () => {
  it('ride their rails, each lane its own way, faster as the round goes on', () => {
    expect(travel(10, 0)).toBe(0);
    expect(travel(10, 1)).toBeGreaterThan(10);
    expect(travel(10, 20) - travel(10, 19)).toBeGreaterThan(travel(10, 1));
    expect(travel(-7, 2)).toBeLessThan(0);
    // Past a round's length the pace holds, so targets at rest never race.
    expect(travel(10, 301) - travel(10, 300)).toBeCloseTo(travel(10, 41) - travel(10, 40));
    const lane = (seconds: number, n: number) => targetsAt(seconds).filter((t) => t.lane === n);
    const firstX = (seconds: number, n: number) => lane(seconds, n).at(2)?.x ?? 0;
    expect(firstX(0.5, 0)).toBeGreaterThan(firstX(0, 0));
    expect(firstX(0.5, 1)).toBeLessThan(firstX(0, 1));
  });

  it('fill every lane, and stay on the gallery rails', () => {
    for (const seconds of [0, 3.3, 12, 29]) {
      const targets = targetsAt(seconds);
      for (const [n, lane] of LANES.entries()) {
        expect(targets.filter((t) => t.lane === n)).toHaveLength(lane.count);
      }
      for (const t of targets) {
        expect(t.x).toBeGreaterThanOrEqual(LEFT - 8);
        expect(t.x).toBeLessThanOrEqual(RIGHT + 8);
      }
    }
  });

  it('send a gold present along the high wire now and then, a new one each pass', () => {
    const presents = (seconds: number) => targetsAt(seconds).filter((t) => t.kind === 'present');
    expect(presents(1)).toHaveLength(1);
    expect(presents(PRESENT.crossing / 1000 + 0.5)).toHaveLength(0);
    const next = presents(PRESENT.every / 1000 + 1).at(0);
    expect(next?.slot).toBe(1);
    expect(next?.points).toBe(PRESENT.points);
  });

  it('are hit inside their outline, not beside it nor out of the window', () => {
    const duck = targetsAt(4).find((t) => t.kind === 'duck' && t.x > LEFT + 6 && t.x < RIGHT - 6);
    expect(duck).toBeDefined();
    if (!duck) return;
    expect(hitAt([], 4, 4000, { x: duck.x + 1, y: duck.y })?.slot).toBe(duck.slot);
    expect(hitAt([], 4, 4000, { x: duck.x, y: duck.y + duck.r + 3 })?.slot).not.toBe(duck.slot);
    const offStage = targetsAt(4).find((t) => t.x < LEFT || t.x > RIGHT);
    if (offStage) expect(hitAt([], 4, 4000, { x: offStage.x, y: offStage.y })).toBeUndefined();
    expect(hitAt([], 4, 4000, { x: 50, y: 95 })).toBeUndefined();
  });

  it('are hit only where the window shows them, whatever side of a post their middle is', () => {
    const near = (from: number, to: number) => {
      for (let seconds = 0; seconds < 20; seconds += 0.01) {
        const t = targetsAt(seconds).find((t) => t.kind === 'duck' && t.x > from && t.x < to);
        if (t) return { t, seconds };
      }
      throw new Error('no duck there');
    };
    const inside = near(LEFT + 0.5, LEFT + 1.5);
    expect(hitAt([], inside.seconds, 0, { x: LEFT - 2, y: inside.t.y })).toBeUndefined();
    const outside = near(LEFT - 1.5, LEFT - 0.5);
    expect(hitAt([], outside.seconds, 0, { x: LEFT + 2, y: outside.t.y })?.slot).toBe(
      outside.t.slot,
    );
  });

  it('fall when knocked, and stand back up after a while', () => {
    const knocks: Knock[] = [{ lane: 1, slot: 2, at: 1000 }];
    expect(standing(knocks, 1, 2, 1500)).toBe(false);
    expect(standing(knocks, 1, 3, 1500)).toBe(true);
    expect(standing(knocks, 1, 2, 10_000)).toBe(true);
    const duck = targetsAt(1.5).find((t) => t.lane === 1 && t.slot === 2);
    if (duck) expect(hitAt(knocks, 1.5, 1500, { x: duck.x, y: duck.y })).toBeUndefined();
  });

  it('score more the smaller and quicker they are', () => {
    const points = LANES.map((lane) => lane.points);
    expect(points).toEqual([...points].sort((a, b) => b - a));
    expect(PRESENT.points).toBeGreaterThan(points.at(0) ?? 0);
  });
});
