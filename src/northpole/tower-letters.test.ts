import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import type { Face } from './faces';
import { theme } from './theme';
import { chaseOf, letterLit, NEON, neonLetters } from './tower-letters';

const { colors } = theme;
const face: Face = { a: { x: 0, y: 0 }, b: { x: 40, y: 20 }, out: { x: 1, y: 1 } };

/** A time when the fourth letter buzzes: near the top of its slow beat, and on its quick one. */
const buzzing = 3_762;

describe("the tower's neon letters", () => {
  it('runs a bright chase down the sign as the globe bursts, letter by letter', () => {
    expect(chaseOf(0, undefined)).toBe(0);
    expect(chaseOf(0, NEON.chase)).toBe(1);
    expect(chaseOf(1, NEON.chase)).toBe(0);
    expect(chaseOf(1, NEON.chase * 1.5)).toBeCloseTo(0.5);
    expect(chaseOf(4, NEON.chase * 5)).toBe(1);
    expect(chaseOf(0, 0)).toBe(0);
  });

  it('flickers softly, buzzes now and then on the fourth letter, and the chase lights it fully', () => {
    expect(letterLit(0, 0, 0)).toBeCloseTo(0.85);
    expect(letterLit(1, 0, 0)).toBeCloseTo(0.85 + 0.15 * Math.sin(1.7));
    expect(letterLit(0, 90 * (Math.PI / 2), 0)).toBeCloseTo(1);
    expect(letterLit(3, buzzing, 0)).toBeCloseTo(
      0.35 * (0.85 + 0.15 * Math.sin(buzzing / 90 + 3 * 1.7)),
    );
    expect(letterLit(2, buzzing, 0)).toBeCloseTo(0.85 + 0.15 * Math.sin(buzzing / 90 + 2 * 1.7));
    // Off the quick beat, or the slow one, it doesn't buzz.
    expect(letterLit(3, buzzing + 37 * Math.PI, 0)).toBeGreaterThan(0.6);
    expect(letterLit(3, 37 * 0.5, 0)).toBeGreaterThan(0.6);
    expect(letterLit(3, 2300 * Math.asin(0.97) - 37 * 4, 0)).toBeGreaterThan(0.6);
    expect(letterLit(0, 0, 0.5)).toBe(1);
  });

  it('draws each letter as a tube: a dark backing, a wide glow and a tight one, and a pale core', () => {
    const calls = drawingOf((ctx) => {
      neonLetters(ctx, 'TE', face, 0, 40, 0, undefined);
    });
    const one = calls.slice(3, 3 + calls.slice(3).findIndex(([name]) => name === 'restore') + 1);
    expect(
      one.map(([name, value]) => (name.startsWith('=') ? `${name} ${String(value)}` : name)),
    ).toEqual([
      'save',
      '=globalAlpha 0.5',
      `=fillStyle ${colors.night}`,
      'fillText',
      '=globalAlpha 0.85',
      `=shadowColor ${colors.tessl}`,
      `=fillStyle ${colors.tessl}`,
      '=shadowBlur 18',
      'fillText',
      '=shadowBlur 8',
      'fillText',
      '=shadowBlur 0',
      '=lineWidth 1.2',
      `=strokeStyle ${colors.snowLit}`,
      '=globalAlpha 0.68',
      'strokeText',
      'restore',
    ]);
    expect(calls.filter(([name]) => name === 'strokeText').map(([, letter]) => letter)).toEqual([
      'T',
      'E',
    ]);
    // The first letter stands at the top, each a step below the one before.
    const texts = calls.filter(([name]) => name === 'fillText');
    expect(texts[0]?.[2]).toBe((texts[1]?.[2] as number) + 1.5);
  });

  it('widens the glow of a letter the chase is passing', () => {
    const calls = drawingOf((ctx) => {
      neonLetters(ctx, 'T', face, 0, 40, 0, NEON.chase);
    });
    expect(calls).toContainEqual(['=shadowBlur', 32]);
  });
});
