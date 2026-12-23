import { describe, expect, it } from 'vitest';
import { leanToward } from './keeper';
import { GALLERY } from './lighthouse';

describe('the keeper', () => {
  it('stands straight with nobody there, and leans over towards the pointer', () => {
    expect(leanToward(undefined)).toBe(0);
    expect(leanToward(GALLERY.x)).toBe(0);
    expect(leanToward(GALLERY.x + 30)).toBeGreaterThan(0);
    expect(leanToward(GALLERY.x - 10)).toBeLessThan(0);
    expect(leanToward(200)).toBe(0.35);
    expect(leanToward(-200)).toBe(-0.25);
  });
});
