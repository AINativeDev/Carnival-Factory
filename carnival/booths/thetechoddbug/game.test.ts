import { describe, expect, it } from 'vitest';
import { newBoat, onScreen, SAIL_IN, SPOT_TIME, WANDER } from './boats';
import {
  advance,
  AGAIN,
  DEMO_REST,
  FLEET,
  type Game,
  LANTERNS,
  MAX_GAP,
  newGame,
  newRound,
  ROUND,
} from './game';
import { FLARE, idleAim, LAMP } from './harbour';

const SIZE = 400;
const FRAME = 50;

/** The pointer resting at `x`, `y` in units, with `presses` taps this frame. */
const at = (x: number, y: number, presses = 0) => ({
  x: (x / 100) * SIZE,
  y: (y / 100) * SIZE,
  down: presses > 0,
  presses,
});

/** Plays frames for `ms`, the pointer following `aim` when given. */
function play(game: Game, ms: number, aim?: (g: Game) => { x: number; y: number }) {
  let g = game;
  for (let t = 0; t < ms; t += FRAME) {
    const spot = aim?.(g);
    g = advance(g, g.last + FRAME, spot ? at(spot.x, spot.y) : undefined, SIZE);
  }
  return g;
}

/** The pointer on the first bathtub still wandering, nudged along the beam's line. */
const onFirstBoat = (g: Game) => {
  const boat = g.boats.find((b) => b.turned === null) ?? g.boats.at(0);
  return boat ? onScreen(boat, g.clock) : LAMP;
};

describe('a round', () => {
  it('starts with a fleet out on the water, the beam sweeping on its own', () => {
    const g = newGame(0);
    expect(g.boats).toHaveLength(FLEET);
    expect(g.played).toBe(false);
    const later = play(g, 2_000);
    expect(later.aim).toBeCloseTo(idleAim(later.last), 1);
    expect(later.clock).toBe(2_000);
  });

  it('holds the beam still in a round of your own while the pointer is away', () => {
    const g = { ...newRound(0, 0, 0, true), aim: 0.5 };
    expect(play(g, 1_000).aim).toBe(0.5);
  });

  it('loses a lantern for every bathtub left in the dark, and ends when they are gone', () => {
    // Point the beam away from the boats, at the low edge of its range.
    let g = newRound(0, 0, 4, true);
    g = { ...g, boats: [newBoat(9, 0)] };
    g = play(g, WANDER + 100, () => ({ x: 99, y: LAMP.y }));
    expect(g.lost).toBe(1);
    expect(g.bumps).toHaveLength(1);
    expect(g.boats).toHaveLength(1);
    g = play({ ...g, lost: LANTERNS - 1 }, WANDER + 100, () => ({ x: 99, y: LAMP.y }));
    expect(g.endedAt).not.toBeNull();
    expect(g.best).toBe(4);
  });

  it('guides a lit bathtub home, scores it and sends out another', () => {
    let g = newRound(0, 0, 0, true);
    g = { ...g, boats: [newBoat(2, -SAIL_IN)] };
    g = play(g, SPOT_TIME + 400, onFirstBoat);
    expect(g.boats[0]?.turned).not.toBeNull();
    g = play(g, 8_000, () => ({ x: 99, y: LAMP.y }));
    expect(g.home).toBe(1);
    expect(g.lastHome).toBeGreaterThan(0);
    expect(g.boats[0]?.seed).toBe(FLEET + 1);
  });

  it('ends at dawn after a minute, keeping the best of the visit only when played', () => {
    const played = play({ ...newRound(0, 0, 0, true), home: 7 }, ROUND + 100);
    expect(played.endedAt).not.toBeNull();
    expect(played.best).toBeGreaterThanOrEqual(7);
    const demo = play({ ...newGame(0), home: 7 }, ROUND + 100);
    expect(demo.best).toBe(0);
  });

  it('starts over by itself after a dawn nobody played', () => {
    let g = newGame(0);
    while (g.endedAt === null) g = advance(g, g.last + FRAME, undefined, SIZE);
    const ended = g.endedAt;
    g = play(g, DEMO_REST - FRAME);
    expect(g.endedAt).toBe(ended);
    g = play(g, FRAME * 2);
    expect(g.endedAt).toBeNull();
    expect(g.start).toBeGreaterThan(ended);
  });

  it('pauses over a long gap between frames rather than skipping ahead', () => {
    const g = advance(newGame(0), 60_000, undefined, SIZE);
    expect(g.clock).toBe(MAX_GAP);
    expect(advance(g, 10, undefined, SIZE).clock).toBe(MAX_GAP);
  });
});

describe('taps', () => {
  it('start a round of your own with a flare where they land, then more after a cooldown', () => {
    let g = play(newGame(0), 500);
    g = advance(g, g.last + FRAME, at(50, 70, 1), SIZE);
    expect(g.played).toBe(true);
    expect(g.home).toBe(0);
    expect(g.flare).toEqual({ x: 50, y: 70, at: g.clock });
    const first = g.flare;
    g = advance(g, g.last + FRAME, at(40, 60, 2), SIZE);
    expect(g.flare).toBe(first);
    g = play(g, FLARE.cooldown);
    g = advance(g, g.last + FRAME, at(40, 60, 1), SIZE);
    expect(g.flare?.x).toBe(40);
  });

  it('sail again at dawn once it has shown for a moment', () => {
    let g: Game = { ...newRound(0, 0, 0, true), home: 3 };
    while (g.endedAt === null) g = advance(g, g.last + FRAME, undefined, SIZE);
    expect(g.clock).toBeLessThanOrEqual(ROUND + FRAME);
    const best = g.best;
    expect(best).toBeGreaterThanOrEqual(3);
    g = advance(g, g.last + FRAME, at(50, 50, 1), SIZE);
    expect(g.endedAt).not.toBeNull();
    g = play(g, AGAIN);
    g = advance(g, g.last + FRAME, at(50, 50, 1), SIZE);
    expect(g.endedAt).toBeNull();
    expect(g.flare).toBeNull();
    expect(g.home).toBe(0);
    expect(g.best).toBe(best);
  });
});
