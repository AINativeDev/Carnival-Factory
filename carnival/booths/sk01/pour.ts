/**
 * Perfect Pour, the booth's game: the machine pours hot chocolate into a glass
 * mug, and a tap stops the pour. The closer the cocoa stops to the gold line,
 * the more stars the cup earns; one left to run spills over the brim. Six cups
 * make a round, each poured a little faster than the last. With nobody
 * playing, the machine pours its own cups, so the map's preview is never still.
 *
 * The booth keeps one `Game` between frames, its only state, and `advance`
 * moves it on from `time`. A late frame first brings the pours up to date,
 * each spill and serve judged at its own moment, and only then lets that
 * frame's taps act, so a tap can never save a cup that had already spilled.
 */
import type { SquarePointer } from '../../../src/northpole/square';

/** How a cup was poured, from best to worst. */
export type Verdict = 'perfect' | 'great' | 'good' | 'short' | 'over' | 'spill';

/** The stars a cup poured with `verdict` earns. */
export function pointsFor(verdict: Verdict) {
  switch (verdict) {
    case 'perfect':
      return 3;
    case 'great':
      return 2;
    case 'good':
      return 1;
    default:
      return 0;
  }
}

/** The cups in a round. */
export const CUPS = 6;
/** The gold line on the mug, as a share of the way from its foot to its brim. */
export const TARGET = 0.72;
/** How long, in ms, the machine gurgles before the cocoa runs, so a player is ready. */
export const WAIT = 500;
/** How long, in ms, a poured cup takes to slide off and the next to arrive. */
export const SERVE = 1_300;
/** How long, in ms, the end card shows before a tap can start again. */
export const OVER_WAIT = 1_000;
/** How long, in ms, the end card waits for a tap before the machine pours by itself again. */
export const OVER_REST = 12_000;

/** Where the machine stops its own pours at rest, around the line but never over the brim. */
const DEMO_STOPS = [0, -0.05, 0.02, 0.1, -0.02, 0.04];

/** Where the last tap landed, and when, for its burst of sprinkles. */
interface Tap {
  x: number;
  y: number;
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** Pouring by itself, a round being played, or a round's end card. */
  mode: 'rest' | 'play' | 'over';
  /** Which cup this is, counted from 0 since the round (or the rest) began. */
  cup: number;
  /** The `time` this cup arrived under the spout. */
  pourStart: number;
  /** The `time` the pour stopped, or null while it runs. */
  stoppedAt: number | null;
  /** How full the cup was when it stopped. */
  level: number;
  verdict: Verdict | null;
  /** The verdicts of this round's cups so far. */
  served: Verdict[];
  score: number;
  /** The best round of the visit. */
  best: number;
  /** The `time` the round ended. */
  overAt: number;
  /** The `time` of the last frame. */
  last: number;
  tap: Tap | null;
}

/** How long, in ms, cup `cup` takes to fill from its foot to its brim: a little less each cup. */
export function fillTime(cup: number) {
  return 2_800 - (cup % CUPS) * 220;
}

/** The verdict on a pour that stopped at `level`, by how near it is to the gold line. */
export function judge(level: number): Verdict {
  if (level >= 1) return 'spill';
  const off = level - TARGET;
  if (Math.abs(off) <= 0.035) return 'perfect';
  if (Math.abs(off) <= 0.08) return 'great';
  if (Math.abs(off) <= 0.15) return 'good';
  return off < 0 ? 'short' : 'over';
}

/** How full the current cup is at `time`, from 0 to 1. */
export function levelOf(game: Game, time: number) {
  if (game.stoppedAt !== null) return game.level;
  const poured = (time - game.pourStart - WAIT) / fillTime(game.cup);
  return Math.min(1, Math.max(0, poured));
}

/** The `time` the current cup reaches `level`. */
function reaches(game: Game, level: number) {
  return game.pourStart + WAIT + fillTime(game.cup) * level;
}

/** A fresh cup under the spout at `time`. */
function nextCup(game: Game, cup: number, time: number): Game {
  return { ...game, cup, pourStart: time, stoppedAt: null, level: 0, verdict: null };
}

/** The machine pouring by itself from `time`, the visit's best kept. */
function rest(game: Game, time: number): Game {
  return { ...nextCup(game, 0, time), mode: 'rest', served: [], score: 0 };
}

/** The game at the start of a visit: the machine pouring by itself. */
export function newGame(time: number): Game {
  const blank: Game = {
    mode: 'rest',
    cup: 0,
    pourStart: time,
    stoppedAt: null,
    level: 0,
    verdict: null,
    served: [],
    score: 0,
    best: 0,
    overAt: 0,
    last: time,
    tap: null,
  };
  return rest(blank, time);
}

/** The pour stopped at `time` with the cup `level` full, and the cup scored if it counts. */
function stop(game: Game, time: number, level: number): Game {
  const verdict = judge(level);
  const playing = game.mode === 'play';
  const score = game.score + (playing ? pointsFor(verdict) : 0);
  return {
    ...game,
    stoppedAt: time,
    level,
    verdict,
    served: [...game.served, verdict].slice(-CUPS),
    score,
    best: playing ? Math.max(game.best, score) : game.best,
  };
}

/** The next thing that happens on its own, if it happens by `time`: a stop, a new cup or a rest. */
function step(game: Game, time: number): Game | undefined {
  if (game.mode === 'over') {
    const restAt = game.overAt + OVER_REST;
    return restAt <= time ? rest(game, restAt) : undefined;
  }
  if (game.stoppedAt === null) {
    const resting = game.mode === 'rest';
    const level = resting ? TARGET + (DEMO_STOPS.at(game.cup % CUPS) ?? 0) : 1;
    const at = reaches(game, level);
    return at <= time ? stop(game, at, level) : undefined;
  }
  const at = game.stoppedAt + SERVE;
  if (at > time) return undefined;
  if (game.mode === 'play' && game.cup >= CUPS - 1) return { ...game, mode: 'over', overAt: at };
  return nextCup(game, game.cup + 1, at);
}

/** A new round from `time`, the visit's best kept. */
function newRound(game: Game, time: number): Game {
  return { ...rest(game, time), mode: 'play' };
}

/**
 * The game one frame on, at `time`, with the pointer as it is now: first
 * everything that happened on its own since the last frame, then this frame's
 * taps. A tap starts a round, stops a running pour, or after a round plays again.
 */
export function advance(game: Game, time: number, pointer: SquarePointer | undefined): Game {
  if (time < game.last) return newGame(time);
  let now = game;
  for (let next = step(now, time); next; next = step(now, time)) now = next;
  now = { ...now, last: time };
  if (!pointer || pointer.presses <= 0) return now;

  const tap: Tap = { x: pointer.x, y: pointer.y, at: time };
  if (now.mode === 'rest') return { ...newRound(now, time), tap };
  if (now.mode === 'over') {
    return time - now.overAt >= OVER_WAIT ? { ...newRound(now, time), tap } : { ...now, tap };
  }
  const level = levelOf(now, time);
  if (now.stoppedAt === null && level > 0) return { ...stop(now, time, level), tap };
  return { ...now, tap };
}
