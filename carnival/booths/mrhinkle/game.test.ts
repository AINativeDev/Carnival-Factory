import { describe, expect, it } from 'vitest';
import { COUNTDOWN, CYCLE, FLIGHT, PAD, REST } from './flight';
import { advance, BURST_FOR, catchUp, newGame, onRocket } from './game';
import { DROP_FROM, DROPS, presentAt, presentHit, presentsAt, SINK, SNOWLINE } from './presents';

const tapAt = (x: number, y: number, presses = 1) => ({ x, y, down: true, presses });

describe('launching', () => {
  it('starts the first countdown at once, with nothing caught', () => {
    const game = newGame(1_000);
    expect(game.liftoff).toBe(1_000 + COUNTDOWN);
    expect(game.caught).toBe(0);
  });

  it('launches again by itself after each touchdown and rest', () => {
    const start = newGame(0);
    const landed = catchUp(start, start.liftoff + FLIGHT + 10);
    expect(landed.landedAt).toBe(start.liftoff + FLIGHT);
    expect(landed.liftoff).toBe(start.liftoff);
    const next = catchUp(landed, start.liftoff + FLIGHT + REST + 1);
    expect(next.liftoff).toBe(start.liftoff + CYCLE);
    const muchLater = catchUp(start, start.liftoff + CYCLE * 3 + FLIGHT + REST + 1);
    expect(muchLater.liftoff).toBe(start.liftoff + CYCLE * 4);
    expect(muchLater.landedAt).toBe(start.liftoff + CYCLE * 3 + FLIGHT);
  });

  it('knows the rocket on the pad from the gantry round it', () => {
    expect(onRocket(PAD)).toBe(true);
    expect(onRocket({ x: PAD.x + 10, y: PAD.y })).toBe(false);
    expect(onRocket({ x: PAD.x, y: PAD.y + 14 })).toBe(false);
  });

  it('lifts off at once when the rocket on the pad is tapped', () => {
    const game = advance(newGame(0), 100, tapAt(PAD.x, PAD.y), 100);
    expect(game.liftoff).toBe(100);
    expect(game.bursts).toHaveLength(1);
  });

  it('reads the pointer in the drawing’s 100 units, whatever the size', () => {
    const game = advance(newGame(0), 100, tapAt(PAD.x * 4, PAD.y * 4), 400);
    expect(game.look).toEqual(PAD);
    expect(game.liftoff).toBe(100);
    expect(advance(game, 120, undefined, 400).look).toBeUndefined();
  });

  it('leaves the countdown alone when the tap misses the rocket', () => {
    const game = advance(newGame(0), 100, tapAt(90, 10), 100);
    expect(game.liftoff).toBe(COUNTDOWN);
    expect(game.bursts[0]?.caught).toBe(false);
  });

  it('starts afresh when time runs backwards', () => {
    const game = advance(advance(newGame(5_000), 6_000, undefined, 100), 10, undefined, 100);
    expect(game.liftoff).toBe(10 + COUNTDOWN);
  });

  it('lets sparkles fade after a while', () => {
    const game = advance(newGame(0), 100, tapAt(90, 10), 100);
    expect(advance(game, 100 + BURST_FOR + 1, undefined, 100).bursts).toEqual([]);
  });
});

describe('catching presents', () => {
  it('drops presents from the rocket that drift down and sink into the snow', () => {
    expect(presentAt(0, DROP_FROM - 1)).toBeUndefined();
    const falling = presentAt(0, DROP_FROM + 100);
    const lower = presentAt(0, DROP_FROM + 1_000);
    expect(falling?.sunk).toBe(0);
    expect(lower?.y).toBeGreaterThan(falling?.y ?? 0);
    expect(presentAt(0, 30_000)).toBeUndefined();
    const landing = Array.from({ length: 400 }, (_, k) => presentAt(0, DROP_FROM + k * 25)).find(
      (p) => p && p.sunk > 0,
    );
    expect(landing?.y).toBe(SNOWLINE);
    expect(landing?.sunk).toBeLessThanOrEqual(1);
    expect(SINK).toBeGreaterThan(0);
  });

  it('drops every present before the next countdown begins', () => {
    for (let n = 0; n < DROPS; n++) expect(presentAt(n, FLIGHT + REST)).toBeUndefined();
    expect(presentsAt(DROP_FROM + 5_000, []).length).toBeLessThan(DROPS);
  });

  it('catches a falling present with a tap on it, once', () => {
    const start = newGame(0);
    const since = DROP_FROM + 700;
    const target = presentsAt(since, []).at(0);
    expect(target).toBeDefined();
    if (!target) return;
    const time = start.liftoff + since;
    const flying = catchUp(start, time - 16);
    const caught = advance(flying, time, tapAt(target.x, target.y), 100);
    expect(caught.caught).toBe(1);
    expect(caught.taken).toEqual([target.n]);
    expect(caught.bursts.at(-1)?.caught).toBe(true);
    expect(presentHit(since, caught.taken, target)?.n).not.toBe(target.n);
    const again = advance(caught, time + 1, tapAt(target.x, target.y), 100);
    expect(again.taken.filter((n) => n === target.n)).toHaveLength(1);
  });

  it('catches a present by its parachute as well as its box', () => {
    const since = DROP_FROM + 100;
    const present = presentsAt(since, []).at(0);
    expect(present).toBeDefined();
    if (!present) return;
    const { x, y } = present;
    for (const at of [
      { x, y: y - 8.5 },
      { x: x - 4.5, y: y - 6.5 },
      { x: x + 4.5, y: y - 6.5 },
      { x: x + 1.4, y: y + 1.1 },
    ])
      expect(presentHit(since, [], at)?.n).toBe(present.n);
    expect(presentHit(since, [], { x, y: y - 12 })).toBeUndefined();
  });

  it('misses with a tap on the open sky, and the count stays', () => {
    const start = newGame(0);
    const time = start.liftoff + DROP_FROM + 700;
    const missed = advance(catchUp(start, time - 16), time, tapAt(2, 2), 100);
    expect(missed.caught).toBe(0);
    expect(missed.bursts.at(-1)?.caught).toBe(false);
  });

  it('keeps the visit’s count across flights, with each flight’s presents fresh', () => {
    const start = { ...newGame(0), caught: 3, taken: [0, 1] };
    const later = catchUp(start, start.liftoff + CYCLE + 10);
    expect(later.caught).toBe(3);
    expect(later.taken).toEqual([]);
  });
});
