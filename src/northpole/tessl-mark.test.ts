import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import { drawTesslMark, MARK_FACES, MARK_MIDDLE, traceMark } from './tessl-mark';
import { MARK_PATH, MARK_SIZE } from './tessl-mark-path';
import { theme } from './theme';

const { colors } = theme;

describe('the Tessl mark', () => {
  it("is tessl.io's own path: seven pieces, 25 by 28, every point inside it", () => {
    expect(MARK_PATH.filter(([step]) => step === 'moveTo')).toHaveLength(7);
    expect(MARK_PATH.filter(([step]) => step === 'closePath')).toHaveLength(7);
    expect(MARK_PATH[0]).toEqual(['moveTo', 6.87137, 12.2181]);
    expect(MARK_PATH.at(-1)).toEqual(['closePath']);
    const numbers = MARK_PATH.flatMap(([, ...args]) => args);
    const xs = numbers.filter((_, n) => n % 2 === 0);
    const ys = numbers.filter((_, n) => n % 2 === 1);
    expect(Math.max(...xs)).toBeCloseTo(MARK_SIZE.w, 3);
    expect(Math.max(...ys)).toBeCloseTo(28.1161, 3);
    expect(Math.min(...xs)).toBe(0);
    expect(Math.min(...ys)).toBeCloseTo(-0.116155, 5);
  });

  it('traces the path as canvas calls, one for each step', () => {
    const calls = drawingOf(traceMark);
    expect(calls[0]).toEqual(['beginPath']);
    // The recording canvas keeps six decimals.
    const plain = (value: string | number) =>
      typeof value === 'number' ? Math.round(value * 1e6) / 1e6 : value;
    expect(calls.slice(1)).toEqual(MARK_PATH.map((step) => step.map(plain)));
  });

  it('meets its three faces at the middle, each a quarter of the hexagon round it', () => {
    for (const face of MARK_FACES) expect(face.corners).toContain(MARK_MIDDLE);
    expect(MARK_FACES.map((face) => face.color)).toEqual([
      colors.tessl,
      colors.tesslSide,
      colors.tesslShade,
    ]);
    const [top, left, right] = MARK_FACES.map((face) => face.corners);
    expect(top).toEqual([
      { x: MARK_SIZE.w / 2, y: 0 },
      { x: MARK_SIZE.w, y: 7 },
      MARK_MIDDLE,
      { x: 0, y: 7 },
    ]);
    expect(left).toEqual([
      { x: 0, y: 7 },
      MARK_MIDDLE,
      { x: MARK_SIZE.w / 2, y: 28 },
      { x: 0, y: 21 },
    ]);
    expect(right).toEqual([
      { x: MARK_SIZE.w, y: 7 },
      { x: MARK_SIZE.w, y: 21 },
      { x: MARK_SIZE.w / 2, y: 28 },
      MARK_MIDDLE,
    ]);
  });

  it('fills the grooves deep green, then the mark three times, each clipped to its face', () => {
    const calls = drawingOf((ctx) => {
      drawTesslMark(ctx, 100, 50, 48);
    });
    const scale = 48 / MARK_SIZE.w;
    expect(calls.slice(0, 5)).toEqual([
      ['save'],
      ['translate', 100, 50],
      ['scale', Math.round(scale * 1e6) / 1e6, Math.round(scale * 1e6) / 1e6],
      ['translate', -MARK_MIDDLE.x, -MARK_MIDDLE.y],
      ['=fillStyle', colors.tesslDeep],
    ]);
    // The grooves' hexagon sits a little inside the mark's corners.
    const hexagon = calls.slice(6, 12);
    expect(hexagon[0]?.[0]).toBe('moveTo');
    expect(hexagon[0]?.[1]).toBeCloseTo(12.4513, 3);
    expect(hexagon[0]?.[2]).toBeCloseTo(0.5752, 3);
    expect(hexagon[3]?.[2]).toBeCloseTo(27.4552, 3);
    const fills = calls.filter(([name]) => name === '=fillStyle').map(([, color]) => color);
    expect(fills).toEqual([colors.tesslDeep, colors.tessl, colors.tesslSide, colors.tesslShade]);
    expect(calls.filter(([name]) => name === 'clip')).toHaveLength(3);
    expect(calls.filter(([name]) => name === 'bezierCurveTo')).toHaveLength(
      3 * MARK_PATH.filter(([step]) => step === 'bezierCurveTo').length,
    );
    // Each face's clip is its own corners, traced from the first.
    const clipped = calls.findIndex(([name]) => name === 'clip');
    expect(calls.slice(clipped - 6, clipped)).toEqual([
      ['beginPath'],
      ['moveTo', 12.45125, 0],
      ['lineTo', MARK_SIZE.w, 7],
      ['lineTo', MARK_MIDDLE.x, MARK_MIDDLE.y],
      ['lineTo', 0, 7],
      ['closePath'],
    ]);
    expect(calls.at(-1)).toEqual(['restore']);
    expect(calls.filter(([name]) => name === 'save')).toHaveLength(4);
    expect(calls.filter(([name]) => name === 'restore')).toHaveLength(4);
  });
});
