/**
 * The gallery's game: thirty seconds to pop as many tin targets as you can
 * with a cork gun. A tap fires a cork where it lands (and the arrows aim, with
 * Space or Enter to fire); a hit knocks its target flat and scores, with
 * double and triple points for hits in a row. The booth keeps one `Game`
 * between frames, the only state it has, and nothing is stored past the visit.
 */
import type { SquareKey, SquarePointer } from '../../../src/northpole/square';
import { gained, hitAt, type Knock, LEFT, RESET, RIGHT, type TargetKind } from './targets';

/** How long one round runs, in ms. */
export const ROUND = 30_000;
/** After the end, a tap plays again only once the result has shown this long, in ms. */
export const CREDITS = 900;
/** How long the result shows before the gallery goes back to rest, in ms. */
export const AFTERGLOW = 15_000;
/** How long a shot's pop or puff shows, in ms, and how many are kept. */
export const POP = 900;
const MAX_POPS = 8;
/** How far one arrow key moves the sights, in the drawing's units. */
const AIM_STEP = 5;
/** How high and low the arrow keys may aim: the high wire down to the bullseyes. */
const AIM_TOP = 18;
const AIM_BOTTOM = 72;

/** One cork landing, for its pop of confetti and its "+20", or its puff of snow on a miss. */
export interface Pop {
  x: number;
  y: number;
  at: number;
  /** What it scored, 0 for a miss. */
  points: number;
  /** The multiplier it scored at. */
  times: number;
  kind?: TargetKind;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** At rest the targets ride by for anyone passing; a round is `playing` until it has `ended`. */
  phase: 'idle' | 'playing' | 'ended';
  /** The `time` the round, or the visit's rest, began: the clock and the rails' speeding up run from here. */
  start: number;
  /** The `time` the targets' ride began, at the visit's rest: a round carries it on. */
  ride: number;
  /** How many seconds of their resting pace the rails ran ahead in earlier rounds: carried on too. */
  ahead: number;
  /** The `time` of the last frame. */
  last: number;
  /** The `time` the round ended. */
  endedAt: number;
  score: number;
  best: number;
  shots: number;
  hits: number;
  /** Hits in a row. */
  combo: number;
  /** Where the sights are, in the drawing's units: put by the pointer and moved by the arrow keys. */
  aim: { x: number; y: number };
  /** Where the pointer was last frame, so the sights follow it only when it moves. */
  pointer?: { x: number; y: number } | undefined;
  knocks: Knock[];
  pops: Pop[];
}

/** A prize on the gallery's shelf, and the score that wins it. */
export interface Prize {
  name: string;
  score: number;
}

/** The shelf of prizes, best first. */
export const PRIZES: readonly Prize[] = [
  { name: 'the giant polar bear', score: 800 },
  { name: 'a plush reindeer', score: 450 },
  { name: 'a snow globe', score: 200 },
  { name: 'a candy cane', score: 1 },
];

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The multiplier for the `combo`th hit in a row: double from the third, triple from the sixth. */
export const multiplier = (combo: number) => (combo >= 6 ? 3 : combo >= 3 ? 2 : 1);

/** The best prize a round's `score` wins, or undefined for none. */
export const prizeFor = (score: number) => PRIZES.find((prize) => score >= prize.score);

/** The gallery at the start of a visit, at rest, with its sights in the middle. */
export function newGame(time: number): Game {
  return {
    ...{ phase: 'idle', start: time, ride: time, last: time, endedAt: time },
    ...{ score: 0, best: 0, shots: 0, hits: 0, combo: 0 },
    ...{ ahead: 0, aim: { x: 50, y: 48 }, knocks: [], pops: [] },
  };
}

/**
 * The gallery afresh at `time`, `playing` or at rest, keeping the visit's best score and sights,
 * and its targets just where they are: a replay's opening tap hits what it aimed at.
 */
function afresh(game: Game, time: number, phase: Game['phase']): Game {
  const [, round, ahead] = clockOf(game, time);
  const { ride, best, aim, pointer } = game;
  return { ...newGame(time), phase, ride, ahead: ahead + gained(round), best, aim, pointer };
}

