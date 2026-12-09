import { describe, expect, it } from 'vitest';
import { advance, AFTERGLOW, clockOf, CREDITS, type Game, newGame, ROUND } from './game';
import { targetsAt } from './targets';
import { FRAME, play, SIZE, tap } from './test-frames';

/** A round that started at `time` 0 and has ended, a second or so after its result showed. */
const ended = (): Game => play(advance(newGame(0), FRAME, tap(50, 96), SIZE), ROUND + CREDITS);

/** The rails' targets, with the present left out, as they stand at `time`. */
const rails = (game: Game, time: number) =>
  targetsAt(...clockOf(game, time)).filter((t) => t.kind !== 'present');

describe('the targets after a round', () => {
  it('stay where they are when the visitor plays again, so the opening tap hits what it aimed at', () => {
    const game = ended();
    const time = game.last + FRAME;
    const before = rails(game, time);
    const star = before.find((t) => t.kind === 'star' && t.x > 25 && t.x < 75);
    if (!star) throw new Error('no star in the window');
    const again = advance(game, time, tap(star.x, star.y), SIZE);
    expect(again.phase).toBe('playing');
    expect(again.hits).toBe(1);
    expect(rails(again, time)).toEqual(before);
    expect(again.pops.at(-1)).toMatchObject({ x: star.x, y: star.y });
  });

  it('stay where they are when the gallery goes back to rest', () => {
    const game = ended();
    const time = game.endedAt + AFTERGLOW;
    const resting = advance(game, time, undefined, SIZE);
    expect(resting.phase).toBe('idle');
    for (const [n, target] of rails(resting, time).entries())
      expect(target.x).toBeCloseTo(rails(game, time)[n]?.x ?? NaN);
  });
});
