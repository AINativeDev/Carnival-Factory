import { describe, expect, it } from 'vitest';
import { HERO_GUARD, HERO_UPPERCUT, INKS, spriteSize, WRESTLER } from './sprites';

describe('the sprites', () => {
  it('paint every pixel in a colour of the theme', () => {
    for (const rows of [HERO_GUARD, HERO_UPPERCUT, WRESTLER])
      for (const row of rows)
        for (const letter of row.replaceAll('.', '')) expect(INKS.has(letter)).toBe(true);
  });

  it('measure their widest row and their height', () => {
    expect(spriteSize(WRESTLER)).toEqual({ w: 14, h: 17 });
    expect(spriteSize([])).toEqual({ w: 0, h: 0 });
  });
});
