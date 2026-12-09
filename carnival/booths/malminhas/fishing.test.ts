import { describe, expect, it } from 'vitest';
import { advance, autoCatchAt, newPond, type Pond, roundOver, TRIES } from './fishing';
import { BITE, BITES, biteAt, FISH_FROM, FREEZE, HOME, newTrip, nextStart, REEL } from './trip';

const SIZE = 200;
const FRAME = 1000 / 60;

/** Plays frames from `pond` up to `until`, with the same pointer every frame. */
function playTo(pond: Pond, until: number, pointer?: typeof hover): Pond {
  let p = pond;
  for (let t = p.last + FRAME; t <= until; t += FRAME) p = advance(p, t, pointer, SIZE);
  return p;
}

const hover = { x: 120, y: 140, down: false, presses: 0 };
const tap = { x: 150, y: 150, down: true, presses: 1 };

/** Hovers until the middle of the trip's bite `k`, then taps there. */
function tapOnBite(pond: Pond, k: number): Pond {
  const at = biteAt(pond.trip, k) + BITE / 2;
  return advance(playTo(pond, at - 1, hover), at, tap, SIZE);
}

describe('fishing at the hole', () => {
  it('catches a fish on its own when nobody is there, without scoring it', () => {
    const start = newPond(0);
    const at = autoCatchAt(start.trip);
    const p = playTo(start, at + 100);
    expect(p.trip.endAt).toBe(at);
    expect(p.trip.caught).toBe(true);
    expect(p.caught).toBe(0);
    expect(p.casts).toBe(0);
    expect(p.verdict).toBeNull();
  });

  it('starts the next trip once the fisher is home and the hole has frozen', () => {
    const start = newPond(0);
    const end = autoCatchAt(start.trip) + REEL + HOME + FREEZE;
    const p = playTo(start, end + 50);
    expect(p.trip.number).toBe(2);
    expect(p.trip.start).toBe(end);
    expect(p.trip.endAt).toBeNull();
  });

  it('judges a late frame at the time each thing happened', () => {
    const start = newPond(0);
    const first = autoCatchAt(start.trip);
    const p = advance(start, first + REEL + HOME + FREEZE + 10, undefined, SIZE);
    expect(p.trip.number).toBe(2);
    expect(p.trip.start).toBe(first + REEL + HOME + FREEZE);
    const far = advance(start, 200_000, undefined, SIZE);
    expect(far.trip.number).toBeGreaterThan(5);
    expect(far.last).toBe(200_000);
  });

  it('lands a fish when the tap comes while the bobber dips', () => {
    const p = tapOnBite(newPond(0), 0);
    expect(p.trip.caught).toBe(true);
    expect(p.trip.endAt).toBe(p.last);
    expect(p.caught).toBe(1);
    expect(p.casts).toBe(1);
    expect(p.best).toBe(1);
    expect(p.verdict?.kind).toBe('caught');
    expect(p.splash).toEqual({ x: 75, y: 75, at: p.last });
  });

  it('scares the fish off with a tap before the bobber dips', () => {
    const start = newPond(0);
    const at = biteAt(start.trip, 0) - 300;
    const p = advance(playTo(start, at - 1, hover), at, tap, SIZE);
    expect(p.trip.caught).toBe(false);
    expect(p.trip.endAt).toBe(at);
    expect(p.casts).toBe(1);
    expect(p.caught).toBe(0);
    expect(p.verdict?.kind).toBe('early');
  });

  it('only splashes for a tap before the line is in, or after it is out', () => {
    const start = newPond(0);
    const early = advance(start, FISH_FROM - 100, tap, SIZE);
    expect(early.trip.endAt).toBeNull();
    expect(early.casts).toBe(0);
    expect(early.splash?.at).toBe(FISH_FROM - 100);
    const landed = tapOnBite(newPond(0), 0);
    const again = advance(landed, landed.last + 200, tap, SIZE);
    expect(again.casts).toBe(1);
    expect(again.splash?.at).toBe(landed.last + 200);
  });

  it('lets the fish get away when someone is there but never taps', () => {
    const start = newPond(0);
    const gone = biteAt(start.trip, BITES - 1) + BITE;
    const p = playTo(start, gone + 50, hover);
    expect(p.trip.endAt).toBe(gone);
    expect(p.trip.caught).toBe(false);
    expect(p.casts).toBe(1);
    expect(p.verdict).toEqual({ kind: 'gone', at: gone });
  });

  it('plays rounds of five casts, keeps the best, and a tap after one starts the next', () => {
    let p = newPond(0);
    for (let n = 0; n < TRIES; n++) {
      p = tapOnBite(p, n % 2);
      const next = nextStart(p.trip) ?? 0;
      p = playTo(p, next + 20, hover);
    }
    expect(roundOver(p)).toBe(true);
    expect(p.caught).toBe(TRIES);
    expect(p.best).toBe(TRIES);

    // While the round is over the fisher fishes alone, and nothing counts.
    p = playTo(p, autoCatchAt(p.trip) + 20, hover);
    expect(p.trip.caught).toBe(true);
    expect(p.casts).toBe(TRIES);

    p = advance(p, p.last + 20, tap, SIZE);
    expect(roundOver(p)).toBe(false);
    expect(p.casts).toBe(0);
    expect(p.caught).toBe(0);
    expect(p.best).toBe(TRIES);
    expect(p.verdict).toBeNull();
  });

  it('keeps a trip that starts during a late frame waiting for the player still there', () => {
    const landed = tapOnBite(newPond(0), 0);
    const next = nextStart(landed.trip) ?? 0;
    const p = advance(landed, next + autoCatchAt(newTrip(2, 0)) + 100, hover, SIZE);
    expect(p.trip.number).toBe(2);
    expect(p.trip.endAt).toBeNull();
    const gone = biteAt(p.trip, BITES - 1) + BITE;
    const missed = advance(p, gone + 10, hover, SIZE);
    expect(missed.casts).toBe(2);
    expect(missed.verdict).toEqual({ kind: 'gone', at: gone });
  });

  it('lets the fisher fish alone on a trip that starts after the player left', () => {
    const landed = tapOnBite(newPond(0), 0);
    const left = advance(landed, landed.last + 20, undefined, SIZE);
    const next = nextStart(left.trip) ?? 0;
    const p = advance(left, next + autoCatchAt(newTrip(2, 0)) + 100, hover, SIZE);
    expect(p.trip.number).toBe(2);
    expect(p.trip.caught).toBe(true);
    expect(p.casts).toBe(1);
  });

  it('acts on every tap of a frame: a new round, then the catch', () => {
    let p = newPond(0);
    for (let n = 0; n < TRIES; n++) {
      p = advance(p, biteAt(p.trip, 0) - 300, tap, SIZE);
      p = playTo(p, (nextStart(p.trip) ?? 0) + 20, hover);
    }
    expect(roundOver(p)).toBe(true);
    const at = biteAt(p.trip, 0) + BITE / 2;
    p = advance(playTo(p, at - 1, hover), at, { ...tap, presses: 2 }, SIZE);
    expect(p.casts).toBe(1);
    expect(p.caught).toBe(1);
    expect(p.verdict).toEqual({ kind: 'caught', at });
  });

  it('starts afresh if time runs backwards', () => {
    const p = tapOnBite(newPond(0), 0);
    const fresh = advance(p, 10, undefined, SIZE);
    expect(fresh.caught).toBe(0);
    expect(fresh.best).toBe(0);
    expect(fresh.trip.start).toBe(10);
  });
});
