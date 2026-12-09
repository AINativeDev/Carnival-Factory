import { describe, expect, it } from 'vitest';
import booth, { aimOf } from './booth';
import {
  advance,
  AFTERGLOW,
  clockOf,
  CREDITS,
  multiplier,
  newGame,
  prizeFor,
  ROUND,
  type Game,
} from './game';
import { targetsAt } from './targets';
import { FRAME, hold, play, SIZE, tap } from './test-frames';

/** A duck well inside the window `seconds` into a round, to aim at. */
function duckAt(seconds: number) {
  const duck = targetsAt(seconds).find((t) => t.kind === 'duck' && t.x > 25 && t.x < 75);
  if (!duck) throw new Error('no duck in the window');
  return duck;
}

/** A round just started by a tap on an empty bit of the counter, at `time` 0. */
const started = (): Game => advance(newGame(0), FRAME, tap(50, 96), SIZE);

describe('the booth', () => {
  it('is the shooting gallery, on a striped market stall', () => {
    expect(booth.id).toBe('tommyd-commits');
    expect(booth.name).toBe('Shooting Gallery');
    expect(booth.stall?.shape).toBe('stall');
  });
});

describe('a round', () => {
  it('waits at rest until the first tap, which starts it and counts as a shot', () => {
    const resting = play(newGame(0), 2000, hold(50, 50));
    expect(resting.phase).toBe('idle');
    expect(resting.shots).toBe(0);
    const game = started();
    expect(game.phase).toBe('playing');
    expect(game.shots).toBe(1);
    expect(game.hits).toBe(0);
    expect(game.pops.at(0)?.points).toBe(0);
  });

  it('knocks down a target it hits, and scores its points', () => {
    const game = started();
    const seconds = (game.last + FRAME - game.start) / 1000;
    const duck = duckAt(seconds);
    const shot = advance(game, game.last + FRAME, tap(duck.x, duck.y), SIZE);
    expect(shot.hits).toBe(1);
    expect(shot.score).toBe(duck.points);
    expect(shot.best).toBe(duck.points);
    expect(shot.knocks).toContainEqual({ lane: duck.lane, slot: duck.slot, at: shot.last });
    expect(shot.pops.at(-1)).toMatchObject({ points: duck.points, times: 1, kind: 'duck' });
  });

  it('lets a second press on the same spot miss, as the target is already down', () => {
    const game = started();
    const duck = duckAt((game.last + FRAME - game.start) / 1000);
    const shot = advance(game, game.last + FRAME, tap(duck.x, duck.y, 2), SIZE);
    expect(shot.shots).toBe(3);
    expect(shot.hits).toBe(1);
    expect(shot.combo).toBe(0);
  });

  it('doubles and triples the points for hits in a row', () => {
    expect([1, 2, 3, 5, 6, 9].map(multiplier)).toEqual([1, 1, 2, 2, 3, 3]);
    let game = { ...started(), combo: 2 };
    const duck = duckAt((game.last + FRAME - game.start) / 1000);
    game = advance(game, game.last + FRAME, tap(duck.x, duck.y), SIZE);
    expect(game.score).toBe(duck.points * 2);
  });

  it('aims and fires with the arrow keys and Space too', () => {
    const moved = advance(newGame(0), FRAME, undefined, SIZE, ['left', 'up']);
    expect(moved.aim.x).toBeLessThan(newGame(0).aim.x);
    expect(moved.aim.y).toBeLessThan(newGame(0).aim.y);
    const far = advance(newGame(0), FRAME, undefined, SIZE, Array(30).fill('right'));
    expect(far.aim.x).toBeLessThanOrEqual(88);
    const down = advance(newGame(0), FRAME, undefined, SIZE, ['down', 'down']);
    expect(down.aim.y).toBeGreaterThan(newGame(0).aim.y);
    const fired = advance(newGame(0), FRAME, undefined, SIZE, ['space', 'enter']);
    expect(fired.phase).toBe('playing');
    expect(fired.shots).toBe(2);
  });

  it('keeps the arrow keys and the sights together while the pointer rests on the gallery', () => {
    const resting = advance(newGame(0), FRAME, hold(30, 40), SIZE);
    expect(resting.aim).toEqual({ x: 30, y: 40 });
    const nudged = advance(resting, FRAME * 2, hold(30, 40), SIZE, ['right']);
    expect(aimOf(nudged, FRAME * 2, true)).toEqual({ x: 35, y: 40 });
    const fired = advance(nudged, FRAME * 3, hold(30, 40), SIZE, ['space']);
    expect(fired.pops.at(-1)).toMatchObject({ x: 35, y: 40 });
    expect(advance(fired, FRAME * 4, hold(60, 50), SIZE).aim).toEqual({ x: 60, y: 50 });
  });

  it("keeps the sights and the corks in the targets' window, never on the elf below", () => {
    const resting = advance(newGame(0), FRAME, hold(15, 90), SIZE);
    expect(resting.aim).toEqual({ x: 15, y: 72 });
    const fired = advance(resting, FRAME * 2, tap(15, 90), SIZE);
    expect(fired.pops.at(-1)).toMatchObject({ x: 15, y: 72 });
    expect(advance(fired, FRAME * 3, hold(2, 5), SIZE).aim).toEqual({ x: 12, y: 18 });
  });

  it('judges the opening tap against the targets the visitor saw', () => {
    const resting = play(newGame(0), 1000);
    const time = resting.last + FRAME;
    const duck = duckAt((time - resting.start) / 1000);
    const game = advance(resting, time, tap(duck.x, duck.y), SIZE);
    expect(game.phase).toBe('playing');
    expect(game.hits).toBe(1);
  });

  it('carries the targets on from rest into the round, so the opening knock stays put', () => {
    const resting = play(newGame(0), 8000);
    const time = resting.last + FRAME;
    const before = targetsAt(...clockOf(resting, time));
    const present = before.find((t) => t.kind === 'present');
    if (!present) throw new Error('no present on the wire');
    const game = advance(resting, time, tap(present.x, present.y), SIZE);
    expect(game.hits).toBe(1);
    const after = targetsAt(...clockOf(game, time));
    expect(after).toEqual(before);
    expect(game.knocks).toContainEqual({ lane: -1, slot: present.slot, at: time });
    expect(game.pops.at(-1)).toMatchObject({ x: present.x, y: present.y });
  });

  it('fires each Space at the aim the keys before it reached', () => {
    const game = started();
    const time = game.last + FRAME;
    const duck = duckAt((time - game.start) / 1000);
    const aimed = { ...game, aim: { x: duck.x, y: duck.y } };
    const shot = advance(aimed, time, undefined, SIZE, ['space', 'right', 'right']);
    expect(shot.hits).toBe(1);
    expect(shot.aim.x).toBeCloseTo(duck.x + 10);
  });

  it('settles a round that ended long before a late frame, then lets its tap play again', () => {
    const game = started();
    const again = advance(game, game.start + ROUND + CREDITS + 2000, tap(50, 96), SIZE);
    expect(again.phase).toBe('playing');
    expect(again.shots).toBe(1);
    expect(advance(game, game.start + ROUND + AFTERGLOW + 2000, undefined, SIZE).phase).toBe(
      'idle',
    );
  });

  it('ends when the time is up, and plays again on a tap once the result has shown', () => {
    const ended = play(started(), ROUND + 500);
    expect(ended.phase).toBe('ended');
    expect(ended.endedAt).toBe(ended.start + ROUND);
    const tooSoon = advance(ended, ended.last + 1, tap(50, 96), SIZE);
    expect(tooSoon.phase).toBe('ended');
    expect(play(tooSoon, 100).phase).toBe('ended');
    const again = advance(ended, ended.endedAt + CREDITS + 100, tap(50, 96), SIZE);
    expect(again.phase).toBe('playing');
    expect(again.score).toBe(0);
  });

  it('goes back to rest a while after the end, still keeping the best score', () => {
    const ended: Game = { ...play(started(), ROUND + 100), best: 90 };
    const resting = play(ended, AFTERGLOW);
    expect(resting.phase).toBe('idle');
    expect(resting.best).toBe(90);
    expect(play(ended, AFTERGLOW / 2).phase).toBe('ended');
  });

  it('keeps the best score of the visit across rounds', () => {
    const ended: Game = { ...play(started(), ROUND + 100), score: 120, best: 120 };
    const again = advance(ended, ended.endedAt + CREDITS + 100, tap(50, 96), SIZE);
    expect(again.best).toBe(120);
  });

  it('forgets old pops and lets knocked targets stand again', () => {
    const game = { ...started(), knocks: [{ lane: 0, slot: 0, at: 0 }] };
    const later = play(game, 5000);
    expect(later.pops).toHaveLength(0);
    expect(later.knocks).toHaveLength(0);
  });

  it('starts afresh when time runs backwards, as a new visit', () => {
    const game = { ...started(), last: 5000 };
    expect(advance(game, 10, undefined, SIZE).phase).toBe('idle');
  });
});

describe('the prizes', () => {
  it('grow with the score', () => {
    expect(prizeFor(0)).toBeUndefined();
    expect(prizeFor(20)?.name).toBe('a candy cane');
    expect(prizeFor(250)?.name).toBe('a snow globe');
    expect(prizeFor(500)?.name).toBe('a plush reindeer');
    expect(prizeFor(900)?.name).toBe('the giant polar bear');
  });
});
