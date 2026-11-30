/**
 * The theater's game, Keep It Just Right: the episode on the screen swells and
 * whispers, and the projectionist turns the volume down and up so the
 * audience hears it just right. A booth can't play sound, so the volume is
 * what the audience feels, and the game is riding the knob. The booth keeps
 * one `Game` between frames, the only state it has; `advance` moves it on
 * from `time`, and nothing is stored past the visit.
 */
import type { SquareKey, SquarePointer } from '../../../src/northpole/square';

/** How long one round of the episode runs, in ms. */
export const ROUND = 40_000;
/** How far from the middle the level may wander and still be just right. */
export const BAND = 0.12;
/** How far one tap or arrow key turns the volume knob. */
export const STEP = 0.1;
/** Points for each second the audience hears it just right. */
export const POINTS_PER_SECOND = 10;
/** The longest step one frame takes, in seconds: a longer gap pauses the round instead. */
const MAX_STEP = 0.25;
/** After the end, a tap starts a new round only once the credits have had this long, in ms. */
const CREDITS = 600;
/** How long a tap's burst of popcorn lasts, in ms, and how many bursts are kept. */
export const BURST = 1_200;
const MAX_BURSTS = 6;

/** How the audience finds the sound. */
export type Feeling = 'quiet' | 'right' | 'loud';

/** A tap's burst of popcorn: where it landed in the drawing's 0 to 100 units, and when. */
export interface Tap {
  x: number;
  y: number;
  time: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** The demo plays itself, as on the map; a visitor's round is `playing` until it has `ended`. */
  phase: 'demo' | 'playing' | 'ended';
  /** Which mix of the episode this round plays. */
  seed: number;
  /** The `time` the episode started, moved on over pauses. */
  start: number;
  /** The `time` of the last frame. */
  last: number;
  /** The knob, from 0 (silent) to 1 (full blast). */
  volume: number;
  /** The audience's patience, from 1 down to 0, when they walk out. */
  patience: number;
  score: number;
  best: number;
  /** The `time` the round ended. */
  endedAt: number;
  /** Whether the audience walked out before the credits. */
  walkedOut: boolean;
  /** The `time` the audience started hearing it just right, or null while it isn't. */
  rightSince: number | null;
  taps: Tap[];
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How loud mix `seed` of the episode is `seconds` in, from 0 to 1: it swells and whispers more as it goes. */
export function episodeLoudness(seed: number, seconds: number): number {
  const reach = 0.2 + 0.12 * clamp(seconds / 30, 0, 1);
  const swell =
    0.6 * Math.sin(seconds * 0.85 + seed * 2.1) + 0.4 * Math.sin(seconds * 2.2 + seed * 3.7);
  return 0.5 + reach * swell;
}

/** What the audience hears: the episode turned up or down by the knob, from 0 to 1. */
export function heard(loudness: number, volume: number): number {
  return clamp(loudness + volume - 0.5, 0, 1);
}

/** How the audience finds a level of sound. */
export function feeling(level: number): Feeling {
  if (level < 0.5 - BAND) return 'quiet';
  return level > 0.5 + BAND ? 'loud' : 'right';
}

/** How many seconds into its episode `game` is at `time`. */
export function secondsIn(game: Game, time: number): number {
  return (time - game.start) / 1000;
}

/** What the audience hears in `game` at `time`. */
export function levelOf(game: Game, time: number): number {
  return heard(episodeLoudness(game.seed, secondsIn(game, time)), game.volume);
}

/** The theater at the start of a visit: the demo reel, its knob turning itself. */
export function newGame(time: number): Game {
  return {
    phase: 'demo',
    seed: 1,
    start: time,
    last: time,
    volume: 0.5,
    patience: 1,
    score: 0,
    best: 0,
    endedAt: time,
    walkedOut: false,
    rightSince: null,
    taps: [],
  };
}

function newRound(game: Game, time: number): Game {
  const seed = game.seed + 1;
  return { ...newGame(time), phase: 'playing', seed, best: game.best, taps: game.taps };
}

/** How far the knob turns this frame: taps on the left half and down or left keys turn it down. */
function turns(pointer: SquarePointer | undefined, size: number, keys: readonly SquareKey[]) {
  let steps = 0;
  if (pointer) steps += (pointer.x < size / 2 ? -1 : 1) * pointer.presses;
  for (const key of keys) {
    if (key === 'up' || key === 'right') steps++;
    if (key === 'down' || key === 'left') steps--;
  }
  return steps;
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
  const presses = pointer?.presses ?? 0;
  const fresh = pointer
    ? Array.from({ length: presses }, () => ({
        x: (pointer.x / size) * 100,
        y: (pointer.y / size) * 100,
        time,
      }))
    : [];
  const taps = [...game.taps, ...fresh].filter((t) => time - t.time < BURST).slice(-MAX_BURSTS);
  const starts = presses > 0 || keys.includes('enter') || keys.includes('space');

  if (game.phase === 'demo' && starts) return { ...newRound(game, time), taps };
  if (game.phase === 'ended') {
    if (starts && time - game.endedAt > CREDITS) return { ...newRound(game, time), taps };
    return { ...game, last: time, taps };
  }

  const gap = (time - game.last) / 1000;
  const dt = Math.min(gap, MAX_STEP);
  // A longer gap, such as a hidden tab, pauses the episode rather than skipping ahead.
  const start = game.start + Math.max(0, gap - MAX_STEP) * 1000;
  const paused = { ...game, start };
  const seconds = secondsIn(paused, time);
  const volume =
    game.phase === 'demo'
      ? // The demo's projectionist rides the knob a little late, so the audience still reacts.
        1 - episodeLoudness(game.seed, seconds - 0.9)
      : clamp(game.volume + turns(pointer, size, keys) * STEP, 0, 1);
  const level = heard(episodeLoudness(game.seed, seconds), volume);
  const right = feeling(level) === 'right';
  const miss = Math.abs(level - 0.5) - BAND;
  const floor = game.phase === 'demo' ? 0.35 : 0;
  const patience = clamp(game.patience + (right ? 0.2 : -(0.12 + 1.2 * miss)) * dt, floor, 1);
  const score =
    game.phase === 'playing' && right ? game.score + POINTS_PER_SECOND * dt : game.score;
  const next: Game = {
    ...paused,
    last: time,
    volume,
    patience,
    score,
    best: game.phase === 'playing' ? Math.max(game.best, score) : game.best,
    rightSince: right ? (game.rightSince ?? time) : null,
    taps,
  };
  if (game.phase === 'demo') return seconds * 1000 > ROUND ? { ...next, start: time } : next;
  if (patience <= 0) return { ...next, phase: 'ended', endedAt: time, walkedOut: true };
  if (seconds * 1000 >= ROUND) return { ...next, phase: 'ended', endedAt: time };
  return next;
}
