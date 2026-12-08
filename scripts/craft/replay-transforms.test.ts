import { describe, expect, it } from 'vitest';
import { drawingOf } from '../../src/test-support/recording-canvas';
import { bytesOf, Frame } from './frame';
import { matrixOf, replay } from './replay';

/** Plays a drawing onto a frame and gives its pixels as text: # opaque, + partly covered, . empty. */
function framed(size: number, draw: (ctx: CanvasRenderingContext2D) => void): string[] {
  const frame = new Frame(size, size);
  replay(drawingOf(draw), frame);
  const bytes = bytesOf(frame);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const alpha = bytes[(y * size + x) * 4 + 3] ?? 0;
      return alpha === 255 ? '#' : alpha === 0 ? '.' : '+';
    }).join(''),
  );
}

/** Each pixel's red along the frame's top row. */
function redsAlong(size: number, draw: (ctx: CanvasRenderingContext2D) => void): number[] {
  const frame = new Frame(size, 1);
  replay(drawingOf(draw), frame);
  const bytes = bytesOf(frame);
  return Array.from({ length: size }, (_, x) => bytes[x * 4] ?? 0);
}

describe('matrixOf', () => {
  it('reads six numbers, an object of them or nothing, as setTransform does', () => {
    expect(matrixOf([2, 0, 0, 2, 1, 1])).toEqual([2, 0, 0, 2, 1, 1]);
    expect(matrixOf([])).toEqual([1, 0, 0, 1, 0, 0]);
    expect(matrixOf([{ a: 2, d: 3 }])).toEqual([2, 0, 0, 3, 0, 0]);
    expect(matrixOf([{ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 }])).toEqual([1, 2, 3, 4, 5, 6]);
    expect(matrixOf([{ a: 'two' }])).toEqual([1, 0, 0, 1, 0, 0]);
    expect(matrixOf(['two'])).toEqual([1, 0, 0, 1, 0, 0]);
  });

  it('sets the transform from each of them when played', () => {
    expect(
      framed(4, (ctx) => {
        ctx.translate(1, 1);
        ctx.setTransform({ a: 2, d: 2 });
        ctx.fillRect(0, 0, 1, 1);
        ctx.translate(1, 1);
        ctx.setTransform();
        ctx.fillRect(3, 3, 1, 1);
      }),
    ).toEqual(['##..', '##..', '....', '...#']);
  });
});

describe('replay of a gradient', () => {
  it('keeps a gradient where it was made, however the shapes it fills move after', () => {
    const stops = (gradient: CanvasGradient) => {
      gradient.addColorStop(0, '#000000');
      gradient.addColorStop(1, '#c80000');
    };
    const reds = redsAlong(8, (ctx) => {
      const line = ctx.createLinearGradient(0, 0, 8, 0);
      stops(line);
      ctx.fillStyle = line;
      ctx.translate(4, 0);
      ctx.fillRect(0, 0, 4, 1);
    });
    expect(reds).toEqual([0, 0, 0, 0, 113, 137, 162, 187]);
    const scaled = redsAlong(8, (ctx) => {
      ctx.scale(2, 1);
      const line = ctx.createLinearGradient(0, 0, 4, 0);
      stops(line);
      ctx.fillStyle = line;
      ctx.resetTransform();
      ctx.fillRect(0, 0, 8, 1);
    });
    expect(scaled).toEqual([13, 38, 63, 88, 113, 137, 162, 187]);
  });
});

describe('replay of line joins', () => {
  /** The top row of a bend stroked two pixels wide with the join and limit set. */
  const bend = (set: (ctx: CanvasRenderingContext2D) => void) =>
    framed(7, (ctx) => {
      ctx.lineWidth = 2;
      set(ctx);
      ctx.beginPath();
      ctx.moveTo(1, 1);
      ctx.lineTo(5, 1);
      ctx.lineTo(5, 5);
      ctx.stroke();
    })[0];

  it('mitres corners unless told to round or bevel them, past the mitre limit too', () => {
    expect(bend(() => undefined)).toBe('.#####.');
    expect(
      bend((ctx) => {
        ctx.lineJoin = 'round';
        ctx.lineJoin = 'pointy' as CanvasLineJoin;
      }),
    ).toBe('.####+.');
    expect(
      bend((ctx) => {
        ctx.lineJoin = 'bevel';
      }),
    ).toBe('.####+.');
    expect(
      bend((ctx) => {
        ctx.lineJoin = 'round';
        ctx.lineJoin = 'miter';
      }),
    ).toBe('.#####.');
    expect(
      bend((ctx) => {
        ctx.miterLimit = 0;
        ctx.miterLimit = 1.4;
      }),
    ).toBe('.####+.');
  });
});
