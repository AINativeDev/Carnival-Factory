import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { NorthPoleSquare } from '../../src/northpole/square';
import { drawingOf } from '../../src/test-support/recording-canvas';
import { Gradients } from './kept-gradients';
import { pictureOf } from './look-at-square';

describe('Gradients', () => {
  it('makes a radial gradient again with all six of its numbers', () => {
    const gradients = new Gradients();
    let glow: CanvasGradient | undefined;
    drawingOf((recorder) => {
      glow = gradients.make(
        recorder,
        'createRadialGradient',
        [1, 2, 3, 4, 5, 6],
        [2, 0, 0, 2, 0, 0],
      );
    });
    gradients.begin();
    const calls = drawingOf((recorder) => {
      expect(gradients.paintOf(recorder, glow)).toBe(gradients.paintOf(recorder, glow));
      expect(gradients.paintOf(recorder, '#ffffff')).toBe('#ffffff');
    });
    expect(calls).toEqual([
      ['save'],
      ['setTransform', 2, 0, 0, 2, 0, 0],
      ['createRadialGradient', 1, 2, 3, 4, 5, 6],
      ['restore'],
    ]);
  });

  it('lets a square paint on its last frame with a gradient it made on its first', () => {
    let glow: CanvasGradient | undefined;
    const square: NorthPoleSquare = {
      id: 'test',
      name: 'Test',
      description: 'A test square.',
      draw: (ctx, size) => {
        glow ??= ctx.createLinearGradient(0, 0, size, 0);
        glow.addColorStop(0, '#00ff00');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, size, size);
      },
    };
    const look = { folder: 'f', out: 'o.png', time: 20, size: 4, at: undefined, taps: [] };
    const png = pictureOf(square, look);
    const at = png.indexOf('IDAT') + 4;
    const rows = inflateSync(png.subarray(at, at + png.readUInt32BE(at - 8)));
    expect([...rows.subarray(1, 5)]).toEqual([0, 255, 0, 255]);
  });
});
