/**
 * Combo Rush, the booth's game: a tap starts a round, and a ring closes on the
 * hero's fist towards each beat. Tap as it closes and the hero lands a rising
 * uppercut; the beats come a little quicker after every hit. A tap too early,
 * or a beat let pass, ends the round, and the cabinet keeps the visit's best
 * combo. With nobody playing, the cabinet runs its demo. The booth keeps one
 * `Game` between frames, the only state it has.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { BOUT, CONTACT, demoHits, demoSince } from './moves';

export { BOUT } from './moves';

/** From the tap that starts a round to its first beat, in ms. */
export const LEAD = 1_600;
/** The gap between the first two beats, in ms. */
const FIRST_GAP = 1_300;
/** The quickest the beats ever come, in ms apart. */
export const QUICKEST = 600;
/** How much quicker each hit makes the next beat, in ms. */
const QUICKEN = 50;
/** How near the beat a tap lands an uppercut at all, in ms either side. */
export const GOOD = 170;
/** How near the beat a tap lands a perfect one, in ms either side. */
export const PERFECT = 70;
/** After a round ends, a tap starts the next only once this long has passed, in ms. */
export const AGAIN = 700;
/** A round with nobody at the booth this long, in ms, is dropped for the demo. */
export const IDLE = 15_000;
/** How long a tap's pixel burst takes to fade, in ms. */
export const TAP_FADE = 600;

/** How well a tap met the beat. */
export type Grade = 'perfect' | 'good';

/** One round: when it started, its combo so far, its latest hit and when it ended. */
export interface Round {
  start: number;
  combo: number;
  last?: { at: number; grade: Grade } | undefined;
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

/** What the cabinet shows at a moment. */
export interface Stage {
  playing: boolean;
  ended: boolean;
  combo: number;
  best: number;
  /** How far into the hero's latest uppercut, in ms, or undefined with none. */
  since: number | undefined;
  /** How near the next beat is, from 0 to 1, while a round is on. */
  cue: number | undefined;
  /** Whether a tap now would land on the beat. */
  onBeat: boolean;
  grade: Grade | undefined;
  /** How much of the ice block is left, from 1 down to 0. */
  ice: number;
  /** Whether the bout's last uppercut has just shattered the block. */
  smashed: boolean;
}

/** The game at the start of a visit: nobody playing, no best yet. */
export function newGame(time: number): Game {
  return { best: 0, last: time, seen: time, taps: [] };
}

/** The gap after the beat that made a combo of `hits`, in ms. */
export function gapAfter(hits: number): number {
  return Math.max(QUICKEST, FIRST_GAP - hits * QUICKEN);
}

/** When the round's next beat falls. */
export function beatAt(round: Pick<Round, 'start' | 'combo'>): number {
  let at = round.start + LEAD;
  for (let hit = 0; hit < round.combo; hit++) at += gapAfter(hit);
  return at;
}

/** The grade of a tap `offset` ms from the beat, or undefined when it misses. */
export function judge(offset: number): Grade | undefined {
  if (Math.abs(offset) <= PERFECT) return 'perfect';
  return Math.abs(offset) <= GOOD ? 'good' : undefined;
}

/** How far the cue ring has closed towards the next beat at `time`, from 0 to 1. */
export function cueOf(round: Pick<Round, 'start' | 'combo'>, time: number): number {
  const span = round.combo ? gapAfter(round.combo - 1) : LEAD;
  return Math.min(1, Math.max(0, 1 - (beatAt(round) - time) / span));
}

/** The game with its round ended at `at`, its combo counted towards the best. */
function endAt(game: Game, round: Round, at: number): Game {
  return { ...game, round: { ...round, ended: at }, best: Math.max(game.best, round.combo) };
}

/** The game brought up to `time`: a beat let pass ends the round, and an abandoned one is dropped. */
function settle(game: Game, time: number): Game {
  const { round } = game;
  const missed = round && round.ended === undefined && time > beatAt(round) + GOOD;
  // Ending it first keeps its best even when one late frame reaches both moments.
  const ended = missed ? endAt(game, round, beatAt(round) + GOOD) : game;
  return time - game.seen > IDLE ? { ...ended, round: undefined } : ended;
}

/** One tap at `time`: starts a round, lands an uppercut on the beat, or ends the round too early. */
function press(game: Game, at: Point, time: number): Game {
  const next = { ...game, taps: [...game.taps.slice(-5), { ...at, at: time }] };
  const { round } = game;
  if (!round || (round.ended !== undefined && time - round.ended > AGAIN))
    return { ...next, round: { start: time, combo: 0 } };
  if (round.ended !== undefined) return next;
  const grade = judge(time - beatAt(round));
  if (!grade) return endAt(next, round, time);
  return { ...next, round: { ...round, combo: round.combo + 1, last: { at: time, grade } } };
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
  // Judged against the pointer's last visit before this one, so a pointer
  // coming back after a long gap still finds the abandoned round dropped.
  const settled = settle(
    { ...game, last: time, look, taps: game.taps.filter((t) => time - t.at <= TAP_FADE) },
    time,
  );
  let next = { ...settled, seen: pointer ? time : game.seen };
  if (!look) return next;
  for (let n = 0; n < pointer.presses; n++) next = press(next, look, time);
  return next;
}

/** What the cabinet shows at `time`: the round being played, or the demo. */
export function stageOf(game: Game, time: number): Stage {
  const { round, best } = game;
  if (!round) {
    const hits = demoHits(time);
    const demo = { playing: false, ended: false, combo: 0, best, cue: undefined, onBeat: false };
    const since = demoSince(time);
    return { ...demo, since, grade: undefined, ice: 1 - hits / BOUT, smashed: hits === BOUT };
  }
  const { combo, last } = round;
  const ended = round.ended !== undefined;
  const bout = combo % BOUT;
  const smashed = combo > 0 && bout === 0;
  return {
    playing: true,
    ended,
    combo,
    // A round setting a record shows it as the best while it is still on.
    best: Math.max(best, combo),
    since: last && time - last.at + CONTACT,
    cue: ended ? undefined : cueOf(round, time),
    onBeat: !ended && judge(time - beatAt(round)) !== undefined,
    grade: last?.grade,
    ice: smashed ? 0 : 1 - bout / BOUT,
    smashed,
  };
}
