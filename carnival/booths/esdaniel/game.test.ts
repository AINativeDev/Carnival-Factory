import { describe, expect, it } from 'vitest';
import { applePoints } from './apples';
import { advance, type Game, newGame, OVER_HOLD, party, REGROW, ROUND } from './game';
import { cartAt } from './hops';

const SIZE = 400;

/** A tap at a point in the drawing's 100 units, on a 400-pixel square. */
const tap = (x: number, y: number, presses = 1) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: true,
  presses,
});

/** Where apple `n` is at `time` in `game`. */
function appleAt(game: Game, time: number, n: number) {
  const p = applePoints(cartAt(game.hops, time), time).at(n);
  if (!p) throw new Error(`no apple ${String(n)}`);
  return p;
}

describe('a round of spells', () => {
  it('waits at rest, the cart hopping on its own, until someone taps', () => {
    let g = newGame(0);
    g = advance(g, 9_000, undefined, SIZE);
    expect(g.phase).toBe('rest');
    expect(cartAt(g.hops, 9_000).hop).toBeGreaterThan(0);
  });

  it('starts on the first tap, and a tap on an apple casts its spell there', () => {
    let g = advance(newGame(0), 1_000, undefined, SIZE);
    const p = appleAt(g, 1_016, 2);
    g = advance(g, 1_016, tap(p.x, p.y), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.score).toBe(1);
    expect(g.casts).toHaveLength(1);
    expect(g.casts[0]).toMatchObject({ at: 1_016, spell: 'Cocoa never cools!' });
    expect(g.apples[2]).toEqual({ pickedAt: 1_016, eaten: 1 });
  });

  it('counts a miss as a sparkle, not a spell', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.score).toBe(0);
    expect(g.casts[0]?.spell).toBeUndefined();
    g = advance(g, 1_100, tap(2, 2), SIZE);
    expect(g.casts).toHaveLength(2);
  });

  it('grows a picked apple back before it can be picked again', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    const p = appleAt(g, 1_100, 0);
    g = advance(g, 1_100, tap(p.x, p.y, 3), SIZE);
    expect(g.score).toBe(1);
    const q = appleAt(g, 1_200, 0);
    g = advance(g, 1_200, tap(q.x, q.y), SIZE);
    expect(g.score).toBe(1);
    const r = appleAt(g, 1_100 + REGROW, 0);
    g = advance(g, 1_100 + REGROW, tap(r.x, r.y), SIZE);
    expect(g.score).toBe(2);
  });

  it('misses an apple while the cart is in its puff', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    const leaving = 1_000 + g.hops.period - 60;
    const p = appleAt(g, leaving, 1);
    g = advance(g, leaving, tap(p.x, p.y), SIZE);
    expect(g.score).toBe(0);
  });

  it('ends the round on time, even when the frame comes late, and keeps the best', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    const p = appleAt(g, 1_050, 4);
    g = advance(g, 1_050, tap(p.x, p.y), SIZE);
    const late = 1_000 + ROUND + 500;
    const q = appleAt(g, late, 3);
    g = advance(g, late, tap(q.x, q.y), SIZE);
    expect(g.phase).toBe('over');
    expect(g.endedAt).toBe(1_000 + ROUND);
    expect(g.score).toBe(1);
    expect(g.best).toBe(1);
  });

  it('plays again on a tap once the score has had a moment, starting from zero', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    const p = appleAt(g, 1_050, 4);
    g = advance(g, 1_050, tap(p.x, p.y), SIZE);
    const end = 1_000 + ROUND;
    g = advance(g, end + 10, tap(2, 2), SIZE);
    expect(g.phase).toBe('over');
    g = advance(g, end + OVER_HOLD, tap(2, 2), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.score).toBe(0);
    expect(g.best).toBe(1);
    expect(g.roundStart).toBe(end + OVER_HOLD);
  });

  it('forgets old sparkles, and starts over if time runs backwards', () => {
    let g = advance(newGame(0), 1_000, tap(2, 2), SIZE);
    g = advance(g, 9_000, undefined, SIZE);
    expect(g.casts).toHaveLength(0);
    g = advance(g, 500, undefined, SIZE);
    expect(g).toEqual(newGame(500));
  });
});

describe('the party a spell starts', () => {
  it('is strongest just after a spell and fades away', () => {
    let g = advance(newGame(0), 1_000, undefined, SIZE);
    expect(party(g, 1_000)).toBe(0);
    const p = appleAt(g, 1_016, 0);
    g = advance(g, 1_016, tap(p.x, p.y), SIZE);
    expect(party(g, 1_016)).toBe(1);
    expect(party(g, 2_000)).toBeGreaterThan(0);
    expect(party(g, 2_000)).toBeLessThan(1);
    expect(party(g, 9_000)).toBe(0);
  });
});
