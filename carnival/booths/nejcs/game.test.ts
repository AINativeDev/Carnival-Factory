import { describe, expect, it } from 'vitest';
import { PICK_LIFE } from './flight';
import {
  advance,
  cheer,
  newGame,
  OVER_HOLD,
  picksAt,
  REGROW,
  ripeness,
  ROUND,
  showOff,
  TAP_LIFE,
  wanted,
} from './game';
import { orderFor, TREE_APPLES } from './orchard';

const SIZE = 400;

/** A tap at a point in the drawing's 100 units, on a 400-pixel square. */
const tap = (x: number, y: number, presses = 1) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: true,
  presses,
});

/** A tap on the first apple of `colour`. */
function tapColour(colour: 'red' | 'yellow', skip = 0) {
  const apple = TREE_APPLES.filter((a) => a.colour === colour).at(skip);
  if (!apple) throw new Error(`no ${colour} apple`);
  return tap(apple.x, apple.y);
}

describe('a round at the candy apple stand', () => {
  it('waits at rest, glazing apples on its own, until someone taps', () => {
    const g = advance(newGame(0), 9_000, undefined, SIZE);
    expect(g.phase).toBe('rest');
    expect(picksAt(g, 9_000)).toEqual(showOff(9_000));
    expect(wanted(g, 9_000)).toBe(TREE_APPLES.at(showOff(9_000)[1]?.apple ?? -1)?.colour);
  });

  it('starts on the first tap, and the apple asked for scores', () => {
    const g = advance(newGame(0), 1_000, tapColour(orderFor(0)), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.score).toBe(1);
    expect(g.picks).toHaveLength(1);
    expect(g.picks[0]).toMatchObject({ at: 1_000, good: true });
    expect(g.taps[0]?.hit).toBe(true);
    expect(wanted(g, 1_000)).toBe(orderFor(1));
  });

  it('judges the starting tap against the colour the bubble showed at rest', () => {
    const shown = wanted(newGame(4_000), 4_000);
    expect(shown).not.toBe(orderFor(0));
    const g = advance(newGame(4_000), 4_000, tapColour(shown), SIZE);
    expect(g.score).toBe(1);
    expect(g.picks[0]?.good).toBe(true);
  });

  it('judges a late starting tap against the colour the last frame showed', () => {
    const rest = advance(newGame(0), 2_990, undefined, SIZE);
    const shown = wanted(rest, 2_990);
    expect(wanted(rest, 3_010)).not.toBe(shown);
    const g = advance(rest, 3_010, tapColour(shown), SIZE);
    expect(g.score).toBe(1);
    expect(g.picks[0]?.good).toBe(true);
  });

  it('judges the tap that plays again against the order still showing', () => {
    let g = advance(newGame(0), 1_000, tapColour(orderFor(0)), SIZE);
    g = advance(g, 1_000 + ROUND + OVER_HOLD, undefined, SIZE);
    const shown = wanted(g, g.last);
    expect(shown).not.toBe(orderFor(0));
    g = advance(g, g.last + 10, tapColour(shown), SIZE);
    expect(g.score).toBe(1);
  });

  it('glazes the wrong colour all the same, for no point and a shake of the head', () => {
    const other = orderFor(0) === 'red' ? 'yellow' : 'red';
    const g = advance(newGame(0), 1_000, tapColour(other), SIZE);
    expect(g.score).toBe(0);
    expect(g.picks[0]?.good).toBe(false);
    expect(g.grumbleAt).toBe(1_000);
  });

  it('scatters sugar on a miss, and forgets it soon after', () => {
    let g = advance(newGame(0), 1_000, tap(50, 95), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.taps[0]?.hit).toBe(false);
    expect(g.picks).toHaveLength(0);
    g = advance(g, 1_000 + TAP_LIFE, undefined, SIZE);
    expect(g.taps).toHaveLength(0);
  });

  it('grows a picked apple back before it can be picked again', () => {
    const first = TREE_APPLES.at(0);
    if (!first) throw new Error('no apple');
    let g = advance(newGame(0), 1_000, tap(first.x, first.y), SIZE);
    const picked = g.picks.length;
    g = advance(g, 1_200, tap(first.x, first.y), SIZE);
    expect(g.picks).toHaveLength(picked);
    expect(ripeness(g.picks, 0, 1_000 + REGROW / 2)).toBeCloseTo(0.5);
    g = advance(g, 1_000 + REGROW, tap(first.x, first.y), SIZE);
    expect(g.picks).toHaveLength(picked + 1);
  });

  it('ends the round on time, even when the frame comes late, and keeps the best', () => {
    let g = advance(newGame(0), 1_000, tapColour(orderFor(0)), SIZE);
    g = advance(g, 1_000 + ROUND + 500, tapColour(orderFor(1), 1), SIZE);
    expect(g.phase).toBe('over');
    expect(g.endedAt).toBe(1_000 + ROUND);
    expect(g.score).toBe(1);
    expect(g.best).toBe(1);
  });

  it('plays again on a tap once the score has had a moment, starting from zero', () => {
    let g = advance(newGame(0), 1_000, tapColour(orderFor(0)), SIZE);
    const end = 1_000 + ROUND;
    g = advance(g, end + 10, tap(50, 95), SIZE);
    expect(g.phase).toBe('over');
    g = advance(g, end + OVER_HOLD, tap(50, 95), SIZE);
    expect(g.phase).toBe('playing');
    expect(g.score).toBe(0);
    expect(g.best).toBe(1);
  });

  it('starts afresh if time runs backwards', () => {
    const g = advance(newGame(0), 1_000, tap(50, 95), SIZE);
    expect(advance(g, 500, undefined, SIZE)).toEqual(newGame(500));
  });
});

describe('the guest at the counter', () => {
  it('cheers as a right apple reaches them, and calms down after', () => {
    const picks = [{ at: 0, apple: 0, good: true }];
    expect(cheer(picks, PICK_LIFE - 1)).toBe(0);
    expect(cheer(picks, PICK_LIFE)).toBe(1);
    expect(cheer(picks, PICK_LIFE + 600)).toBeCloseTo(0.5);
    expect(cheer([{ at: 0, apple: 0, good: false }], PICK_LIFE)).toBe(0);
  });

  it('lets an apple not yet picked be ripe', () => {
    expect(ripeness([{ at: 5_000, apple: 0, good: true }], 0, 1_000)).toBe(1);
    expect(ripeness([{ at: 0, apple: 1, good: true }], 0, 100)).toBe(1);
  });
});
