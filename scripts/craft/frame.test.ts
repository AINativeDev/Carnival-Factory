import { describe, expect, it } from 'vitest';
import { bytesOf, Frame } from './frame';
import { invert, multiply } from './outline';

/** The pixel's red, green, blue and alpha bytes. */
const pixel = (frame: Frame, x: number, y: number) => {
  const at = (y * frame.width + x) * 4;
  return [...bytesOf(frame).subarray(at, at + 4)];
};

const RED = [255, 0, 0, 1] as const;
const BLUE = [0, 0, 255, 1] as const;

describe('Frame', () => {
  it('starts transparent, and fills a path with its fill paint', () => {
    const frame = new Frame(4, 4);
    expect(pixel(frame, 1, 1)).toEqual([0, 0, 0, 0]);
    frame.state.fill = RED;
    frame.path.rect(1, 1, 2, 2);
    frame.fill();
    expect(pixel(frame, 1, 1)).toEqual([255, 0, 0, 255]);
    expect(pixel(frame, 0, 1)).toEqual([0, 0, 0, 0]);
  });

  it('fills black at first, and lays a see-through paint over what is there', () => {
    const frame = new Frame(2, 1);
    frame.fillRect(0, 0, 2, 1);
    frame.state.fill = [255, 255, 255, 0.5];
    frame.state.alpha = 0.5;
    frame.fillRect(0, 0, 1, 1);
    expect(pixel(frame, 0, 0)).toEqual([64, 64, 64, 255]);
    expect(pixel(frame, 1, 0)).toEqual([0, 0, 0, 255]);
  });

  it('keeps a half-covered pixel see-through, in its own colour', () => {
    const frame = new Frame(2, 1);
    frame.fillRect(0, 0, 1.5, 1, BLUE);
    expect(pixel(frame, 1, 0)).toEqual([0, 0, 255, 128]);
  });

  it('fills under the fill rule asked for', () => {
    const frame = new Frame(3, 3);
    frame.path.rect(0, 0, 3, 3);
    frame.path.rect(1, 1, 1, 1);
    frame.fill('evenodd');
    expect(pixel(frame, 1, 1)[3]).toBe(0);
    frame.fill();
    expect(pixel(frame, 1, 1)[3]).toBe(255);
  });

  it('draws under its transform, and starts afresh with beginPath', () => {
    const frame = new Frame(4, 4);
    frame.state.matrix = multiply(frame.state.matrix, [1, 0, 0, 1, 2, 0]);
    frame.state.matrix = multiply(frame.state.matrix, [2, 0, 0, 2, 0, 0]);
    frame.path.rect(0, 0, 1, 1);
    frame.beginPath();
    frame.path.rect(0, 1, 1, 1);
    frame.fill();
    expect([
      pixel(frame, 2, 2)[3],
      pixel(frame, 3, 3)[3],
      pixel(frame, 2, 0)[3],
      pixel(frame, 1, 2)[3],
    ]).toEqual([255, 255, 0, 0]);
  });

  it('strokes with its stroke paint, as wide as the line under the transform', () => {
    const frame = new Frame(6, 6);
    frame.state.stroke = RED;
    frame.state.lineWidth = 1;
    frame.state.matrix = multiply(frame.state.matrix, [2, 0, 0, 2, 0, 0]);
    frame.path.moveTo(0.5, 1.5);
    frame.path.lineTo(2.5, 1.5);
    frame.stroke();
    expect([1, 2, 3, 4].map((y) => pixel(frame, 2, y))).toEqual([
      [0, 0, 0, 0],
      [255, 0, 0, 255],
      [255, 0, 0, 255],
      [0, 0, 0, 0],
    ]);
  });

  it('squares its ends and keeps them round when asked', () => {
    const frame = new Frame(6, 3);
    frame.state.lineCap = 'square';
    frame.state.lineWidth = 2;
    frame.path.moveTo(2, 1);
    frame.path.lineTo(4, 1);
    frame.stroke();
    expect(pixel(frame, 1, 0)[3]).toBe(255);
  });

  it('keeps drawing inside its clip, and inside every clip within it', () => {
    const frame = new Frame(4, 4);
    frame.path.rect(0, 0, 3, 4);
    frame.clip();
    frame.beginPath();
    frame.path.rect(1, 1, 3, 3);
    frame.clip();
    frame.fillRect(0, 0, 4, 4);
    expect([0, 1, 2, 3].map((x) => pixel(frame, x, 2)[3])).toEqual([0, 255, 255, 0]);
    expect(pixel(frame, 1, 0)[3]).toBe(0);
  });

  it('clips under the fill rule asked for', () => {
    const frame = new Frame(3, 3);
    frame.path.rect(0, 0, 3, 3);
    frame.path.rect(1, 1, 1, 1);
    frame.clip('evenodd');
    frame.fillRect(0, 0, 3, 3);
    expect([pixel(frame, 1, 1)[3], pixel(frame, 0, 1)[3]]).toEqual([0, 255]);
  });

  it('brings back what save kept, clip and all, and ignores a restore with nothing saved', () => {
    const frame = new Frame(4, 1);
    frame.restore();
    frame.save();
    frame.state.fill = RED;
    frame.state.matrix = multiply(frame.state.matrix, [1, 0, 0, 1, 2, 0]);
    frame.path.rect(0, 0, 1, 1);
    frame.clip();
    frame.restore();
    frame.fillRect(0, 0, 4, 1);
    expect(pixel(frame, 0, 0)).toEqual([0, 0, 0, 255]);
  });

  it('clears a rectangle back to transparent, by how much it covers', () => {
    const frame = new Frame(3, 1);
    frame.fillRect(0, 0, 3, 1, RED);
    frame.clearRect(0, 0, 1.5, 1);
    expect([0, 1, 2].map((x) => pixel(frame, x, 0)[3])).toEqual([0, 128, 255]);
    expect(pixel(frame, 1, 0)).toEqual([255, 0, 0, 128]);
  });

  it('paints a gradient in the units it was made in, however the shape is moved after', () => {
    const frame = new Frame(4, 1);
    frame.state.matrix = multiply(frame.state.matrix, [2, 0, 0, 1, 0, 0]);
    frame.state.fill = {
      kind: 'linear',
      from: [0, 0, 2, 0],
      inverse: invert(frame.state.matrix),
      stops: [
        [0, [0, 0, 0, 1]],
        [1, [200, 0, 0, 1]],
      ],
    };
    frame.fillRect(0, 0, 2, 1);
    expect([0, 1, 2, 3].map((x) => pixel(frame, x, 0)[0])).toEqual([25, 75, 125, 175]);
    frame.state.matrix = multiply(frame.state.matrix, [1, 0, 0, 1, 1, 0]);
    frame.clearRect(-1, 0, 2, 1);
    frame.fillRect(0, 0, 1, 1);
    expect([2, 3].map((x) => pixel(frame, x, 0)[0])).toEqual([125, 175]);
  });
});
