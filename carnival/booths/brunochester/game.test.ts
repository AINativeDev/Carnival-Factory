import { describe, expect, it } from 'vitest';
import {
  CHURROS_PER_ROUND,
  churroAt,
  churrosOut,
  churroUnder,
  demoOut,
  dropped,
  FLIGHT,
  FRYER,
  launchOf,
  pick,
  REACH,
  ROUND,
} from './flight';
import { advance, newGame, OVER_HOLD, POP_LIFE } from './game';

const SIZE = 400;

/** A tap at a point in the drawing's 100 units, on a 400-pixel square. */
const tap = (x: number, y: number, presses = 1) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: true,
  presses,
});

/** A round that started at `start`, with nothing caught yet. */
const playing = (start: number) => advance(newGame(0), start, tap(1, 1), SIZE);

describe('the churros the fryer flips', () => {
  it('fly one after another through the round, all down before it ends', () => {
    expect(launchOf(1_000, 0)).toBeGreaterThan(1_000);
    for (let k = 1; k < CHURROS_PER_ROUND; k++)
      expect(launchOf(1_000, k)).toBeGreaterThan(launchOf(1_000, k - 1));
    expect(launchOf(1_000, CHURROS_PER_ROUND - 1) + FLIGHT).toBeLessThan(1_000 + ROUND);
  });

  it('come faster as the round goes on', () => {
    const first = launchOf(0, 1) - launchOf(0, 0);
    const last = launchOf(0, CHURROS_PER_ROUND - 1) - launchOf(0, CHURROS_PER_ROUND - 2);
    expect(last).toBeLessThan(first);
  });

  it('leave the fryer, rise into the sky and land on the snow, inside the square', () => {
    for (let k = 0; k < 40; k++) {
      const start = churroAt(k, 0);
      expect(start.x).toBeCloseTo(FRYER.x);
      expect(start.y).toBeCloseTo(FRYER.y);
      const top = churroAt(k, FLIGHT / 2);
      expect(top.y).toBeLessThan(35);
      expect(top.y).toBeGreaterThan(5);
      const end = churroAt(k, FLIGHT);
      expect(end.x).toBeGreaterThan(5);
      expect(end.x).toBeLessThan(95);
      expect(end.y).toBeGreaterThan(70);
      expect(churroAt(k, FLIGHT * 2)).toEqual(end);
    }
  });

  it('pick steady numbers from 0 to 1', () => {
    expect(pick(3, 2)).toBe(pick(3, 2));
    for (let k = 0; k < 50; k++) {
      expect(pick(k, 1)).toBeGreaterThanOrEqual(0);
      expect(pick(k, 1)).toBeLessThan(1);
    }
  });

  it('are in the air only between the fryer and the snow, unless caught', () => {
    const first = launchOf(0, 0);
    expect(churrosOut(0, first - 1, [])).toEqual([]);
    expect(churrosOut(0, first, []).map((c) => c.k)).toEqual([0]);
    expect(churrosOut(0, first, [0])).toEqual([]);
    expect(churrosOut(0, first + FLIGHT, []).map((c) => c.k)).not.toContain(0);
  });

  it('are caught by a tap within reach, the nearest first', () => {
    const when = launchOf(0, 0) + 400;
    const at = churroAt(0, 400);
    expect(churroUnder(0, when, at, [])).toBe(0);
    expect(churroUnder(0, when, { x: at.x + REACH - 0.1, y: at.y }, [])).toBe(0);
    expect(churroUnder(0, when, { x: at.x + REACH + 0.1, y: at.y }, [])).toBeUndefined();
    expect(churroUnder(0, when, at, [0])).toBeUndefined();
  });

  it('count the ones that fell in the snow uncaught', () => {
    expect(dropped(0, launchOf(0, 0) + FLIGHT - 1, [])).toBe(0);
    expect(dropped(0, launchOf(0, 1) + FLIGHT, [])).toBe(2);
    expect(dropped(0, launchOf(0, 1) + FLIGHT, [1])).toBe(1);
    expect(dropped(0, ROUND, [])).toBe(CHURROS_PER_ROUND);
  });

  it('keep a few flying for show while nobody plays', () => {
    expect(demoOut(0).length).toBe(1);
    for (const time of [5_000, 12_345, 60_000]) {
      const out = demoOut(time);
      expect(out.length).toBeGreaterThanOrEqual(1);
      expect(out.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('a round of catching churros', () => {
  it('waits at rest until someone taps, and the first tap starts it', () => {
    expect(advance(newGame(0), 5_000, undefined, SIZE).phase).toBe('rest');
    expect(advance(newGame(0), 5_000, { ...tap(5, 5), presses: 0 }, SIZE).phase).toBe('rest');
    const g = playing(5_000);
    expect(g.phase).toBe('playing');
    expect(g.roundStart).toBe(5_000);
    expect(g.score).toBe(0);
    expect(g.pops).toHaveLength(1);
  });

  it('catches the churro under a tap for a point, and leaves a "+1" where it was', () => {
    const g = playing(1_000);
    const when = launchOf(1_000, 0) + 300;
    const at = churroAt(0, 300);
    const next = advance(g, when, tap(at.x, at.y), SIZE);
    expect(next.score).toBe(1);
    expect(next.caught).toEqual([0]);
    expect(next.pops.at(-1)).toMatchObject({ at: when, caught: true });
  });

  it('counts a tap on nothing as a miss, and lets its puff fade', () => {
    const g = advance(playing(1_000), 1_200, tap(2, 2), SIZE);
    expect(g.score).toBe(0);
    expect(g.pops.at(-1)).toMatchObject({ caught: false });
    expect(advance(g, 1_200 + POP_LIFE, undefined, SIZE).pops).toEqual([]);
  });

  it('catches no more churros than there are taps, nor any churro twice', () => {
    const g = playing(1_000);
    const when = launchOf(1_000, 0) + 10;
    const at = churroAt(0, 10);
    const thrice = advance(g, when, tap(at.x, at.y, 3), SIZE);
    expect(thrice.score).toBe(1);
    expect(thrice.pops.filter((p) => p.caught)).toHaveLength(1);
  });

  it('ends when the time is up, judged before a late frame’s taps, and keeps the best', () => {
    const g = { ...playing(0), score: 7 };
    const late = advance(g, ROUND + OVER_HOLD - 1, tap(50, 50), SIZE);
    expect(late.phase).toBe('over');
    expect(late.endedAt).toBe(ROUND);
    expect(late.best).toBe(7);
    expect(advance(late, ROUND + OVER_HOLD, undefined, SIZE).best).toBe(7);
  });

  it('plays again on a tap once the end has shown, keeping the best', () => {
    const over = advance({ ...playing(0), score: 4 }, ROUND, undefined, SIZE);
    const again = advance(over, ROUND + OVER_HOLD, tap(50, 50), SIZE);
    expect(again.phase).toBe('playing');
    expect(again.score).toBe(0);
    expect(again.caught).toEqual([]);
    expect(again.best).toBe(4);
  });

  it('starts afresh when time runs backwards, as on a new visit', () => {
    const g = advance(playing(5_000), 1_000, undefined, SIZE);
    expect(g.phase).toBe('rest');
    expect(g.last).toBe(1_000);
  });
});
