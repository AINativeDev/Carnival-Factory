import { describe, expect, it } from 'vitest';
import { applePoints } from './apples';
import { CAST_LIFE } from './game';
import { SPOTS } from './hops';
import { SHOW_OFF, showOff } from './show-off';

const points = applePoints({ spot: SPOTS[0] ?? { gx: 0, gy: 0 }, index: 0, hop: 0, scale: 1 }, 0);

describe('the cart showing off', () => {
  it('casts its first spell within the first second', () => {
    expect(showOff(100, points)).toBeUndefined();
    expect(showOff(900, points)).toMatchObject({ at: 600, spell: 'Everyone stop and party!' });
  });

  it('rests between spells, then casts from another apple', () => {
    expect(showOff(600 + CAST_LIFE + 10, points)).toBeUndefined();
    const next = showOff(600 + SHOW_OFF + 10, points);
    expect(next?.at).toBe(600 + SHOW_OFF);
    expect(next?.x).toBe(points.at(2)?.x);
  });

  it('casts nothing when there are no apples to cast from', () => {
    expect(showOff(900, [])).toBeUndefined();
  });
});
