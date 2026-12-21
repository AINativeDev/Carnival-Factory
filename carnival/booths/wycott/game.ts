/**
 * The game's rules: a customer asks for a painted mug with a flavour, the
 * visitor taps that mug and then that flavour's jar, and three orders served
 * end the round. The fastest round of the visit is its best. The booth keeps
 * one `Game` between frames, its only memory, and `advance` moves it on.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import type { Point } from '../../../src/northpole/diorama';
import { CUSTOMER, JAR_SPOTS, type Target, targetAt } from './layout';

/** How many orders make a round. */
export const ORDERS = 3;
/** How long a burst of hearts, notes or spilt milk lasts, in ms. */
export const BURST_MS = 1_200;
/** After the last order, taps wait this long, in ms, before one starts a new round. */
export const REST_MS = 800;
/** A round nobody touches for this long, in ms, goes back to rest. */
export const IDLE_MS = 30_000;
/** The most bursts on screen at once. */
const MAX_BURSTS = 8;

/** One order: which of the four mugs, with which of the three flavours. */
export interface Order {
  mug: number;
  flavour: number;
}

/** A little burst where something happened: hearts for a served order, a splash for a spill, notes for a tap on nothing. */
export interface Burst {
  x: number;
  y: number;
  at: number;
  kind: 'yay' | 'oops' | 'notes';
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'idle' | 'playing' | 'done';
  /** How many orders have been handed out this visit: the current order is `orderFor(orders)`. */
  orders: number;
  served: number;
  /** The mug picked for the current order, before its flavour. */
  chosen: number | null;
  pouredAt: number;
  startedAt: number;
  finishedAt: number;
  servedAt: number;
  lastPress: number;
  /** The fastest round of the visit, in ms. */
  best: number | null;
  bursts: readonly Burst[];
  /** The `time` of the last frame. */
  last: number;
}

/** The `n`th order of the visit: the mug moves on every time, and the flavours take turns unevenly. */
export function orderFor(n: number): Order {
  return { mug: (n * 3 + 1) % 4, flavour: (n * 2 + Math.floor(n / 4)) % 3 };
}

/** The booth at the start of a visit: at rest, waiting for a tap. */
export function newGame(time: number, best: number | null = null): Game {
  return {
    phase: 'idle',
    orders: 0,
    served: 0,
    chosen: null,
    pouredAt: -Infinity,
    startedAt: time,
    finishedAt: -Infinity,
    servedAt: -Infinity,
    lastPress: time,
    best,
    bursts: [],
    last: time,
  };
}

function withBurst(game: Game, burst: Burst): Game {
  return { ...game, bursts: [...game.bursts, burst].slice(-MAX_BURSTS) };
}

function jarAt(index: number): Point {
  return JAR_SPOTS[index] ?? CUSTOMER;
}

/** Picks a flavour for the chosen mug: a match serves the order, anything else spills it. */
function pour(game: Game, flavour: number, time: number): Game {
  const order = orderFor(game.orders);
  const jar = jarAt(flavour);
  if (game.chosen !== order.mug || flavour !== order.flavour)
    return withBurst({ ...game, chosen: null }, { ...jar, at: time, kind: 'oops' });
  const served = game.served + 1;
  const next = withBurst(
    { ...game, served, orders: game.orders + 1, chosen: null, servedAt: time },
    { x: CUSTOMER.x, y: CUSTOMER.y - 16, at: time, kind: 'yay' },
  );
  if (served < ORDERS) return next;
  const round = time - game.startedAt;
  const best = game.best === null ? round : Math.min(game.best, round);
  return { ...next, phase: 'done', finishedAt: time, best };
}

/** What one tap does: on a mug, on a jar or on nothing at `point`, at `time`. */
export function tap(game: Game, target: Target | undefined, point: Point, time: number): Game {
  if (game.phase === 'done') {
    if (time - game.finishedAt < REST_MS) return game;
    return {
      ...game,
      phase: 'playing',
      served: 0,
      chosen: null,
      bursts: [],
      startedAt: time,
      lastPress: time,
    };
  }
  const playing: Game =
    game.phase === 'idle'
      ? { ...game, phase: 'playing', served: 0, startedAt: time, lastPress: time }
      : { ...game, lastPress: time };
  if (!target) return withBurst(playing, { x: point.x, y: point.y, at: time, kind: 'notes' });
  if (target.kind === 'mug') return { ...playing, chosen: target.index, pouredAt: time };
  if (playing.chosen === null)
    return withBurst(playing, { ...jarAt(target.index), at: time, kind: 'oops' });
  return pour(playing, target.index, time);
}

/**
 * The booth one frame on, at `time`, with the pointer as it is now: old bursts
 * fade, a round left alone goes back to rest, and then every press this frame
 * carries lands where the pointer is.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time, game.best);
  let next: Game = {
    ...game,
    last: time,
    bursts: game.bursts.filter((b) => time - b.at <= BURST_MS),
  };
  if (next.phase === 'playing' && time - next.lastPress > IDLE_MS)
    next = { ...next, phase: 'idle', served: 0, chosen: null };
  if (!pointer) return next;
  const point = { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  const target = targetAt(point.x, point.y);
  for (let n = 0; n < pointer.presses; n++) next = tap(next, target, point, time);
  return next;
}
