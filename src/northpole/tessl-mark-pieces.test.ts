import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import { drawTesslMark } from './tessl-mark';
import { BURST_FROM, MARK_PIECES, pieceShift } from './tessl-mark-pieces';
import { MARK_PATH } from './tessl-mark-path';
import { theme } from './theme';

const { colors } = theme;

/** The mark's piece `n`, which it always has. */
function pieceAt(n: number) {
  const piece = MARK_PIECES.at(n);
  if (!piece) throw new Error(`the mark has a piece ${String(n)}`);
  return piece;
}

describe("the Tessl mark's pieces", () => {
  it('are its six pieces, each a run of its path, leaving out the notch in the L', () => {
    expect(MARK_PIECES).toHaveLength(6);
    for (const { steps } of MARK_PIECES) {
      expect(steps[0]?.[0]).toBe('moveTo');
      expect(steps.at(-1)).toEqual(['closePath']);
      expect(steps.filter(([name]) => name === 'moveTo')).toHaveLength(1);
    }
    const kept = MARK_PIECES.flatMap(({ steps }) => steps);
    const notch = MARK_PATH.filter((step) => !kept.includes(step));
    expect(notch).toEqual([
      ['moveTo', 13.6846, 6.83697],
      ['lineTo', 13.6823, 6.83925],
      ['lineTo', 13.6823, 6.83583],
      ['lineTo', 13.6846, 6.83697],
      ['closePath'],
    ]);
  });

  it('each have their middle at the mean of the points their steps end at', () => {
    const first = pieceAt(0);
    const ends = [
      [6.87137, 12.2181],
      [7.35901, 11.9355],
      [11.7957, 14.5036],
      [11.7957, 20.2812],
      [13.7598, 21.4012],
      [18.0221, 18.8605],
      [18.0221, 25.1769],
      [13.7473, 27.6516],
      [11.1507, 27.6516],
      [6.87137, 25.1769],
      [6.87137, 12.2181],
    ];
    const mean = (k: number) => ends.reduce((sum, end) => sum + (end[k] ?? 0), 0) / ends.length;
    expect(first.mid.x).toBeCloseTo(mean(0), 5);
    expect(first.mid.y).toBeCloseTo(mean(1), 5);
  });

  it('sit still in the logo until the globe is played with', () => {
    for (const [n, piece] of MARK_PIECES.entries())
      expect(Object.values(pieceShift(piece, n, 0, 0, 1_234)).every((value) => value === 0)).toBe(
        true,
      );
  });

  it('fly out from the middle as the burst throws them apart, turning each way in turn', () => {
    const first = pieceAt(0);
    const second = pieceAt(1);
    const out = pieceShift(first, 0, 1, 0, 0);
    expect(out.x).toBeCloseTo((first.mid.x - BURST_FROM.x) * 1.5);
    expect(out.y).toBeCloseTo((first.mid.y - BURST_FROM.y) * 1.5);
    expect(out.turn).toBeCloseTo(-1.3);
    expect(pieceShift(second, 1, 0.5, 0, 0).turn).toBeCloseTo(0.65);
  });

  it('loosen a little and rattle as the globe winds up', () => {
    const first = pieceAt(0);
    const time = 30 * (Math.PI / 2);
    const shift = pieceShift(first, 0, 0, 2, time);
    const rattle = 2 * 0.22;
    expect(shift.x).toBeCloseTo((first.mid.x - BURST_FROM.x) * 0.1 + rattle);
    expect(shift.y).toBeCloseTo((first.mid.y - BURST_FROM.y) * 0.1 - rattle);
    expect(shift.turn).toBeCloseTo(rattle * 0.08);
    expect(pieceShift(first, 1, 0, 2, 0).x).toBeCloseTo(
      (first.mid.x - BURST_FROM.x) * 0.1 + rattle * Math.sin(2.1),
    );
  });
});

describe('the Tessl mark, loose', () => {
  const still = drawingOf((ctx) => {
    drawTesslMark(ctx, 0, 0, 48);
  });

  it('is exactly the logo at rest', () => {
    const rest = drawingOf((ctx) => {
      drawTesslMark(ctx, 0, 0, 48, { apart: 0, wound: 0, time: 900 });
    });
    expect(rest).toEqual(still);
    expect(still.filter(([name]) => name === '=globalAlpha')).toEqual([]);
  });

  it('draws each piece on its own, moved and turned, lit in all three faces', () => {
    const loose = drawingOf((ctx) => {
      drawTesslMark(ctx, 0, 0, 48, { apart: 0, wound: 1, time: 0 });
    });
    expect(loose.filter(([name]) => name === 'rotate')).toHaveLength(6);
    expect(loose.filter(([name]) => name === 'fill')).toHaveLength(1 + 6 * 3);
    expect(
      loose.filter(([name, color]) => name === '=fillStyle' && color === colors.tessl),
    ).toHaveLength(6);
    // Wound up but not burst, the grooves stay solid.
    expect(loose.filter(([name]) => name === '=globalAlpha')).toEqual([]);
  });

  it('fades its grooves as the pieces fly apart', () => {
    const burst = drawingOf((ctx) => {
      drawTesslMark(ctx, 0, 0, 48, { apart: 0.25, wound: 0, time: 0 });
    });
    expect(burst.filter(([name]) => name === '=globalAlpha')).toEqual([
      ['=globalAlpha', 0.75],
      ['=globalAlpha', 1],
    ]);
    const grooves = burst.findIndex(
      ([name, color]) => name === '=fillStyle' && color === colors.tesslDeep,
    );
    expect(burst[grooves + 1]).toEqual(['=globalAlpha', 0.75]);
  });
});
