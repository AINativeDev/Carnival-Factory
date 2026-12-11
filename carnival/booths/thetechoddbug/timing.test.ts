/**
 * The game's timing: a late frame plays the time it missed as it was, and a
 * step judges each bathtub, the dawn and the last lantern in the order they
 * happened.
 */
import { describe, expect, it } from 'vitest';
import {
  type Boat,
  newBoat,
  onScreen,
  SAIL_IN,
  setOut,
  SPOT_TIME,
  tripHome,
  WANDER,
} from './boats';
import { advance, type Game, LANTERNS, newRound, ROUND } from './game';
import { aimAt, LAMP, turnToward } from './harbour';

const SIZE = 400;

/** The pointer resting at `x`, `y` in units. */
const at = (x: number, y: number) => ({
  x: (x / 100) * SIZE,
  y: (y / 100) * SIZE,
  down: false,
  presses: 0,
});

describe('a late frame', () => {
  it('plays the time it missed with the steering it had, and turns by the new pointer from the next frame', () => {
    const g: Game = { ...newRound(0, 0, 0, true), aim: 0.5, steer: 0.5, boats: [] };
    const late = advance(g, 1_000, at(99, LAMP.y), SIZE);
    const target = aimAt({ x: 99, y: LAMP.y });
    expect(late.aim).toBe(0.5);
    expect(late.steer).toBe(target);
    const next = advance(late, 1_050, undefined, SIZE);
    expect(next.aim).toBeCloseTo(turnToward(0.5, target, 0.05));
    expect(next.steer).toBeNull();
  });

  it('still rescues a bathtub the beam was on, though the pointer moved away before the frame', () => {
    const boat = { ...newBoat(2, -SAIL_IN), light: SPOT_TIME - 300 };
    const aim = aimAt(onScreen(boat, 0));
    const g: Game = { ...newRound(0, 0, 0, true), aim, steer: aim, boats: [boat] };
    const late = advance(g, 1_000, at(99, LAMP.y), SIZE);
    expect(late.boats[0]?.turned?.at).toBe(300);
  });

  it('never lets the newest pointer undo a rescue inside the frame that brought it', () => {
    // The beam lights the bathtub from near its edge, and the new pointer turns it away.
    const boat = { ...newBoat(2, -SAIL_IN), light: SPOT_TIME - 20 };
    const aim = aimAt(onScreen(boat, 0)) - 0.1;
    const g: Game = { ...newRound(0, 0, 0, true), aim, steer: aim, boats: [boat] };
    const frame = advance(g, 50, at(99, LAMP.y), SIZE);
    expect(frame.boats[0]?.turned?.at).toBe(20);
  });
});

/** A bathtub that turned for home at its setting-out place and ties up at `due`. */
function dueHome(due: number): Boat {
  const spot = setOut(2);
  return { ...newBoat(2, 0), turned: { ...spot, at: due - tripHome(spot) } };
}

describe('a step', () => {
  it('scores nothing that ties up after the dawn, though the step runs past it', () => {
    const g: Game = { ...newRound(0, 59_990, 0, true), start: 0, boats: [dueHome(60_010)] };
    const ended = advance(g, 50, undefined, SIZE);
    expect(ended.endedAt).toBe(ROUND);
    expect(ended.clock).toBe(60_040);
    expect(ended.home).toBe(0);
    const inTime = advance({ ...g, boats: [dueHome(59_995)] }, 50, undefined, SIZE);
    expect(inTime.home).toBe(1);
    expect(inTime.lastHome).toBe(59_995);
    expect(inTime.best).toBe(1);
  });

  it('judges each bathtub in turn, and nothing after the last lantern goes out', () => {
    const lostAt = 20_000;
    const strays = newBoat(9, lostAt - WANDER);
    const g: Game = {
      ...newRound(0, lostAt - 30, 0, true),
      lost: LANTERNS - 1,
      boats: [dueHome(lostAt + 10), strays],
    };
    const ended = advance(g, 50, at(99, LAMP.y), SIZE);
    expect(ended.endedAt).toBe(lostAt);
    expect(ended.home).toBe(0);
    expect(ended.lost).toBe(LANTERNS);
    const first = advance(
      { ...g, boats: [dueHome(lostAt - 10), strays] },
      50,
      at(99, LAMP.y),
      SIZE,
    );
    expect(first.home).toBe(1);
    expect(first.boats.map((b) => b.born)).toEqual([lostAt - 10, lostAt]);
  });
});
