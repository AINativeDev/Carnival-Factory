/**
 * The game's rules for each frame: the round is first brought up to date
 * (`settle` in round.ts), and only then do the frame's pointer, keys and taps
 * act. Pointing low in the cave sends the elf running there; a tap on an
 * icicle throws a snowball that shatters it for a point; the first tap at rest
 * starts a round and a tap at its end plays again.
 */
import type { SquareKey, SquarePointer } from '../../../src/northpole/square';
import { CEILING, ICICLE_LENGTH, icicleAt, restElf, RUN_EDGE, tipAt } from './icicles';
import { FLIGHT, type Game, HEARTS, landing, settle, wholeRocks } from './round';

/** Pointing below this line sends the elf running; a tap above it throws. */
export const RUN_LINE = 66;
/** How near a tap must land to an icicle to throw at it. */
const AIM_REACH = 9;
/** How far one arrow key sends the elf. */
export const KEY_STEP = 12;
/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;

/** The booth as a visit finds it: at rest, the elf in the middle of the cave. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    hearts: HEARTS,
    elf: 50,
    goal: 50,
    judged: 0,
    shots: [],
    rocks: wholeRocks(),
    bursts: [],
    hitAt: -Infinity,
    last: time,
  };
}

/** Keeps a place along the floor within the cave's walls. */
const onFloor = (x: number) => Math.min(RUN_EDGE.right, Math.max(RUN_EDGE.left, x));

/** Where icicle `k` hangs at `time`: the middle of its length. */
function middleOf(game: Game, k: number, time: number) {
  const icicle = icicleAt(k, game.roundStart);
  return { icicle, y: tipAt(icicle, time) - ICICLE_LENGTH / 2 };
}

/**
 * The icicles a snowball thrown at `time` could still reach before they land:
 * hanging or falling, not landed, and not already aimed at.
 */
function targets(game: Game, time: number) {
  const found: { k: number; x: number; y: number }[] = [];
  for (let k = game.judged; ; k++) {
    const { icicle, y } = middleOf(game, k, time);
    if (icicle.start > time) break;
    const late = landing(icicle, game.rocks).at <= time + FLIGHT;
    if (!late && !game.shots.some((s) => s.k === k)) found.push({ k, x: icicle.x, y });
  }
  return found;
}

/** The icicle a tap at (x, y) aims at: the nearest one within reach, or undefined. */
export function aimAt(game: Game, time: number, x: number, y: number): number | undefined {
  let best: { k: number; d: number } | undefined;
  for (const t of targets(game, time)) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < AIM_REACH && (!best || d < best.d)) best = { k: t.k, d };
  }
  return best?.k;
}

/** The icicle a key throw aims at: the lowest one over the elf's head, or undefined. */
export function aimOverhead(game: Game, time: number): number | undefined {
  const over = targets(game, time).filter((t) => Math.abs(t.x - game.elf) < AIM_REACH * 1.5);
  return over.sort((a, b) => b.y - a.y).at(0)?.k;
}

/** A snowball at icicle `k`, or a puff of snow at (x, y) when there is none. */
function shoot(game: Game, time: number, k: number | undefined, x: number, y: number): Game {
  if (k === undefined)
    return { ...game, bursts: [...game.bursts, { x, y, at: time, kind: 'miss' }] };
  return {
    ...game,
    score: game.score + 1,
    shots: [...game.shots, { k, at: time, from: game.elf }],
  };
}

/** A new round from `time`, keeping the visit's best, and the elf where they stood or strolled at rest. */
function begin(game: Game, time: number): Game {
  const elf = game.phase === 'rest' ? restElf(time) : game.elf;
  return { ...newGame(time), phase: 'playing', best: game.best, elf, goal: game.goal };
}

/** Where the arrow keys send the elf, from `goal`. */
function steer(goal: number, keys: readonly SquareKey[]) {
  let next = goal;
  for (const key of keys) {
    if (key === 'left') next = onFloor(next - KEY_STEP);
    if (key === 'right') next = onFloor(next + KEY_STEP);
  }
  return next;
}

/** The game one frame on, at `time`, with the pointer and keys as they are now. */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
  keys: readonly SquareKey[] = [],
): Game {
  if (time < game.last) return newGame(time);
  let next = settle(game, time);
  const at = pointer && { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  let goal = steer(next.goal, keys);
  if (at && at.y >= RUN_LINE) goal = onFloor(at.x);
  next = { ...next, goal };
  const throws = keys.filter((k) => k === 'space' || k === 'enter' || k === 'up').length;
  const presses = pointer?.presses ?? 0;
  if (presses + throws < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  if (next.phase !== 'playing') return begin(next, time);
  if (at && at.y < RUN_LINE)
    for (let n = 0; n < presses; n++)
      next = shoot(next, time, aimAt(next, time, at.x, at.y), at.x, at.y);
  for (let n = 0; n < throws; n++)
    next = shoot(next, time, aimOverhead(next, time), next.elf, CEILING + ICICLE_LENGTH);
  return next;
}
