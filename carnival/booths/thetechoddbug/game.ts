/**
 * Guide the penguins home: the round, the beam's aim, the flare, the lanterns
 * and the best of this visit. The booth keeps one `Game` between frames, its
 * only state, and `advance` moves it on. A late frame first plays the time it
 * missed in small steps, so each bathtub is judged where it was then, and only
 * then lets the frame's taps act (the snowball toss's `land` is the pattern).
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { arrived, type Boat, lightUp, newBoat, onScreen, strayed } from './boats';
import { aimAt, type Flare, flareReady, idleAim, inBeam, inFlare, turnToward } from './harbour';

/** How long a round lasts, in ms, before the dawn ends it. */
export const ROUND = 60_000;
/** The lanterns on the lighthouse: how many bathtubs may be lost before the round ends early. */
export const LANTERNS = 3;
/** How many bathtubs are out on the water at once. */
export const FLEET = 4;
/** The longest step the harbour moves in at once, in ms. */
const STEP = 50;
/** The most of a gap between frames that plays; a longer one, such as a hidden tab, pauses. */
export const MAX_GAP = 1_000;
/** How long the dawn shows before a tap may sail again, in ms. */
export const AGAIN = 800;
/** How long the dawn of a round nobody played rests before the next one starts, in ms. */
export const DEMO_REST = 5_000;

/** A bathtub that bumped into the floes: where and when, for its drift back out to sea. */
export interface Bump {
  x: number;
  y: number;
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** The game's own clock, in ms: it stops while the frames do. */
  clock: number;
  /** The page's `time` at the last frame. */
  last: number;
  /** When this round started, on the clock. */
  start: number;
  aim: number;
  boats: Boat[];
  nextSeed: number;
  home: number;
  lost: number;
  best: number;
  flare: Flare | null;
  bumps: Bump[];
  /** When the last penguin tied up, for the keeper's thumbs-up. */
  lastHome: number;
  /** Whether a person is guiding this round, so it counts towards the best. */
  played: boolean;
  /** When the round ended, on the clock, or null while it goes on. */
  endedAt: number | null;
}

/** A fresh round at `time` on the page and `clock` on the game's own, keeping the best. */
export function newRound(time: number, clock: number, best: number, played: boolean): Game {
  const boats = Array.from({ length: FLEET }, (_, n) => newBoat(n + 1, clock - n * 2_400));
  return {
    clock,
    last: time,
    start: clock,
    aim: idleAim(time),
    boats,
    nextSeed: FLEET + 1,
    home: 0,
    lost: 0,
    best,
    flare: null,
    bumps: [],
    lastHome: -Infinity,
    played,
    endedAt: null,
  };
}

/** The game at the start of a visit: a round on its own, for the map. */
export const newGame = (time: number): Game => newRound(time, 0, 0, false);

/** The harbour `ms` on, at `clock`: each bathtub lit or not, turned, tied up or lost, and the round's end. */
function stepHarbour(game: Game, ms: number, clock: number): Game {
  let { home, lost, nextSeed, lastHome, bumps } = game;
  const boats = game.boats.map((boat) => {
    if (arrived(boat, clock)) {
      home += 1;
      lastHome = clock;
      return newBoat(nextSeed++, clock);
    }
    if (strayed(boat, clock)) {
      lost += 1;
      bumps = [...bumps.slice(-2), { ...onScreen(boat, clock), at: clock }];
      return newBoat(nextSeed++, clock);
    }
    const spot = onScreen(boat, clock);
    const lit = inBeam(game.aim, spot) || inFlare(game.flare, spot, clock);
    return lightUp(boat, lit, ms, clock);
  });
  const over = lost >= LANTERNS || clock - game.start >= ROUND;
  const endedAt = over ? clock : null;
  const best = over && game.played ? Math.max(game.best, home) : game.best;
  return { ...game, clock, boats, home, lost, nextSeed, lastHome, bumps, endedAt, best };
}

/** The pointer's place in the square's 0 to 100 units. */
const unitsOf = (pointer: SquarePointer, size: number) => ({
  x: (pointer.x / size) * 100,
  y: (pointer.y / size) * 100,
});

/** The game after this frame's taps: a new round, a flare, or nothing yet. */
function tapped(game: Game, time: number, pointer: SquarePointer, size: number): Game {
  const { clock, endedAt } = game;
  if (endedAt !== null && game.played && clock - endedAt < AGAIN) return game;
  const flare = { ...unitsOf(pointer, size), at: clock };
  if (endedAt !== null) return { ...newRound(time, clock, game.best, true), aim: game.aim };
  // The first tap on a round nobody was playing takes it over, with a flare where it landed.
  if (!game.played) return { ...newRound(time, clock, game.best, true), aim: game.aim, flare };
  if (!flareReady(game.flare, clock)) return game;
  return { ...game, flare };
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The beam
 * turns towards the pointer; without one it sweeps on its own, or holds still
 * in a round someone is playing. The first tap
 * starts a round of your own and fires a flare where it lands; a tap in it
 * fires another once it is ready, and a tap at dawn sails again. A round nobody plays starts over by itself after its dawn.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newRound(time, game.clock, game.best, false);
  const gap = Math.min(MAX_GAP, time - game.last);
  const steps = Math.ceil(gap / STEP);
  // In a round of your own the keeper holds the beam where you left it.
  const holding = game.played && game.endedAt === null;
  const target = pointer ? aimAt(unitsOf(pointer, size)) : holding ? game.aim : idleAim(time);
  let next: Game = { ...game, last: time };
  for (let n = 1; n <= steps; n++) {
    const ms = gap / steps;
    const clock = game.clock + ms * n;
    next = { ...next, aim: turnToward(next.aim, target, ms / 1_000) };
    next = next.endedAt === null ? stepHarbour(next, ms, clock) : { ...next, clock };
  }
  if (pointer && pointer.presses > 0) return tapped(next, time, pointer, size);
  if (!next.played && next.endedAt !== null && next.clock - next.endedAt >= DEMO_REST) {
    return { ...newRound(time, next.clock, next.best, false), aim: next.aim };
  }
  return next;
}
