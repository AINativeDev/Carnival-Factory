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

  it('keeps a colour it can read or a gradient the square made, and ignores anything else', () => {
    const made = {};
    const gradient = (value: unknown) => value === made;
    for (const setting of ['fillStyle', 'strokeStyle']) {
      expect(keeps(setting, '#ff0000', gradient)).toBe(true);
      expect(keeps(setting, made, gradient)).toBe(true);
      expect([' nonsense', 3, null, {}].map((value) => keeps(setting, value, gradient))).toEqual([
        false,
        false,
        false,
        false,
      ]);
      expect(keeps(setting, made)).toBe(false);
    }
  });

  it('keeps a font with a size and a family, after the words a font may start with', () => {
    const fonts = [
      'bold 12px serif',
      '20px serif',
      'italic small-caps 600 1.5em/2 Georgia, serif',
      'semi-condensed .5rem sans-serif',
      'oblique lighter 10PT "Fira Sans"',
      'x-large serif',
      'larger monospace',
      'medium serif',
      '50% serif',
      '20px/ 1.5 serif',
      '20px / normal serif',
      "16px 'Fira Sans'",
    ];
    expect(fonts.filter((font) => !keeps('font', font))).toEqual([]);
    const ignored = [
      'nonsense',
      '20px',
      'serif',
      'huge 20px serif',
      '20 px serif',
      'px serif',
      '40px ;',
      '20px/ serif',
      12,
    ];
    expect(ignored.filter((font) => keeps('font', font))).toEqual([]);
  });

  it('keeps any other setting as given', () => {
    expect(keeps('shadowBlur', 'anything')).toBe(true);
  });
});
