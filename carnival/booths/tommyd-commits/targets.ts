/**
 * The gallery's targets: tin stars, ducks and bullseyes riding their rails
 * across the back wall, each lane its own way and a little faster as the round
 * goes on, and a gold present now and then along the high wire. Where each one
 * is comes from the round's seconds alone, so nothing about them is kept
 * between frames except which ones were knocked down, and when.
 */

/** What a target is, which says how it's drawn and what it scores. */
export type TargetKind = 'star' | 'duck' | 'bullseye' | 'present';

/** One rail of targets: what rides it, how high, how big, how many and how fast (units a second). */
export interface Lane {
  kind: TargetKind;
  y: number;
  r: number;
  count: number;
  speed: number;
  points: number;
}

/** The window the targets show through, between the stall's posts, in the drawing's 0 to 100 units. */
export const LEFT = 12;
/** The window's right edge, at the right-hand post. */
export const RIGHT = 88;

/** The three rails, top to bottom: the smaller and quicker, the more it scores. */
export const LANES: readonly Lane[] = [
  { kind: 'star', y: 34, r: 4, count: 4, speed: 10, points: 30 },
  { kind: 'duck', y: 48, r: 5, count: 5, speed: -7, points: 20 },
  { kind: 'bullseye', y: 63, r: 5.5, count: 4, speed: 4.5, points: 10 },
];

/** The gold present on the high wire: how often one sets off and how long it takes to cross, in ms. */
export const PRESENT = { y: 26, r: 4, points: 50, every: 7_000, crossing: 2_600 } as const;

/** How long a knocked target lies flat before it stands up again, in ms. */
export const RESET = 2_400;

/** How much faster the rails run with each second of a round, up to the round's end. */
const RAMP = 0.02;
const RAMP_UNTIL = 30;

/** How far each rail loops: the window and a little more, so a target slips behind each post. */
const LOOP = RIGHT - LEFT + 12;

/** A target where it is now: its lane (-1 for the present), its place on that lane and its size. */
export interface Target {
  lane: number;
  slot: number;
  kind: TargetKind;
  x: number;
  y: number;
  r: number;
  points: number;
}

/** A knocked-down target: which lane and slot, and when it fell. */
export interface Knock {
  lane: number;
  slot: number;
  at: number;
}

/** How far a rail moving at `speed` has carried its targets `seconds` into a round, speeding up as it goes. */
export function travel(speed: number, seconds: number): number {
  const ramping = Math.min(seconds, RAMP_UNTIL);
  const steady = Math.max(0, seconds - RAMP_UNTIL) * (1 + RAMP * RAMP_UNTIL);
  return speed * (ramping + (RAMP * ramping * ramping) / 2 + steady);
}

const wrap = (value: number, length: number) => ((value % length) + length) % length;

/** How many seconds of their resting pace the rails ran ahead in `round` seconds of a round. */
export const gained = (round: number) => travel(1, round) - round;

/**
 * Every target `seconds` into its ride, `round` seconds of them in a round, the present only while
 * it's on its way across. The rails run at their resting pace until the round and speed up from
 * there, `ahead` the seconds they gained in earlier rounds, so a round's start carries on from
 * where the targets were.
 */
export function targetsAt(seconds: number, round = seconds, ahead = 0): Target[] {
  const targets: Target[] = LANES.flatMap((lane, n) =>
    Array.from({ length: lane.count }, (_, slot) => {
      const rode = lane.speed * (seconds - round + ahead) + travel(lane.speed, round);
      const along = wrap((slot * LOOP) / lane.count + rode, LOOP);
      // The bullseyes bob on their sticks, each to its own beat.
      const bob = lane.kind === 'bullseye' ? Math.sin(seconds * 2 + slot * 1.7) * 1.5 : 0;
      const { kind, r, points } = lane;
      return { kind, r, points, lane: n, slot, x: LEFT - 6 + along, y: lane.y + bob };
    }),
  );
  const ms = Math.max(0, seconds * 1000);
  const into = ms % PRESENT.every;
  if (into < PRESENT.crossing) {
    const x = LEFT - 6 + (into / PRESENT.crossing) * (LOOP + 2);
    const slot = Math.floor(ms / PRESENT.every);
    targets.push({
      kind: 'present',
      lane: -1,
      slot,
      x,
      y: PRESENT.y,
      r: PRESENT.r,
      points: PRESENT.points,
    });
  }
  return targets;
}

/** Whether the target in `lane` and `slot` is standing at `time`, not lying knocked down. */
export function standing(knocks: readonly Knock[], lane: number, slot: number, time: number) {
  return !knocks.some((k) => k.lane === lane && k.slot === slot && time - k.at < RESET);
}

/**
 * The standing target that a cork at (x, y) hits, `seconds` into the ride, `round` into the
 * round and `ahead` (as `targetsAt`), if any. The cork must land in the window: the posts hide whatever is
 * behind them, even half a target.
 */
export function hitAt(
  knocks: readonly Knock[],
  seconds: number,
  time: number,
  { x, y }: { x: number; y: number },
  round = seconds,
  ahead = 0,
): Target | undefined {
  if (x <= LEFT || x >= RIGHT) return undefined;
  return targetsAt(seconds, round, ahead).find(
    (t) => Math.hypot(x - t.x, y - t.y) <= t.r + 0.5 && standing(knocks, t.lane, t.slot, time),
  );
}
