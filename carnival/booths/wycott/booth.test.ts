import { describe, expect, it } from 'vitest';
import booth from './booth';
import {
  advance,
  BURST_MS,
  type Game,
  IDLE_MS,
  newGame,
  ORDERS,
  orderFor,
  REST_MS,
  tap,
} from './game';
import { JAR_SPOTS, MUG_SPOTS, targetAt } from './layout';

const SIZE = 200;

/** A finger over the point (x, y) in the drawing's 0 to 100 units, tapping `presses` times. */
function finger(x: number, y: number, presses = 1) {
  return { x: (x * SIZE) / 100, y: (y * SIZE) / 100, down: presses > 0, presses };
}

function spot(spots: readonly { x: number; y: number }[], n: number) {
  const found = spots.at(n);
  if (!found) throw new Error(`no spot ${String(n)}`);
  return found;
}

/** Taps the mug and the flavour the current order asks for, at `time`. */
function serve(game: Game, time: number): Game {
  const order = orderFor(game.orders);
  const mug = spot(MUG_SPOTS, order.mug);
  const jar = spot(JAR_SPOTS, order.flavour);
  const chosen = advance(game, time, finger(mug.x, mug.y), SIZE);
  return advance(chosen, time + 1, finger(jar.x, jar.y), SIZE);
}

describe('the booth', () => {
  it('is the folder owner’s, on an alpine chalet', () => {
    expect(booth.id).toBe('wycott');
    expect(booth.stall?.shape).toBe('chalet');
  });
});

describe('orders', () => {
  it('ask for one of the four mugs and one of the three flavours', () => {
    for (let n = 0; n < 24; n++) {
      const order = orderFor(n);
      expect(order.mug).toBeGreaterThanOrEqual(0);
      expect(order.mug).toBeLessThan(4);
      expect(order.flavour).toBeGreaterThanOrEqual(0);
      expect(order.flavour).toBeLessThan(3);
    }
  });

  it('never ask for the same mug twice in a row', () => {
    for (let n = 0; n < 24; n++) expect(orderFor(n + 1).mug).not.toBe(orderFor(n).mug);
  });

  it('use every flavour', () => {
    const flavours = new Set([0, 1, 2, 3, 4, 5].map((n) => orderFor(n).flavour));
    expect(flavours.size).toBe(3);
  });
});

describe('the counter', () => {
  it('finds the mug or flavour jar under a point, and nothing between them', () => {
    expect(targetAt(spot(MUG_SPOTS, 2).x, spot(MUG_SPOTS, 2).y)).toEqual({ kind: 'mug', index: 2 });
    expect(targetAt(spot(JAR_SPOTS, 1).x, spot(JAR_SPOTS, 1).y)).toEqual({
      kind: 'flavour',
      index: 1,
    });
    expect(targetAt(5, 95)).toBeUndefined();
  });
});

