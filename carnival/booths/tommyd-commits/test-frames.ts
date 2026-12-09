/**
 * Plays the shooting gallery frame by frame for the booth's tests, as the map
 * would at 60 frames a second, so each test reads as what a visitor does.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { advance, type Game } from './game';

/** The size of square the tests play on, twice the drawing's 100 units. */
export const SIZE = 200;
/** One frame at 60 frames a second, in ms. */
export const FRAME = 1000 / 60;

/** Plays `ms` of frames from `game`, with the same pointer every frame. */
export function play(game: Game, ms: number, pointer?: SquarePointer): Game {
  let next = game;
  const end = next.last + ms;
  for (let t = next.last + FRAME; t <= end; t += FRAME) next = advance(next, t, pointer, SIZE);
  return next;
}

/** The pointer resting on the drawing's point (x, y), in its 0 to 100 units, without a press. */
export const hold = (x: number, y: number): SquarePointer => ({
  x: (x / 100) * SIZE,
  y: (y / 100) * SIZE,
  down: false,
  presses: 0,
});

/** One tap on the drawing's point (x, y), in its 0 to 100 units. */
export const tap = (x: number, y: number, presses = 1): SquarePointer => ({
  ...hold(x, y),
  down: true,
  presses,
});
