/**
 * Ladle Pour, the booth's game: a tap starts a round of five sugarloaves, and
 * each next tap pours the swinging ladle, judged by how near the sugarloaf it
 * is. The drips of each pour add litres to the chalkboard, and the board keeps
 * the best round of the visit. With nobody playing, the elf pours on its own.
 * The booth keeps one `Game` between frames, the only state it has.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { AUTO, APPROACH, autoLadle, autoPour, type Ladle, ladleAt, swingOffset } from './ladle';
import { dripsLanded, judge, LITRES, type Pour, pourLength, ROUND } from './pour';

/** A round with nobody at the booth this long, in ms, is dropped, and the elf pours on its own again. */
export const IDLE = 15_000;
/** After a round ends, a tap starts the next only once this long has passed, in ms. */
export const AGAIN = 600;
/** How long a tap's sparkle takes to fade, in ms. */
export const TAP_FADE = 700;

/** One round: when it started, its pours so far, and when its last flame was done. */
export interface Round {
  start: number;
  pours: Pour[];
  ended?: number | undefined;
}

/** Where a tap landed, in the drawing's 100 units, and when. */
export interface Tap extends Point {
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  round?: Round | undefined;
  best: number;
  /** The `time` of the last frame, and of the last frame the pointer was over the booth. */
  last: number;
  seen: number;
  /** Where the pointer is, in the drawing's 100 units, while it is over the booth. */
  look?: Point | undefined;
  taps: Tap[];
}

/** What the drawing shows at a moment: the latest pour, the ladle, the board's numbers. */
export interface Stage {
  playing: boolean;
  pour: Pour | undefined;
  ladle: Ladle;
  litres: number;
  best: number;
  /** Sugarloaves poured in this round. */
  poured: number;
  ended: boolean;
  /** Whether a tap now pours the ladle. */
  ready: boolean;
}

/** The game at the start of a visit: nobody playing, no best yet. */
export function newGame(time: number): Game {
  return { best: 0, last: time, seen: time, taps: [] };
}

/** When the round's ladle is ready for its next pour: at the start, or once the last pour is done. */
export function readyAt(round: Round): number {
  const last = round.pours.at(-1);
  return last ? last.at + pourLength(last.quality) : round.start;
}

/** When a tap pours the round's ladle: once it has swung in from the barrel over the kettle, so a tap is judged where it is seen. */
export function pourableAt(round: Round): number {
  return readyAt(round) + APPROACH;
}

/** The litres the round's drips have added to the board by `time`. */
export function litresOf(round: Round, time: number): number {
  return round.pours.reduce((sum, pour) => sum + dripsLanded(pour, time) * LITRES, 0);
}

/** The game brought up to `time`: a round whose last flame is done ends, and an abandoned one is dropped. */
function settle(game: Game, time: number): Game {
  const ended = endRound(game, time);
  // A pour needs the pointer, and the longest pour is shorter than IDLE, so a
  // round's last flame is always done before it is abandoned: ending it first
  // keeps its best even when a late frame reaches both moments at once.
  return time - game.seen > IDLE ? { ...ended, round: undefined } : ended;
}

/** The game with its round ended, its litres counted towards the best, once its last flame is done by `time`. */
function endRound(game: Game, time: number): Game {
  const { round } = game;
  if (!round || round.ended !== undefined || round.pours.length < ROUND) return game;
  const done = readyAt(round);
  if (time < done) return game;
  return {
    ...game,
    round: { ...round, ended: done },
    best: Math.max(game.best, litresOf(round, done)),
  };
}

/** One tap at `time`: starts a round, or pours the ladle when it is ready. */
function press(game: Game, at: Point, time: number): Game {
  const next = { ...game, taps: [...game.taps.slice(-4), { ...at, at: time }] };
  const { round } = game;
  if (!round || (round.ended !== undefined && time - round.ended > AGAIN))
    return { ...next, round: { start: time, pours: [] } };
  const from = pourableAt(round);
  if (round.ended !== undefined || time < from) return next;
  const offset = swingOffset(from, round.pours.length, time);
  const pour = { at: time, quality: judge(offset), offset };
  return { ...next, round: { ...round, pours: [...round.pours, pour] } };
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
    {
      ...game,
      last: time,
      seen: pointer ? time : game.seen,
      look,
      taps: game.taps.filter((t) => time - t.at <= TAP_FADE),
    },
    time,
  );
  if (!look) return next;
  for (let n = 0; n < pointer.presses; n++) next = press(next, look, time);
  return next;
}

/** What the drawing shows at `time`: the round being played, or the elf pouring on its own. */
export function stageOf(game: Game, time: number): Stage {
  const { round, best } = game;
  if (!round) {
    const pour = autoPour(time);
    const ladle = autoLadle(time);
    return { playing: false, pour, ladle, litres: 0, best, poured: 0, ended: false, ready: false };
  }
  const pour = round.pours.at(-1);
  const ready = readyAt(round);
  const ended = round.ended !== undefined;
  const from = pourableAt(round);
  // The ladle comes in at the swing's starting side, and swings once it is over the kettle.
  const swing = ended ? 0 : swingOffset(from, round.pours.length, Math.max(time, from));
  // Once the round is over the ladle rests by the barrel, as before the next pour.
  const ladle = ladleAt(pour, ended ? time + AUTO + APPROACH : ready, swing, time);
  const litres = litresOf(round, time);
  const poured = round.pours.length;
  return {
    playing: true,
    pour,
    ladle,
    litres,
    best,
    poured,
    ended,
    ready: !ended && time >= from,
  };
}
