import { describe, expect, it } from 'vitest';
import { flavourOf, FLAVOURS } from './menu';
import { CAULDRONS, cauldronUnder } from './stand';

describe('the cauldrons', () => {
  it('finds the cauldron under a point, cat and fire included', () => {
    CAULDRONS.forEach((c, n) => {
      expect(cauldronUnder(c)).toBe(n);
      expect(cauldronUnder({ x: c.x, y: c.y - 30 })).toBe(n);
      expect(cauldronUnder({ x: c.x + 9, y: c.y + 12 })).toBe(n);
    });
  });

  it('finds none in the sky, the snow between them or off to the side', () => {
    expect(cauldronUnder({ x: 30, y: 5 })).toBeUndefined();
    expect(cauldronUnder({ x: 30, y: 90 })).toBeUndefined();
    expect(cauldronUnder({ x: 5, y: 72 })).toBeUndefined();
    expect(cauldronUnder({ x: 95, y: 72 })).toBeUndefined();
  });
});

describe('the menu', () => {
  it('has three flavours, one of them alcohol-free, one for each cauldron', () => {
    expect(FLAVOURS).toHaveLength(CAULDRONS.length);
    expect(FLAVOURS.filter((f) => f.alcoholFree)).toHaveLength(1);
    expect(flavourOf(2).name).toBe('Apple Cider');
    expect(flavourOf(7)).toBe(FLAVOURS[0]);
  });
});
