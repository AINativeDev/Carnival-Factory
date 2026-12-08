import { describe, expect, it } from 'vitest';
import { liveDrawingOf } from './live-context';

describe('liveDrawingOf, given what a canvas ignores', () => {
  it('ignores paint that is no colour or gradient of its own, and a font with no size', () => {
    const read: unknown[] = [];
    liveDrawingOf((ctx) => {
      ctx.fillStyle = '#00ff00';
      ctx.fillStyle = {} as CanvasGradient;
      ctx.strokeStyle = ctx.createLinearGradient(0, 0, 1, 0);
      ctx.font = '20px serif';
      ctx.font = 'nonsense';
      read.push(ctx.fillStyle, typeof ctx.strokeStyle, ctx.font, ctx.measureText('ab').width);
    });
    expect(read).toEqual(['#00ff00', 'object', '20px serif', 22]);
  });

  it('keeps its transform through a call with a number that is not finite, as a canvas does', () => {
    const read: unknown[] = [];
    liveDrawingOf((ctx) => {
      ctx.translate(1, 1);
      ctx.translate(Infinity, 0);
      ctx.scale(NaN, 1);
      ctx.rotate(Infinity);
      ctx.transform(1, 0, 0, 1, 0, NaN);
      ctx.setTransform(1, 0, 0, 1, -Infinity, 0);
      read.push(ctx.getTransform());
    });
    expect(read).toEqual([{ a: 1, b: 0, c: 0, d: 1, e: 1, f: 1 }]);
  });
});
