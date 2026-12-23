/**
 * The oratorio's rules: the conductor's beat, how a tap is judged against it,
 * the round's score and the visit's best. The `Oratorio` is the booth's one
 * memory, for this visit; everything that moves still moves from `time`.
 */
import type { SquarePointer } from '../../../src/northpole/square';

/** One beat, in ms: the conductor's baton falls on each, at 80 beats a minute. */
export const BEAT = 750;
/** How far from the beat a tap may land, in ms, and still be perfect. */
export const PERFECT = 90;
/** How far from the beat a tap may land, in ms, and still be good. */
export const GOOD = 200;
/** The taps in one round: a chorale phrase of twelve beats. */
export const PHRASE = 12;
/** How long the choir swells after a perfect tap, in ms. */
const SWELL = 500;

/** How a tap was judged: on the beat, near it, or off it. */
export type Verdict = 'perfect' | 'good' | 'off';

/** The round so far and the visit's best, with the last tap's verdict and where it landed. */
export interface Oratorio {
  taps: number;
  score: number;
  streak: number;
  best: number;
  verdict: { kind: Verdict; at: number; x: number; y: number } | null;
  /** The beat the last tap counted on, so one beat never scores twice. */
  beat: number;
  last: number;
}

/** A quiet church square, nobody conducting yet. */
export function newOratorio(): Oratorio {
  return { taps: 0, score: 0, streak: 0, best: 0, verdict: null, beat: -1, last: 0 };
}

/** The nearest beat to `time`, counted from the first. */
function nearestBeat(time: number) {
  return Math.round(time / BEAT);
}

/** How far `time` is from the nearest beat, in ms: negative before it, positive after. */
export function beatOffset(time: number) {
  return time - nearestBeat(time) * BEAT;
}

/** How far through its beat `time` is, from 0 on the beat to just under 1. */
export function beatPhase(time: number) {
  return (time % BEAT) / BEAT;
}

/** The verdict on a tap at `time`. */
export function judge(time: number): Verdict {
  const off = Math.abs(beatOffset(time));
  if (off <= PERFECT) return 'perfect';
  return off <= GOOD ? 'good' : 'off';
}

/** The most one tap can score. */
const MOST = 2;

/** What a verdict scores: two on the beat, one near it, none off it. */
function pointsFor(kind: Verdict) {
  if (kind === 'perfect') return MOST;
  return kind === 'good' ? 1 : 0;
}

/** A tap at `time` landing at `where`: judged and scored, a fresh round after a full one. */
export function tap(show: Oratorio, time: number, where: { x: number; y: number }): Oratorio {
  const beat = nearestBeat(time);
  if (beat === show.beat) return show;
  const round = show.taps >= PHRASE ? { ...show, taps: 0, score: 0, streak: 0 } : show;
  const kind = judge(time);
  const score = round.score + pointsFor(kind);
  return {
    ...round,
    taps: round.taps + 1,
    score,
    streak: kind === 'off' ? 0 : round.streak + 1,
    best: Math.max(round.best, score),
    verdict: { kind, at: time, x: where.x, y: where.y },
    beat,
  };
}

/** How full of glowing notes the steeple is: the round's score out of the most it could be. */
export function steepleFill(show: Oratorio) {
  return show.score / (PHRASE * MOST);
}

/** How strongly the choir swells at `time`, from 1 on a perfect tap fading to 0. */
export function swell(show: Oratorio, time: number) {
  const { verdict } = show;
  if (verdict?.kind !== 'perfect') return 0;
  return Math.max(0, 1 - (time - verdict.at) / SWELL);
}

/**
 * The oratorio after a frame at `time`: a fresh start if time ran backwards,
 * then this frame's presses as one tap, since they all land at the same moment.
 */
export function advance(
  show: Oratorio,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Oratorio {
  const now = time < show.last ? newOratorio() : show;
  const stepped = { ...now, last: time };
  if (!pointer || pointer.presses < 1) return stepped;
  return tap(stepped, time, { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 });
}
