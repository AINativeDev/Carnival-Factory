import { describe, expect, it } from 'vitest';
import { keeps } from './canvas-settings';

describe('keeps', () => {
  it('keeps an alpha from 0 to 1, and ignores one outside it or not a number', () => {
    expect([0, 0.5, 1].map((alpha) => keeps('globalAlpha', alpha))).toEqual([true, true, true]);
    expect([-0.1, 1.1, NaN, '0.5'].map((alpha) => keeps('globalAlpha', alpha))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it('keeps a line width or mitre limit above 0, and ignores 0, less or not finite', () => {
    for (const setting of ['lineWidth', 'miterLimit']) {
      expect([0.5, 3].map((value) => keeps(setting, value))).toEqual([true, true]);
      expect([0, -1, Infinity, NaN, '2'].map((value) => keeps(setting, value))).toEqual([
        false,
        false,
        false,
        false,
        false,
      ]);
    }
  });

  it('keeps only the words a canvas knows for caps, corners and text', () => {
    expect(keeps('lineCap', 'round')).toBe(true);
    expect(keeps('lineCap', 'bevel')).toBe(false);
    expect(keeps('lineJoin', 'bevel')).toBe(true);
    expect(keeps('lineJoin', 'square')).toBe(false);
    expect(keeps('textAlign', 'center')).toBe(true);
    expect(keeps('textAlign', 'middle')).toBe(false);
    expect(keeps('textBaseline', 'middle')).toBe(true);
    expect(keeps('textBaseline', 'center')).toBe(false);
  });

  it('keeps a colour it can read or a gradient, and ignores anything else', () => {
    for (const setting of ['fillStyle', 'strokeStyle']) {
      expect(keeps(setting, '#ff0000')).toBe(true);
      expect(keeps(setting, {})).toBe(true);
      expect([' nonsense', 3, null].map((value) => keeps(setting, value))).toEqual([
        false,
        false,
        false,
      ]);
    }
  });

  it('keeps any other setting as given', () => {
    expect(keeps('font', 'bold 12px serif')).toBe(true);
    expect(keeps('shadowBlur', 'anything')).toBe(true);
  });
});
