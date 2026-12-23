import { describe, expect, it } from 'vitest';
import { feetOf, PLAYERS } from './ensemble';
import { poseOf } from './pose';
import { BEAT } from './tempo';

const singer = 0;
const violin = PLAYERS.findIndex((player) => player.role === 'violin');

/** The `n`th player, who must be in the ensemble. */
function playerAt(n: number) {
  const player = PLAYERS.at(n);
  if (!player) throw new Error(`no player ${String(n)}`);
  return player;
}

const first = playerAt(singer);

function pose(n: number, time = 0, swell = 0, near?: { x: number; y: number }) {
  return poseOf(playerAt(n), n, time, swell, near);
}

describe('a penguin at rest', () => {
  it('stands on its own feet at its own height', () => {
    expect(pose(singer)).toMatchObject({ ...feetOf(first), h: first.h });
  });

  it('sings loudest on the beat and softer between beats, if it is in the choir', () => {
    expect(pose(singer, 0).sing).toBeCloseTo(0.85);
    expect(pose(singer, BEAT / 2).sing).toBeCloseTo(0.6);
    expect(pose(violin, 0).sing).toBe(0);
  });

  it('sways in time, each penguin a little out of step with the next', () => {
    expect(pose(singer, BEAT / 2).sway).toBeCloseTo(0.06);
    expect(pose(singer, 0).sway).toBeCloseTo(0);
    expect(pose(1, 0).sway).toBeCloseTo(Math.sin(0.7) * 0.06);
  });

  it('watches the conductor, turning further the further away they stand', () => {
    // The conductor's place on screen, read off the penguin turned least towards them.
    const steady = [...PLAYERS.keys()].reduce((a, b) =>
      Math.abs(pose(b).look) < Math.abs(pose(a).look) ? b : a,
    );
    const conductorX = feetOf(playerAt(steady)).x + pose(steady).look * 20;
    PLAYERS.forEach((player, n) => {
      const look = pose(n).look;
      expect(look).toBeCloseTo(Math.max(-1, Math.min(1, (conductorX - feetOf(player).x) / 20)));
    });
  });

  it('grows, sways wider and sings out as the choir swells, never past full voice', () => {
    const swelled = pose(singer, BEAT / 2, 1);
    expect(swelled.h).toBeCloseTo(first.h * 1.04);
    expect(swelled.sway).toBeCloseTo(0.12);
    expect(swelled.sing).toBeCloseTo(0.9);
    expect(pose(singer, 0, 1).sing).toBe(1);
  });
});

describe('the penguin the pointer is over', () => {
  const feet = feetOf(playerAt(violin));

  it('stands taller, sways twice as wide and sings at full voice', () => {
    const heard = pose(violin, BEAT / 2, 0, feet);
    expect(heard.h).toBeCloseTo(playerAt(violin).h * 1.06);
    expect(heard.sway).toBeCloseTo(pose(violin, BEAT / 2).sway * 2);
    expect(heard.sing).toBe(1);
  });

  it('turns to the pointer, as far as it can and no further', () => {
    expect(pose(violin, 0, 0, feet).look).toBe(0);
    expect(pose(violin, 0, 0, { x: feet.x + 3, y: feet.y }).look).toBeCloseTo(0.5);
    expect(pose(violin, 0, 0, { x: feet.x - 3, y: feet.y }).look).toBeCloseTo(-0.5);
    expect(pose(violin, 0, 0, { x: feet.x + 60, y: feet.y }).look).toBe(1);
    expect(pose(violin, 0, 0, { x: feet.x - 60, y: feet.y }).look).toBe(-1);
  });
});
