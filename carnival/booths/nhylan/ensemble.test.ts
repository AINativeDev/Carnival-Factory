import { describe, expect, it } from 'vitest';
import { feetOf, listener, PLAYERS } from './ensemble';

describe('the ensemble', () => {
  it('is a choir of four and an orchestra of five', () => {
    expect(PLAYERS.filter((player) => player.role === 'singer')).toHaveLength(4);
    expect(PLAYERS).toHaveLength(9);
  });

  it('notices the pointer over a penguin, and nobody when it is far from them all', () => {
    PLAYERS.forEach((player, n) => {
      const feet = feetOf(player);
      expect(listener({ x: feet.x, y: feet.y - player.h / 2 })).toBe(n);
    });
    expect(listener({ x: 95, y: 5 })).toBe(-1);
    expect(listener(undefined)).toBe(-1);
  });
});