describe('a game', () => {
  it('waits for a tap at rest, and the first tap on a mug starts it and picks the mug', () => {
    let game = advance(newGame(0), 1_000, undefined, SIZE);
    expect(game.phase).toBe('idle');
    const mug = spot(MUG_SPOTS, 1);
    game = advance(game, 2_000, finger(mug.x, mug.y), SIZE);
    expect(game.phase).toBe('playing');
    expect(game.startedAt).toBe(2_000);
    expect(game.chosen).toBe(1);
    expect(game.pouredAt).toBe(2_000);
  });

  it('serves an order when the mug and flavour match it, and hands out the next', () => {
    const game = serve(newGame(0), 1_000);
    expect(game.served).toBe(1);
    expect(game.orders).toBe(1);
    expect(game.chosen).toBeNull();
    expect(game.servedAt).toBe(1_001);
    expect(game.bursts.at(-1)?.kind).toBe('yay');
  });

  it('spills a wrong order, and asks for a mug before a flavour', () => {
    const order = orderFor(0);
    const wrongMug = spot(MUG_SPOTS, (order.mug + 1) % 4);
    const jar = spot(JAR_SPOTS, order.flavour);
    let game = advance(newGame(0), 1_000, finger(wrongMug.x, wrongMug.y), SIZE);
    game = advance(game, 1_100, finger(jar.x, jar.y), SIZE);
    expect(game.served).toBe(0);
    expect(game.chosen).toBeNull();
    expect(game.bursts.at(-1)?.kind).toBe('oops');

    game = advance(game, 1_200, finger(jar.x, jar.y), SIZE);
    expect(game.served).toBe(0);
    expect(game.bursts.at(-1)?.kind).toBe('oops');
    expect(game.orders).toBe(0);
  });

  it('wrongs a right mug with the wrong flavour too', () => {
    const order = orderFor(0);
    const mug = spot(MUG_SPOTS, order.mug);
    const jar = spot(JAR_SPOTS, (order.flavour + 1) % 3);
    let game = advance(newGame(0), 1_000, finger(mug.x, mug.y), SIZE);
    game = advance(game, 1_100, finger(jar.x, jar.y), SIZE);
    expect(game.served).toBe(0);
    expect(game.bursts.at(-1)?.kind).toBe('oops');
  });

  it('sings a burst of notes where a tap lands on neither', () => {
    const game = advance(newGame(0), 1_000, finger(5, 95), SIZE);
    expect(game.phase).toBe('playing');
    expect(game.bursts).toEqual([{ x: 5, y: 95, at: 1_000, kind: 'notes' }]);
  });

  it('ends after three orders, keeping the fastest round of the visit', () => {
    let game = newGame(0);
    for (let n = 0; n < ORDERS; n++) game = serve(game, 1_000 + n * 2_000);
    expect(game.phase).toBe('done');
    expect(game.finishedAt).toBe(5_001);
    expect(game.best).toBe(4_001);

    // A tap too soon after the end does nothing; a later one starts again.
    expect(advance(game, 5_100, finger(5, 95), SIZE).phase).toBe('done');
    game = advance(game, 5_001 + REST_MS, finger(5, 95), SIZE);
    expect(game.phase).toBe('playing');
    expect(game.served).toBe(0);
    expect(game.bursts).toEqual([]);

    // A slower round keeps the faster best; a quicker one replaces it.
    const start = game.last;
    for (let n = 0; n < ORDERS; n++) game = serve(game, start + 1_000 + n * 3_000);
    expect(game.best).toBe(4_001);
    game = advance(game, game.last + REST_MS, finger(5, 95), SIZE);
    const again = game.last;
    for (let n = 0; n < ORDERS; n++) game = serve(game, again + n * 100);
    expect(game.best).toBe(201);
  });

  it('counts every press a late frame carries', () => {
    const game = advance(newGame(0), 1_000, finger(5, 95, 3), SIZE);
    expect(game.bursts).toHaveLength(3);
  });

  it('lets old bursts fade away, keeping only a few', () => {
    let game = newGame(0);
    for (let n = 0; n < 12; n++) game = tap(game, undefined, { x: n, y: 0 }, 1_000);
    expect(game.bursts.length).toBeLessThanOrEqual(8);
    game = advance(game, 1_000 + BURST_MS + 1, undefined, SIZE);
    expect(game.bursts).toEqual([]);
  });

  it('goes back to rest when a round is left alone', () => {
    let game = advance(newGame(0), 1_000, finger(5, 95), SIZE);
    game = advance(game, 1_000 + IDLE_MS - 1, undefined, SIZE);
    expect(game.phase).toBe('playing');
    game = advance(game, 1_000 + IDLE_MS + 1, undefined, SIZE);
    expect(game.phase).toBe('idle');
    expect(game.served).toBe(0);
  });

  it('starts afresh, keeping the best, if time runs backwards', () => {
    const best = { ...newGame(0), best: 3_000, last: 9_000, served: 2 };
    const game = advance(best, 10, undefined, SIZE);
    expect(game.served).toBe(0);
    expect(game.best).toBe(3_000);
    expect(game.last).toBe(10);
  });
});
