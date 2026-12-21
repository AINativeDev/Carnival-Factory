/**
 * The five surprises a tap at Club Flib plays, and how each one runs in time:
 * sparks flying up from the fire, the festoon lights going disco, a shout of
 * "Another round!" with everyone cheering, a penguin tumbling off its log and
 * getting back up, and a fresh log thrown onto the fire from the woodpile.
 * Plain functions of a surprise's progress, from 0 at its start to 1 at its end.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The surprises, in the order the tally at the top shows them. */
export const KINDS = ['sparks', 'disco', 'cheer', 'tumble', 'log'] as const;

/** One of the five surprises. */
export type Kind = (typeof KINDS)[number];

/** How long each surprise plays, in ms. */
export const LENGTH: Readonly<Record<Kind, number>> = {
  sparks: 2_400,
  disco: 6_000,
  cheer: 3_200,
  tumble: 3_400,
  log: 3_600,
};

/** How long `kind` plays, in ms, from its place in KINDS. */
function lengthOf(kind: Kind): number {
  return Object.values(LENGTH)[KINDS.indexOf(kind)] ?? 0;
}

/** A surprise, and the `time` it started. */
export interface Surprise {
  kind: Kind;
  at: number;
}

/** A number from 0 to 1 that looks random but is always the same for the same tap. */
function dice(time: number, count: number): number {
  const x = Math.sin(time * 12.9898 + count * 78.233) * 43_758.5453;
  return x - Math.floor(x);
}

/** The surprise a tap at `time`, the `count`th of the visit, plays: any but the one just played. */
export function pick(time: number, count: number, previous?: Kind): Kind {
  const choices = KINDS.filter((kind) => kind !== previous);
  return choices[Math.floor(dice(time, count) * choices.length)] ?? 'sparks';
}

/** How far through `surprise` is at `time`, from 0 to 1, or undefined when it isn't playing. */
export function progress(surprise: Surprise, time: number): number | undefined {
  const p = (time - surprise.at) / lengthOf(surprise.kind);
  return p < 0 || p > 1 ? undefined : p;
}

/** The progress of the latest surprise of `kind` still playing at `time`, if one is. */
export function latest(
  surprises: readonly Surprise[],
  kind: Kind,
  time: number,
): number | undefined {
  const last = surprises.filter((s) => s.kind === kind).at(-1);
  return last && progress(last, time);
}

/** A smooth step from 0 to 1 as `p` goes from `from` to `to`. */
function ease(p: number, from: number, to: number): number {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * The tumbling penguin at `p`: how far it has tipped back off its log, 1 flat
 * on the snow, and how high its little hop back onto the log is.
 */
export function tumbleOf(p: number): { tilt: number; hop: number } {
  const tilt = p < 0.5 ? ease(p, 0, 0.2) : 1 - ease(p, 0.5, 0.75);
  const hop = p > 0.75 && p < 1 ? Math.sin(((p - 0.75) / 0.25) * Math.PI) : 0;
  return { tilt, hop };
}

/** Where the thrown log is at `p`, in an arc from the woodpile to the fire, or undefined once it has landed. */
export function logFlight(p: number, from: Point, to: Point): Point | undefined {
  if (p > 0.4) return undefined;
  const t = p / 0.4;
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 12,
  };
}

/** How much the fire flares up at `p` of a log's surprise: at once as the log lands, then slowly down. */
export function flareOf(p: number): number {
  return p < 0.4 ? 0 : 1 - ease(p, 0.4, 1);
}

/** How strong the disco is at `p`: fading in, a good long dance, fading out. */
export function discoOf(p: number): number {
  return Math.min(ease(p, 0, 0.12), 1 - ease(p, 0.85, 1));
}

/** The cheer at `p`: how high everyone bounces, and how much the "Another round!" bubble shows. */
export function cheerOf(p: number): { bounce: number; bubble: number } {
  const bounce = Math.abs(Math.sin(p * Math.PI * 5)) * (1 - p);
  return { bounce, bubble: Math.min(ease(p, 0, 0.08), 1 - ease(p, 0.85, 1)) };
}
