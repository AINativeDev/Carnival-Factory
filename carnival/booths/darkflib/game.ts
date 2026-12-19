/**
 * The surprise hunt, the booth's game: every tap plays one of the five
 * surprises at random, and the tally at the top fills in as each is found.
 * Finding all five ends the hunt, and the visit keeps the fewest taps it took.
 * The booth keeps one `Game` between frames, the only state it has.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { type Kind, KINDS, pick, progress, type Surprise } from './surprises';

/** How long a tap's ring of sparkle takes to fade, in ms. */
export const TAP_FADE = 700;
/** After the hunt is won, taps only celebrate for this long, in ms, before the next starts a new hunt. */
export const AGAIN = 1_200;

/** Where a tap landed, in the drawing's 100 units, and when. */
export interface Tap extends Point {
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** The `time` of the last frame. */
  last: number;
  /** Where the pointer is, in the drawing's 100 units, while it is over the booth. */
  look?: Point | undefined;
  taps: Tap[];
  /** The surprises still playing. */
  surprises: Surprise[];
  /** The surprises this hunt has found, and how many taps it has taken. */
  found: Kind[];
  tries: number;
  /** When this hunt found the last of the five. */
  done?: number | undefined;
  /** The fewest taps a hunt of this visit took to find all five. */
  best?: number | undefined;
  /** Every tap of the visit, so each picks its own surprise. */
  count: number;
}

/** The game at the start of a visit: nothing found, nothing playing. */
export function newGame(time: number): Game {
  return { last: time, taps: [], surprises: [], found: [], tries: 0, count: 0 };
}

/** One tap at `time`: a new hunt if the last one is won, then a surprise, ticked off if it's new. */
function press(game: Game, at: Point, time: number): Game {
  const won = game.done !== undefined && time - game.done > AGAIN;
  const hunt = won ? { ...game, found: [], tries: 0, done: undefined } : game;
  const kind = pick(time, game.count, game.surprises.at(-1)?.kind);
  const found = hunt.found.includes(kind) ? hunt.found : [...hunt.found, kind];
  const finished = hunt.done === undefined && found.length === KINDS.length;
  const tries = hunt.done === undefined ? hunt.tries + 1 : hunt.tries;
  return {
    ...hunt,
    taps: [...hunt.taps.slice(-4), { ...at, at: time }],
    surprises: [...hunt.surprises.filter((s) => s.kind !== kind), { kind, at: time }],
    found,
    tries,
    count: game.count + 1,
    done: finished ? time : hunt.done,
    best: finished ? Math.min(hunt.best ?? tries, tries) : hunt.best,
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
    ...game,
    last: time,
    look,
    taps: game.taps.filter((t) => time - t.at <= TAP_FADE),
    surprises: game.surprises.filter((s) => progress(s, time) !== undefined),
  };
  if (!look) return next;
  for (let n = 0; n < pointer.presses; n++) next = press(next, look, time);
  return next;
}
