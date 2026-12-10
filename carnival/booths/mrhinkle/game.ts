/**
 * The booth's rules: the rocket launches by itself about every ten seconds, a
 * tap on it while it stands on the pad launches it at once, and while it is
 * up a tap on a falling present catches it for this visit's count. The booth
 * keeps one `Game` between frames, the only state it has, and everything that
 * moves is drawn from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { COUNTDOWN, CYCLE, FLIGHT, flying, PAD, REST } from './flight';
import { presentHit } from './presents';

/** How long, in ms, the sparkle where a tap landed takes to fade. */
export const BURST_FOR = 900;

/** Where a tap landed, in the drawing's 100 units, when, and whether it caught a present. */
export interface Burst extends Point {
  at: number;
  caught: boolean;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** When the current flight lifted off, or the next one will (after its countdown). */
  liftoff: number;
  /** When the rocket last touched down, once it has. */
  landedAt?: number | undefined;
  /** The presents of the current flight already caught, by their drop number. */
  taken: number[];
  /** How many presents have been caught this visit. */
  caught: number;
  /** The taps whose sparkles are still fading. */
  bursts: Burst[];
  /** Where the pointer is, in the drawing's 100 units, while it is over the booth. */
  look?: Point | undefined;
  /** The `time` of the last frame. */
  last: number;
}

/** The game at the start of a visit: the first countdown starts at once. */
export function newGame(time: number): Game {
  return { liftoff: time + COUNTDOWN, taken: [], caught: 0, bursts: [], last: time };
}

/** Whether `at` is on the rocket as it stands on the pad. */
export function onRocket(at: Point): boolean {
  return Math.abs(at.x - PAD.x) < 6.5 && Math.abs(at.y - PAD.y) < 12;
}

/** The game brought up to `time`: touchdowns noted, and the next countdown begun once the rocket has rested. */
export function catchUp(game: Game, time: number): Game {
  let next = game;
  while (time >= next.liftoff + FLIGHT + REST)
    next = { ...next, landedAt: next.liftoff + FLIGHT, liftoff: next.liftoff + CYCLE, taken: [] };
  if (time >= next.liftoff + FLIGHT) next = { ...next, landedAt: next.liftoff + FLIGHT };
  return next;
}

/** One tap at `at` and `time`: launches the rocket from the pad, or catches a falling present. */
function press(game: Game, at: Point, time: number): Game {
  const since = time - game.liftoff;
  const burst = (caught: boolean) => [...game.bursts.slice(-5), { ...at, at: time, caught }];
  if (!flying(since)) {
    if (!onRocket(at)) return { ...game, bursts: burst(false) };
    return { ...game, liftoff: time, taken: [], bursts: burst(false) };
  }
  const present = presentHit(since, game.taken, at);
  if (!present) return { ...game, bursts: burst(false) };
  return {
    ...game,
    taken: [...game.taken, present.n],
    caught: game.caught + 1,
    bursts: burst(true),
  };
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
  let next: Game = {
    ...catchUp(game, time),
    look,
    last: time,
    bursts: game.bursts.filter((b) => time - b.at <= BURST_FOR),
  };
  if (!look) return next;
  for (let n = 0; n < pointer.presses; n++) next = press(next, look, time);
  return next;
}
