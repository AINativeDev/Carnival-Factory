/**
 * Guide the penguins home: the round, the beam's aim, the flare, the lanterns
 * and the best of this visit. The booth keeps one `Game` between frames, its
 * only state, and `advance` moves it on. A late frame first plays the time it
 * missed in small steps, so each bathtub is judged where it was then, with the
 * beam steered as it was then, and only then lets the frame's taps act (the
 * snowball toss's `land` is the pattern).
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { type Boat, fateAt, lightUp, newBoat, onScreen } from './boats';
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
  /** Where the pointer had the beam turning at the last frame, or null when it was away. */
  steer: number | null;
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
    steer: null,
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

/** The round after bathtub `n`, `boat`, met its fate at `at`: tied up or lost, and a new one sent out. */
function settle(game: Game, n: number, boat: Boat, at: number): Game {
  const fresh = newBoat(game.nextSeed, at);
  const boats = game.boats.map((old, m) => (m === n ? fresh : old));
  const next = { ...game, boats, nextSeed: game.nextSeed + 1 };
  if (boat.turned) return { ...next, home: game.home + 1, lastHome: at };
  const bumps = [...game.bumps.slice(-2), { ...onScreen(boat, at), at }];
  return { ...next, lost: game.lost + 1, bumps, endedAt: game.lost + 1 >= LANTERNS ? at : null };
}

/**
 * The harbour `ms` on, at `clock`: each bathtub lit or not, then the ones whose
 * course ended in the step tied up or lost in the order they happened, and the
 * round's end. Nothing after the dawn or the last lantern counts.
 */
function stepHarbour(game: Game, ms: number, clock: number): Game {
  const dawn = game.start + ROUND;
  if (clock > dawn) return { ...stepHarbour(game, ms - (clock - dawn), dawn), clock };
  const lit = (boat: Boat) => {
    const spot = onScreen(boat, clock);
    return inBeam(game.aim, spot) || inFlare(game.flare, spot, clock);
  };
  const boats = game.boats.map((boat) => lightUp(boat, lit(boat), ms, clock));
  const due = boats
    .map((boat, n) => ({ boat, n, at: fateAt(boat) }))
    .filter(({ at }) => at <= clock)
    .sort((a, b) => a.at - b.at);
  let next: Game = { ...game, clock, boats };
  for (const { boat, n, at } of due) if (next.endedAt === null) next = settle(next, n, boat, at);
  const endedAt = next.endedAt ?? (clock >= dawn ? clock : null);
  const best = endedAt !== null && game.played ? Math.max(game.best, next.home) : game.best;
  return { ...next, endedAt, best };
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
  const sample = pointer ? aimAt(unitsOf(pointer, size)) : null;
  let next: Game = { ...game, last: time };
  for (let n = 1; n <= steps; n++) {
    const ms = gap / steps;
    const clock = game.clock + ms * n;
    // Only the step that ends now turns by the pointer as it is now: the time
    // missed before it keeps the steering it had, so a late sample never
    // changes what already happened.
    const steer = n === steps ? sample : game.steer;
    // In a round of your own the keeper holds the beam where you left it.
    const holding = next.played && next.endedAt === null;
    const target = steer ?? (holding ? next.aim : idleAim(time - gap + ms * n));
    next = { ...next, aim: turnToward(next.aim, target, ms / 1_000) };
    next = next.endedAt === null ? stepHarbour(next, ms, clock) : { ...next, clock };
  }
  return { ...afterSteps(next, time, pointer, size), steer: sample };
}

/** The game once the missed time has played: this frame's taps, or a demo round starting over. */
function afterSteps(next: Game, time: number, pointer: SquarePointer | undefined, size: number) {
  if (pointer && pointer.presses > 0) return tapped(next, time, pointer, size);
  if (!next.played && next.endedAt !== null && next.clock - next.endedAt >= DEMO_REST) {
    return { ...newRound(time, next.clock, next.best, false), aim: next.aim };
  }
  return next;
}
