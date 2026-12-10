import { describe, expect, it } from 'vitest';
import {
  advance,
  AGAIN,
  beatAt,
  BOUT,
  cueOf,
  type Game,
  gapAfter,
  GOOD,
  IDLE,
  judge,
  LEAD,
  newGame,
  PERFECT,
  QUICKEST,
  stageOf,
  TAP_FADE,
} from './game';
import { CONTACT, DEMO_FIRST } from './moves';

const SIZE = 200;
const tap = (presses = 1) => ({ x: SIZE / 2, y: SIZE / 4, down: true, presses });
const hover = { x: SIZE / 4, y: SIZE / 2, down: false, presses: 0 };

/** A round started at 0 and played on the beat `hits` times. */
function onBeat(hits: number): Game {
  let game = advance(newGame(0), 0, tap(), SIZE);
  for (let n = 0; n < hits; n++) {
    const round = game.round;
    if (!round) throw new Error('no round');
    game = advance(game, beatAt(round), tap(), SIZE);
  }
  return game;
}

describe('the beat', () => {
  it('quickens with every hit down to a floor', () => {
    expect(gapAfter(1)).toBeLessThan(gapAfter(0));
    expect(gapAfter(500)).toBe(QUICKEST);
    expect(beatAt({ start: 100, combo: 0 })).toBe(100 + LEAD);
    expect(beatAt({ start: 0, combo: 2 })).toBe(LEAD + gapAfter(0) + gapAfter(1));
  });

  it('grades a tap by how near the beat it lands', () => {
    expect(judge(0)).toBe('perfect');
    expect(judge(-PERFECT)).toBe('perfect');
    expect(judge(PERFECT + 1)).toBe('good');
    expect(judge(-GOOD)).toBe('good');
    expect(judge(GOOD + 1)).toBeUndefined();
  });

  it('closes the cue ring towards each beat', () => {
    const round = { start: 0, combo: 0 };
    expect(cueOf(round, 0)).toBe(0);
    expect(cueOf(round, LEAD / 2)).toBeCloseTo(0.5);
    expect(cueOf(round, LEAD + 50)).toBe(1);
    const later = { start: 0, combo: 1 };
    expect(cueOf(later, LEAD)).toBe(0);
  });
});

describe('Combo Rush', () => {
  it('plays the demo until a tap starts a round', () => {
    const idle = advance(newGame(0), 50, hover, SIZE);
    expect(idle.round).toBeUndefined();
    expect(idle.look).toEqual({ x: 25, y: 50 });
    const demo = stageOf(idle, DEMO_FIRST + CONTACT);
    expect(demo.playing).toBe(false);
    expect(demo.since).toBe(CONTACT);
    expect(demo.ice).toBeCloseTo(0.75);
    const started = advance(idle, 100, tap(), SIZE);
    expect(started.round).toEqual({ start: 100, combo: 0 });
    expect(started.taps).toHaveLength(1);
    expect(stageOf(started, 100)).toMatchObject({ playing: true, combo: 0, cue: 0 });
  });

  it('lands an uppercut on every tap on the beat and counts the combo', () => {
    const game = onBeat(3);
    expect(game.round?.combo).toBe(3);
    expect(game.round?.last?.grade).toBe('perfect');
    const at = game.last;
    const stage = stageOf(game, at + 10);
    expect(stage.combo).toBe(3);
    expect(stage.since).toBe(CONTACT + 10);
    expect(stage.grade).toBe('perfect');
    expect(stage.onBeat).toBe(false);
    expect(stageOf(game, beatAt(game.round ?? { start: 0, combo: 0 })).onBeat).toBe(true);
    expect(stage.ice).toBeCloseTo(1 - 3 / BOUT);
    expect(stage.best).toBe(3);
  });

  it('smashes the ice block on every full bout', () => {
    const game = onBeat(BOUT);
    expect(stageOf(game, game.last).smashed).toBe(true);
    expect(stageOf(game, game.last).ice).toBe(0);
  });

  it('shows a record being set in the best while the round is still on', () => {
    const record = { ...onBeat(3), best: 2 };
    expect(stageOf(record, record.last).best).toBe(3);
    const short = { ...onBeat(1), best: 5 };
    expect(stageOf(short, short.last).best).toBe(5);
  });

  it('ends the round on a tap too early, keeping the best', () => {
    const game = onBeat(2);
    const round = game.round;
    if (!round) throw new Error('no round');
    const early = advance(game, beatAt(round) - GOOD - 100, tap(), SIZE);
    expect(early.round?.ended).toBe(beatAt(round) - GOOD - 100);
    expect(early.best).toBe(2);
    const stage = stageOf(early, early.last);
    expect(stage.ended).toBe(true);
    expect(stage.cue).toBeUndefined();
  });

  it('ends the round when a beat passes untapped, even in one late frame', () => {
    const game = onBeat(1);
    const round = game.round;
    if (!round) throw new Error('no round');
    const late = advance(game, beatAt(round) + GOOD + 400, hover, SIZE);
    expect(late.round?.ended).toBe(beatAt(round) + GOOD);
    expect(late.best).toBe(1);
  });

  it('starts again only a moment after a round ends', () => {
    const over = advance(onBeat(0), LEAD + GOOD + 1, hover, SIZE);
    const ended = over.round?.ended ?? 0;
    const soon = advance(over, ended + AGAIN - 1, tap(), SIZE);
    expect(soon.round?.ended).toBe(ended);
    const again = advance(soon, ended + AGAIN + 1, tap(), SIZE);
    expect(again.round).toEqual({ start: ended + AGAIN + 1, combo: 0 });
  });

  it('goes back to the demo once nobody has been at the booth a while', () => {
    const game = onBeat(1);
    const away = advance(game, game.seen + IDLE + 1, undefined, SIZE);
    expect(away.round).toBeUndefined();
    expect(away.best).toBe(1);
    expect(away.look).toBeUndefined();
  });

  it('goes back to the demo when the pointer returns after a long gap between frames', () => {
    const game = onBeat(1);
    const back = advance(game, game.seen + IDLE + 1, hover, SIZE);
    expect(back.round).toBeUndefined();
    expect(back.best).toBe(1);
    expect(back.seen).toBe(game.seen + IDLE + 1);
  });

  it('lets each tap sparkle a moment, and starts over if time runs backwards', () => {
    const game = onBeat(0);
    expect(advance(game, TAP_FADE + 1, hover, SIZE).taps).toHaveLength(0);
    expect(advance(game, -1, hover, SIZE)).toEqual(newGame(-1));
  });
});
