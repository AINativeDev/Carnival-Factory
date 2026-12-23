import { describe, expect, it } from 'vitest';
import {
  advance,
  busyCat,
  type Game,
  newGame,
  orderOf,
  OVER_HOLD,
  ROUND,
  SERVE_LIFE,
} from './game';
import { CAULDRONS } from './stand';

const SIZE = 400;

/** A tap on cauldron `n`, on a 400-pixel square, or on the sky when there's no `n`. */
function tapOn(n?: number) {
  const c = (n === undefined ? undefined : CAULDRONS.at(n)) ?? { x: 50, y: 5 };
  return { x: (c.x * SIZE) / 100, y: (c.y * SIZE) / 100, down: true, presses: 1 };
}

/** The game after the first tap, on the sky, started a round at 1 s. */
const started = (): Game => advance(newGame(0), 1_000, tapOn(), SIZE);

describe('the orders', () => {
  it('asks for every flavour, never the same one twice running', () => {
    const orders = Array.from({ length: 12 }, (_, n) => orderOf(n));
    expect(new Set(orders)).toEqual(new Set([0, 1, 2]));
    orders.slice(1).forEach((o, n) => {
      expect(o).not.toBe(orders[n]);
    });
  });
});

describe('a round of serving', () => {
  it('waits at rest until someone taps, then starts a round', () => {
    let g = advance(newGame(0), 5_000, undefined, SIZE);
    expect(g.phase).toBe('rest');
    g = advance(g, 6_000, tapOn(), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.roundStart).toBe(6_000);
    expect(g.serves).toHaveLength(0);
  });

  it('serves a mug from the matching cauldron and moves on to the next order', () => {
    let g = started();
    const want = orderOf(0);
    g = advance(g, 1_100, tapOn(want), SIZE);
    expect(g.score).toBe(1);
    expect(g.orders).toBe(1);
    expect(g.serves.at(-1)).toMatchObject({ at: 1_100, cauldron: want, right: true });
  });

  it('counts a mug of the wrong flavour as a mix-up, keeping the order', () => {
    let g = started();
    const wrong = (orderOf(0) + 1) % 3;
    g = advance(g, 1_100, tapOn(wrong), SIZE);
    expect(g.score).toBe(0);
    expect(g.orders).toBe(0);
    expect(g.serves.at(-1)).toMatchObject({ cauldron: wrong, right: false });
  });

  it('serves only one mug a tap, however many presses a frame carries', () => {
    let g = started();
    g = advance(g, 1_100, { ...tapOn(orderOf(0)), presses: 4 }, SIZE);
    expect(g.score).toBe(1);
  });

  it('ends on time, even when the frame comes late, and keeps the best', () => {
    let g = advance(started(), 1_100, tapOn(orderOf(0)), SIZE);
    const late = 1_000 + ROUND + 400;
    g = advance(g, late, tapOn(orderOf(1)), SIZE);
    expect(g.phase).toBe('over');
    expect(g.endedAt).toBe(1_000 + ROUND);
    expect(g.score).toBe(1);
    expect(g.best).toBe(1);
  });

  it('plays again on a tap once the end has had a moment, from zero', () => {
    let g = advance(started(), 1_100, tapOn(orderOf(0)), SIZE);
    const end = 1_000 + ROUND;
    g = advance(g, end + 10, tapOn(), SIZE);
    expect(g.phase).toBe('over');
    g = advance(g, end + OVER_HOLD, tapOn(), SIZE);
    expect(g).toMatchObject({ phase: 'playing', score: 0, orders: 0, best: 1 });
  });

  it('forgets old mugs, and starts over if time runs backwards', () => {
    let g = advance(started(), 1_100, tapOn(0), SIZE);
    g = advance(g, 1_100 + SERVE_LIFE, undefined, SIZE);
    expect(g.serves).toHaveLength(0);
    expect(advance(g, 500, undefined, SIZE)).toEqual(newGame(500));
  });
});

describe('a cat busy serving a tap', () => {
  it('is the cat whose cauldron was tapped, until its mug has gone', () => {
    const g = advance(started(), 1_100, tapOn(2), SIZE);
    expect(busyCat(g, 2, 1_200)).toBeCloseTo(100 / SERVE_LIFE);
    expect(busyCat(g, 0, 1_200)).toBeUndefined();
    expect(busyCat(g, 2, 1_100 + SERVE_LIFE)).toBeUndefined();
  });
});
