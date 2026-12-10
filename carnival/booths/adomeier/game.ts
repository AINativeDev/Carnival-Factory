/**
 * The booth's game: tap a barrel to pour a stout, tap a chair by the ice to
 * sit down with it, then tap to jig the line. Some jigs get a bite a moment
 * later, and the bobber goes under: tap while it's down to land the fish, or
 * it gets away. The booth keeps one `Game` between frames, the only state it
 * has, for one visit, and judges each bite and each quiet jig at its own time
 * before a frame's taps act.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { biggerOf, chance, type Fish, fishFor } from './catch';
import { barrelAt, chairAt } from './layout';

/** How often a jig gets a bite. */
export const BITE_CHANCE = 0.55;
/** How long, in ms, the bobber stays under once a fish bites: the time to tap. */
export const BITE_WINDOW = 1500;
/** How long, in ms, a jig nothing bites on waits before the line goes quiet. */
export const QUIET = 2600;
/** How long, in ms, a catch, an escape or a hint stays on show. */
export const SHOW = 3500;
/** How long a tap's ripple of sparkle takes to fade, in ms. */
export const TAP_FADE = 700;

/** The line after a jig: when it was jigged, its luck, and when a fish bites it, if one does. */
export interface Line {
  jig: number;
  seed: number;
  bite?: number | undefined;
}

/** What last happened at the hole, and when: a fish landed, one got away, a quiet jig, or a nudge to pick a stout. */
export type Outcome =
  { kind: 'caught'; fish: Fish; at: number } | { kind: 'escaped' | 'quiet' | 'nudge'; at: number };

/** Where a tap landed, in the drawing's 100 units, and when. */
export interface Tap extends Point {
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** The `time` of the last frame. */
  last: number;
  /** The barrel the visitor's stout came from, and the chair they sit in, by number. */
  stout?: number | undefined;
  /** When the stout was poured, so its glass fills from then. */
  poured?: number | undefined;
  chair?: number | undefined;
  line?: Line | undefined;
  /** How many times the line has been jigged this visit, for each jig's luck. */
  jigs: number;
  caught: number;
  best?: Fish | undefined;
  outcome?: Outcome | undefined;
  /** Where the pointer is, in the drawing's 100 units, while it is over the booth. */
  look?: Point | undefined;
  taps: Tap[];
}

/** The game at the start of a visit: no stout, no seat, nothing caught. */
export function newGame(time: number): Game {
  return { last: time, jigs: 0, caught: 0, taps: [] };
}

/** The line jigged at `time` as the visit's `jigs`th jig: whether, and when, a fish bites. */
export function castLine(jigs: number, time: number): Line {
  const seed = jigs * 7919 + Math.round(time);
  if (chance(seed) >= BITE_CHANCE) return { jig: time, seed };
  return { jig: time, seed, bite: time + 600 + Math.round(chance(seed + 1) * 1600) };
}

/** Whether a fish has the line at `time`: from its bite until the window closes. */
export function biting(line: Line | undefined, time: number): boolean {
  if (line?.bite === undefined) return false;
  return time >= line.bite && time <= line.bite + BITE_WINDOW;
}

/** The game brought up to `time`: a bite nobody answered gets away, and a quiet jig goes quiet. */
function settle(game: Game, time: number): Game {
  const { line } = game;
  if (!line) return game;
  if (line.bite !== undefined && time > line.bite + BITE_WINDOW)
    return { ...game, line: undefined, outcome: { kind: 'escaped', at: line.bite + BITE_WINDOW } };
  if (line.bite === undefined && time >= line.jig + QUIET)
    return { ...game, line: undefined, outcome: { kind: 'quiet', at: line.jig + QUIET } };
  return game;
}

/** A tap at `time` once seated: lands the fish that's biting, or jigs the line again. */
function jig(game: Game, time: number): Game {
  const { line } = game;
  if (line && biting(line, time)) {
    const fish = fishFor(chance(line.seed + 2), chance(line.seed + 3));
    return {
      ...game,
      line: undefined,
      caught: game.caught + 1,
      best: biggerOf(game.best, fish),
      outcome: { kind: 'caught', fish, at: time },
    };
  }
  return { ...game, line: castLine(game.jigs, time), jigs: game.jigs + 1 };
}

/** One tap at `time` on `at`: picks a stout, takes a chair, or jigs the line. */
function press(game: Game, at: Point, time: number): Game {
  const next = { ...game, taps: [...game.taps.slice(-4), { ...at, at: time }] };
  const barrel = barrelAt(at);
  if (barrel !== undefined) {
    // A stout answers the nudge, so the hint moves on to the chair.
    const outcome = next.outcome?.kind === 'nudge' ? undefined : next.outcome;
    return { ...next, stout: barrel, poured: time, outcome };
  }
  const chair = chairAt(at);
  const seated = next.stout !== undefined && next.chair !== undefined;
  if (chair !== undefined && chair !== next.chair) {
    if (next.stout === undefined) return { ...next, outcome: { kind: 'nudge', at: time } };
    return { ...next, chair, line: undefined };
  }
  return seated ? jig(next, time) : next;
}

/** The game one frame on, at `time`, with the pointer as it is now over a `size` square. */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  const look = pointer && { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  let next = settle(
    { ...game, last: time, look, taps: game.taps.filter((t) => time - t.at <= TAP_FADE) },
    time,
  );
  if (!look) return next;
  for (let n = 0; n < pointer.presses; n++) next = press(next, look, time);
  return next;
}
