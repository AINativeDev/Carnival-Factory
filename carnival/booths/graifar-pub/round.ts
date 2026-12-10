/**
 * What the booth remembers for one visit, and how a round comes out as time
 * passes: the elf runs towards where they were sent, each icicle lands on a
 * rock, the floor or the elf at its own time, rocks crack and grow back, and
 * the round ends when its time runs out or the elf's hearts do. `game.ts`
 * then lets the frame's taps act.
 */
import { FLOOR, icicleAt, ROCK_BASE, ROCKS, rockOver, timeAtDepth, type Icicle } from './icicles';

/** How long a round lasts, in ms. */
export const ROUND = 30_000;
/** How many icicles the elf can take before the round is lost. */
export const HEARTS = 3;
/** How many icicles crack an ice rock to pieces. */
export const ROCK_HITS = 3;
/** How long a shattered ice rock takes to grow back, in ms. */
export const REGROW = 6_000;
/** How fast the elf runs, in units a second. */
export const SPEED = 70;
/** How near the elf an icicle must land to hit them. */
const ELF_REACH = 5.5;
/** How long the elf is safe after a hit, in ms, so one hit never counts twice. */
export const SAFE = 900;
/** How long a burst of ice shows, in ms. */
export const BURST_LIFE = 900;
/** How long a snowball takes to reach its icicle, in ms. */
export const FLIGHT = 260;

/** A snowball the elf threw at icicle `k`, at `at`, from where they stood. */
interface Shot {
  k: number;
  at: number;
  from: number;
}

/** A spray of ice or snow: where, when and from what. */
export interface Burst {
  x: number;
  y: number;
  at: number;
  kind: 'rock' | 'floor' | 'hit' | 'miss';
}

/** An ice rock's wear: how many icicles it has taken, and when it last shattered. */
export interface Rock {
  hits: number;
  brokeAt: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'rest' | 'playing' | 'over';
  roundStart: number;
  endedAt: number;
  score: number;
  best: number;
  hearts: number;
  /** Where the elf stands, and where they are running to. */
  elf: number;
  goal: number;
  /** How many of the round's icicles have landed or been shattered for good. */
  judged: number;
  shots: Shot[];
  rocks: Rock[];
  bursts: Burst[];
  hitAt: number;
  /** The `time` of the last frame. */
  last: number;
}

/** Ice rocks as a round finds them: whole. */
export function wholeRocks(): Rock[] {
  return ROCKS.map(() => ({ hits: 0, brokeAt: -Infinity }));
}

/** Whether a rock stands at `time`: it has taken fewer than `ROCK_HITS`, or has grown back since. */
export function standing(rock: Rock, time: number): boolean {
  return rock.hits < ROCK_HITS || time >= rock.brokeAt + REGROW;
}

/** Where the elf is at `time`, running from where the last frame left them towards their goal. */
export function elfAt(game: Game, time: number): number {
  const step = (SPEED * Math.max(0, time - game.last)) / 1_000;
  const way = game.goal - game.elf;
  return game.elf + Math.sign(way) * Math.min(Math.abs(way), step);
}

/** Where and when an icicle lands: on the rock under it if that rock still stands then, else on the floor. */
export function landing(icicle: Icicle, rocks: readonly Rock[]) {
  const n = rockOver(icicle.x);
  const place = n === undefined ? undefined : ROCKS[n];
  const rock = n === undefined ? undefined : rocks[n];
  if (n !== undefined && place && rock) {
    const top = ROCK_BASE - place.h;
    const at = timeAtDepth(icicle, top);
    if (standing(rock, at)) return { at, y: top, rock: n };
  }
  return { at: timeAtDepth(icicle, FLOOR), y: FLOOR, rock: undefined };
}

/** Rock `n` taking an icicle at `time`: a crack, or the last crack that shatters it. */
function crack(rocks: readonly Rock[], n: number, time: number): Rock[] {
  return rocks.map((rock, i) => {
    if (i !== n) return rock;
    const hits = rock.hits >= ROCK_HITS ? 1 : rock.hits + 1;
    return { hits, brokeAt: hits >= ROCK_HITS ? time : rock.brokeAt };
  });
}

/** The round ended at `at`, its score kept as the visit's best if it beats it. */
function endAt(game: Game, at: number): Game {
  return { ...game, phase: 'over', endedAt: at, best: Math.max(game.best, game.score) };
}

/** Icicle `icicle` landing as `place` says, judged against where the elf was then. */
function land(game: Game, icicle: Icicle, place: ReturnType<typeof landing>): Game {
  const judged = { ...game, judged: game.judged + 1 };
  if (game.shots.some((shot) => shot.k === icicle.k)) return judged;
  const burst = (kind: Burst['kind']) => [
    ...game.bursts,
    { x: icicle.x, y: place.y, at: place.at, kind },
  ];
  if (place.rock !== undefined)
    return { ...judged, rocks: crack(game.rocks, place.rock, place.at), bursts: burst('rock') };
  const near = Math.abs(icicle.x - elfAt(game, place.at)) < ELF_REACH;
  if (!near || place.at - game.hitAt < SAFE) return { ...judged, bursts: burst('floor') };
  const hit = { ...judged, hearts: game.hearts - 1, hitAt: place.at, bursts: burst('hit') };
  return hit.hearts > 0 ? hit : endAt(hit, place.at);
}

/**
 * The round brought up to `time`: every icicle that came down since the last
 * frame lands in turn, at its own time, and the round ends when its time or
 * the elf's hearts run out. Old bursts and snowballs are swept away.
 */
export function settle(game: Game, time: number): Game {
  let next = game;
  const end = game.roundStart + ROUND;
  while (next.phase === 'playing') {
    const icicle = icicleAt(next.judged, next.roundStart);
    const place = landing(icicle, next.rocks);
    if (place.at > time || place.at > end) break;
    next = land(next, icicle, place);
  }
  if (next.phase === 'playing' && time >= end) next = endAt(next, end);
  return {
    ...next,
    elf: elfAt(next, time),
    last: time,
    shots: next.shots.filter((s) => s.k >= next.judged || time - s.at < FLIGHT + BURST_LIFE),
    bursts: next.bursts.filter((b) => time - b.at < BURST_LIFE),
  };
}
