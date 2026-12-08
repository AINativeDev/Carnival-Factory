import { describe, expect, it } from 'vitest';
import { bytesOf, Frame } from './frame';
import { IDENTITY, multiply } from './outline';

/** The pixel's red, green, blue and alpha bytes. */
const pixel = (frame: Frame, x: number, y: number) => {
  const at = (y * frame.width + x) * 4;
  return [...bytesOf(frame).subarray(at, at + 4)];
};

describe('Frame, more closely', () => {
  it('strokes as wide as the transform stretches the line, turned or not', () => {
    const frame = new Frame(6, 6);
    frame.state.matrix = multiply(frame.state.matrix, [1, 1, -1, 1, 3, 0]);
    frame.path.moveTo(0, 1.5);
    frame.path.lineTo(3, 1.5);
    frame.stroke();
    expect(pixel(frame, 3, 3)[3]).toBe(255);
  });

  it('clips by how much of each pixel both clips cover, row for row', () => {
    const frame = new Frame(2, 4);
    frame.path.rect(0, 2, 1.5, 1);
    frame.clip();
    frame.beginPath();
    frame.path.rect(0, 1, 2, 3);
    frame.clip();
    frame.fillRect(0, 0, 2, 4);
    expect([0, 1, 2, 3].map((y) => pixel(frame, 0, y)[3])).toEqual([0, 0, 255, 0]);
    expect(pixel(frame, 1, 2)[3]).toBe(128);
  });

  it('clips overlapping shapes whole by default', () => {
    const frame = new Frame(3, 3);
    frame.path.rect(0, 0, 3, 3);
    frame.path.rect(1, 1, 1, 1);
    frame.clip();
    frame.fillRect(0, 0, 3, 3);
    expect(pixel(frame, 1, 1)[3]).toBe(255);
  });

  it('reads a gradient down the frame at each pixel’s middle', () => {
    const frame = new Frame(1, 4);
    frame.state.fill = {
      kind: 'linear',
      from: [0, 0, 0, 4],
      inverse: IDENTITY,
      stops: [
        [0, [0, 0, 0, 1]],
        [1, [200, 0, 0, 1]],
      ],
    };
    frame.fillRect(0, 0, 1, 4);
    expect([0, 1, 2, 3].map((y) => pixel(frame, 0, y)[0])).toEqual([25, 75, 125, 175]);
  });

  it('blends a see-through colour with the colour under it', () => {
    const frame = new Frame(1, 1);
    frame.fillRect(0, 0, 1, 1, [200, 100, 50, 1]);
    frame.fillRect(0, 0, 1, 1, [0, 0, 250, 0.5]);
    expect(pixel(frame, 0, 0)).toEqual([100, 50, 150, 255]);
  });
});
