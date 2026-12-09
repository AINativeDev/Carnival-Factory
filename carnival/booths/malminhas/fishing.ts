/**
 * The game at the hole: tap while the bobber dips to land a fish. A tap before
 * a bite scares the fish off, and a fish nobody taps for gets away after the
 * last bite. A round is five casts, with the visit's best kept in memory only.
 * With nobody there the fisher lands a fish alone, so the map's demo loops
 * on. The booth keeps one `Pond` between frames, its only memory, and
 * `advance` first brings it up to the frame's `time`, judging each thing at
 * the time it happened, before that frame's taps act.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { BITE, BITES, biteAt, biting, FISH_FROM, newTrip, nextStart, type Trip } from './trip';

/** Casts in one round of the game. */
export const TRIES = 5;

/** How a cast went: landed, scared off by an early tap, or got away untapped. */
export type Verdict = 'caught' | 'early' | 'gone';

/** All the booth remembers, for one visit. */
export interface Pond {
  trip: Trip;
  /** Casts judged this round. */
  casts: number;
  /** Fish landed this round. */
  caught: number;
  /** The most fish landed in one round this visit. */
  best: number;
  /** How the last judged cast went, and when. */
  verdict: { kind: Verdict; at: number } | null;
  /** Where the last tap landed on the drawing, in 0 to 100 units, and when. */
  splash: { x: number; y: number; at: number } | null;
  /** The `time` of the last frame. */
  last: number;
  /**
   * Whether the pointer was over the drawing at the last frame, so a trip that
   * starts before the next frame waits for a tap too.
   */
  attended: boolean;
}

/** The pond at the start of a visit: the fisher about to step out, a fresh round. */
export function newPond(time: number): Pond {
  return {
    trip: newTrip(1, time),
    casts: 0,
    caught: 0,
    best: 0,
    verdict: null,
    splash: null,
    last: time,
    attended: false,
  };
}

/** Whether the round's casts are all used up, so the next tap starts a new round. */
export function roundOver(pond: Pond): boolean {
  return pond.casts >= TRIES;
}

/** When the fisher lands a fish alone, with nobody there to tap: on the second bite. */
export function autoCatchAt(trip: Trip): number {
  return biteAt(trip, 1) + BITE * 0.45;
}

/** Whether this trip's cast counts towards the round: someone is there and the round is on. */
function judged(pond: Pond): boolean {
  return pond.trip.attended && !roundOver(pond);
}

/** The pond brought up to `time`: lines that came out on their own, and trips that started. */
function catchUp(pond: Pond, time: number): Pond {
  let p = pond;
  for (;;) {
    const { trip } = p;
    if (trip.endAt === null) {
      if (!judged(p)) {
        const at = autoCatchAt(trip);
        if (time < at) return p;
        p = { ...p, trip: { ...trip, endAt: at, caught: true } };
      } else {
        const at = biteAt(trip, BITES - 1) + BITE;
        if (time < at) return p;
        const verdict = { kind: 'gone' as const, at };
        p = { ...p, casts: p.casts + 1, verdict, trip: { ...trip, endAt: at } };
      }
    }
    const next = nextStart(p.trip) ?? Infinity;
    if (time < next) return p;
    p = { ...p, trip: { ...newTrip(p.trip.number + 1, next), attended: p.attended } };
  }
}

/** The pond after a tap at `time`: a new round if the last is over, else the cast judged. */
function tapAt(pond: Pond, time: number): Pond {
  if (roundOver(pond)) return { ...pond, casts: 0, caught: 0, verdict: null };
  const { trip } = pond;
  if (trip.endAt !== null || time < trip.start + FISH_FROM) return pond;
  const casts = pond.casts + 1;
  if (!biting(trip, time)) {
    return { ...pond, casts, verdict: { kind: 'early', at: time }, trip: { ...trip, endAt: time } };
  }
  const caught = pond.caught + 1;
  return {
    ...pond,
    casts,
    caught,
    best: Math.max(pond.best, caught),
    verdict: { kind: 'caught', at: time },
    trip: { ...trip, endAt: time, caught: true },
  };
}

/**
 * The pond one frame on, at `time`, with the pointer as it is now. A pointer
 * over the drawing means someone is there, so the fisher waits for their tap;
 * each of the frame's taps acts in turn, so one can start a new round and the
 * next land a fish, and the splash shows where they landed.
 */
export function advance(
  pond: Pond,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Pond {
  if (time < pond.last) return newPond(time);
  let p = catchUp(pond, time);
  if (pointer) {
    p = { ...p, trip: { ...p.trip, attended: true } };
    if (pointer.presses > 0) {
      const splash = { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100, at: time };
      p = { ...p, splash };
    }
    for (let n = 0; n < pointer.presses; n++) p = tapAt(p, time);
  }
  return { ...p, last: time, attended: pointer !== undefined };
}