/**
 * Where the targets are at `time`, for `targetsAt`: the seconds into their ride, and into the
 * round, none while at rest, and how far earlier rounds put them ahead. The drawing and the shots
 * both read it, so they always agree.
 */
export function clockOf(game: Game, time: number): [ride: number, round: number, ahead: number] {
  const round = game.phase === 'idle' ? 0 : (time - game.start) / 1000;
  return [(time - game.ride) / 1000, round, game.ahead];
}

/** The game after one cork fired at (x, y) at `time`: a hit knocks its target down and scores. */
function fire(game: Game, { x, y }: Game['aim'], time: number): Game {
  const [ride, round, ahead] = clockOf(game, time);
  const target = hitAt(game.knocks, ride, time, { x, y }, round, ahead);
  const shots = game.shots + 1;
  if (!target)
    return {
      ...game,
      shots,
      combo: 0,
      pops: [...game.pops, { x, y, at: time, points: 0, times: 1 }],
    };
  const combo = game.combo + 1;
  const times = multiplier(combo);
  const points = target.points * times;
  const score = game.score + points;
  const pop = { x: target.x, y: target.y, at: time, points, times, kind: target.kind };
  return {
    ...game,
    ...{ shots, combo, score, hits: game.hits + 1, best: Math.max(game.best, score) },
    knocks: [...game.knocks, { lane: target.lane, slot: target.slot, at: time }],
    pops: [...game.pops, pop],
  };
}

/**
 * A point brought into the targets' window, where the sights and corks belong: a tap on the elf
 * or the counter aims just above it, so no cork ever seems to hit the elf.
 */
const within = ({ x, y }: Game['aim']) => ({
  x: clamp(x, LEFT, RIGHT),
  y: clamp(y, AIM_TOP, AIM_BOTTOM),
});

/** The sights after one arrow key. */
function step(aim: Game['aim'], key: SquareKey): Game['aim'] {
  const x = aim.x + (key === 'right' ? AIM_STEP : key === 'left' ? -AIM_STEP : 0);
  const y = aim.y + (key === 'down' ? AIM_STEP : key === 'up' ? -AIM_STEP : 0);
  return within({ x, y });
}

/** The game one frame on, at `time`, with the pointer and the keys as they are now. */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
  keys: readonly SquareKey[] = [],
): Game {
  if (time < game.last) return newGame(time);
  // Time first: old pops fade, knocked targets stand up, and the round ends at its own end.
  let next: Game = {
    ...game,
    last: time,
    knocks: game.knocks.filter((k) => time - k.at < RESET),
    pops: game.pops.filter((p) => time - p.at < POP),
  };
  if (next.phase === 'playing' && time - next.start >= ROUND)
    next = { ...next, phase: 'ended', endedAt: next.start + ROUND };
  if (next.phase === 'ended' && time - next.endedAt >= AFTERGLOW) next = afresh(next, time, 'idle');

  // Then this frame's shots, in order: each tap where it landed, then the keys as they came, each
  // arrow moving the sights and each Space or Enter firing where they were. The sights follow the
  // pointer when it moves or taps, so the arrows and the drawn sights never part.
  const at = pointer && { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 };
  const presses = pointer?.presses ?? 0;
  const moved = at && (at.x !== next.pointer?.x || at.y !== next.pointer.y);
  let aim = at && (moved || presses > 0) ? within(at) : next.aim;
  const corks: Game['aim'][] = Array.from({ length: presses }, () => aim);
  for (const key of keys) {
    if (key === 'space' || key === 'enter') corks.push(aim);
    else aim = step(aim, key);
  }
  next = { ...next, aim, pointer: at };
  if (corks.length === 0) return next;
  if (next.phase === 'ended' && time - next.endedAt < CREDITS) return next;
  if (next.phase !== 'playing') next = afresh(next, time, 'playing');
  for (const cork of corks) next = fire(next, cork, time);
  return { ...next, pops: next.pops.slice(-MAX_POPS) };
}
