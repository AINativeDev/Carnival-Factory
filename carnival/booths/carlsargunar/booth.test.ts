import { describe, expect, it } from 'vitest';
import booth from './booth';
import {
  BUG_LIFE,
  bugAt,
  bugsOut,
  bugUnder,
  BUGS_PER_ROUND,
  CRAWL_SPOTS,
  hatchOf,
  REACH,
  ROUND,
  wanderer,
} from './bugs';
import { advance, escaped, newGame, OVER_HOLD, SQUASH_LIFE } from './game';

const SIZE = 400;

/** A tap at a point in the drawing's 100 units, on a 400-pixel square. */
const tap = (x: number, y: number, presses = 1) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: true,
  presses,
});

/** A round that started at `start`, with nothing squashed yet. */
const playing = (start: number) => advance(newGame(0), start, tap(1, 1), SIZE);

describe('the Carlcod.es booth', () => {
  it('is the booth of its folder, standing as a cosy cabin', () => {
    expect(booth.id).toBe('carlsargunar');
    expect(booth.name).toBe('Carlcod.es');
    expect(booth.stall).toEqual({ shape: 'cabin', roof: 'violet', trim: 'mint' });
  });
});

describe('the bugs that crawl out of the code', () => {
  it('hatch one after another through the round, and none after it', () => {
    expect(hatchOf(1_000, 0)).toBeGreaterThan(1_000);
    expect(hatchOf(1_000, 1)).toBeGreaterThan(hatchOf(1_000, 0));
    expect(hatchOf(1_000, BUGS_PER_ROUND - 1)).toBeLessThan(1_000 + ROUND);
    expect(hatchOf(1_000, BUGS_PER_ROUND)).toBeGreaterThanOrEqual(1_000 + ROUND);
  });

  it('crawl from one spot to another, never standing still', () => {
    const k = 4;
    const start = bugAt(k, 0);
    const end = bugAt(k, BUG_LIFE);
    expect(Math.hypot(end.x - start.x, end.y - start.y)).toBeGreaterThan(5);
    for (let n = 0; n < BUGS_PER_ROUND; n++) {
      const from = bugAt(n, 0);
      expect(CRAWL_SPOTS.some((s) => Math.hypot(s.x - from.x, s.y - from.y) < 0.01)).toBe(true);
    }
  });

  it('are out only between hatching and escaping, unless fixed', () => {
    const first = hatchOf(0, 0);
    expect(bugsOut(0, first - 1, [])).toEqual([]);
    expect(bugsOut(0, first, []).map((b) => b.k)).toEqual([0]);
    expect(bugsOut(0, first, [0])).toEqual([]);
    expect(bugsOut(0, first + BUG_LIFE, []).map((b) => b.k)).not.toContain(0);
  });

  it('are found under a tap within reach, the nearest first', () => {
    const first = hatchOf(0, 0);
    const at = bugAt(0, 0);
    expect(bugUnder(0, first, at, [])).toBe(0);
    expect(bugUnder(0, first, { x: at.x + REACH - 0.1, y: at.y }, [])).toBe(0);
    expect(bugUnder(0, first, { x: at.x + REACH + 0.1, y: at.y }, [])).toBeUndefined();
    expect(bugUnder(0, first, at, [0])).toBeUndefined();
  });

  it('send one wanderer across the desk at rest, to show what to tap', () => {
    const now = wanderer(10_000);
    expect(now.age).toBeGreaterThanOrEqual(0);
    expect(now.age).toBeLessThan(BUG_LIFE);
    expect(wanderer(10_000 + 50).k).toBe(now.k);
  });
});

describe('a round of squashing bugs', () => {
  it('waits at rest until someone taps, and the first tap starts it', () => {
    expect(advance(newGame(0), 5_000, undefined, SIZE).phase).toBe('rest');
    const g = playing(5_000);
    expect(g.phase).toBe('playing');
    expect(g.roundStart).toBe(5_000);
    expect(g.score).toBe(0);
  });

  it('fixes the bug under a tap for a point, and leaves a tick where it was', () => {
    const g = playing(1_000);
    const when = hatchOf(1_000, 0) + 100;
    const at = bugAt(0, 100);
    const next = advance(g, when, tap(at.x, at.y), SIZE);
    expect(next.score).toBe(1);
    expect(next.fixed).toEqual([0]);
    expect(next.squashes.at(-1)).toMatchObject({ at: when, hit: true });
  });

  it('counts a tap on nothing as a miss, and lets its puff fade', () => {
    const g = advance(playing(1_000), 2_000, tap(2, 2), SIZE);
    expect(g.score).toBe(0);
    expect(g.squashes.at(-1)).toMatchObject({ hit: false });
    expect(advance(g, 2_000 + SQUASH_LIFE, undefined, SIZE).squashes).toEqual([]);
  });

  it('fixes no more bugs than there are taps, nor any bug twice', () => {
    const g = playing(1_000);
    const when = hatchOf(1_000, 0) + 10;
    const at = bugAt(0, 10);
    const twice = advance(g, when, tap(at.x, at.y, 3), SIZE);
    expect(twice.score).toBe(1);
    expect(twice.squashes.filter((s) => s.hit)).toHaveLength(1);
  });

  it('counts the bugs that got away', () => {
    const g = playing(0);
    expect(escaped(g, hatchOf(0, 0) + BUG_LIFE - 1)).toBe(0);
    expect(escaped(g, hatchOf(0, 1) + BUG_LIFE)).toBe(2);
    expect(escaped({ ...g, fixed: [0] }, hatchOf(0, 1) + BUG_LIFE)).toBe(1);
    expect(escaped(newGame(0), 60_000)).toBe(0);
  });

  it('counts the bugs still out when the time is up as got away', () => {
    const g = { ...playing(0), fixed: [0, 1] };
    expect(escaped(g, ROUND - 1)).toBeLessThan(BUGS_PER_ROUND - 2);
    expect(escaped(g, ROUND)).toBe(BUGS_PER_ROUND - 2);
    const over = advance(g, ROUND, undefined, SIZE);
    expect(escaped(over, ROUND)).toBe(BUGS_PER_ROUND - 2);
  });

  it('ends when the time is up, judged before a late frame’s taps', () => {
    const g = playing(0);
    const late = advance(g, ROUND + OVER_HOLD - 1, tap(50, 50), SIZE);
    expect(late.phase).toBe('over');
    expect(late.endedAt).toBe(ROUND);
    expect(late.best).toBe(0);
  });

  it('keeps the best of the visit, and plays again after a moment', () => {
    const g = { ...playing(0), score: 7 };
    const over = advance(g, ROUND, undefined, SIZE);
    expect(over.best).toBe(7);
    expect(advance(over, ROUND + OVER_HOLD - 1, tap(50, 50), SIZE).phase).toBe('over');
    const again = advance(over, ROUND + OVER_HOLD, tap(50, 50), SIZE);
    expect(again).toMatchObject({ phase: 'playing', score: 0, fixed: [], best: 7 });
    expect(escaped(over, ROUND * 3)).toBe(BUGS_PER_ROUND);
  });

  it('starts afresh when time runs backwards', () => {
    const g = { ...playing(5_000), score: 3 };
    expect(advance(g, 1_000, undefined, SIZE)).toEqual(newGame(1_000));
  });
});
