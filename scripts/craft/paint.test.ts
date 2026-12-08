import { describe, expect, it } from 'vitest';
import { IDENTITY } from './outline';
import { colourAlong, colourAt, colourOf, offsetOf, type Gradient } from './paint';

describe('colourOf', () => {
  it('reads hex colours of every length', () => {
    expect(colourOf('#0f1b33')).toEqual([15, 27, 51, 1]);
    expect(colourOf('#FFF')).toEqual([255, 255, 255, 1]);
    expect(colourOf('#f008')).toEqual([255, 0, 0, 0x88 / 255]);
    expect(colourOf('#00ff0080')).toEqual([0, 255, 0, 128 / 255]);
  });

  it('reads rgb and rgba, with commas or spaces, alpha as a share or a percentage', () => {
    expect(colourOf('rgb(1, 2, 3)')).toEqual([1, 2, 3, 1]);
    expect(colourOf('rgba(10,20,30,0.5)')).toEqual([10, 20, 30, 0.5]);
    expect(colourOf(' RGB(10 20 30 / 25%) ')).toEqual([10, 20, 30, 0.25]);
    expect(colourOf('rgba(300, -5, 7, 2)')).toEqual([255, 0, 7, 1]);
    expect(colourOf('rgb( 1 ,  2, 3 )')).toEqual([1, 2, 3, 1]);
  });

  it('reads the names squares use', () => {
    expect(colourOf('white')).toEqual([255, 255, 255, 1]);
    expect(colourOf('black')).toEqual([0, 0, 0, 1]);
    expect(colourOf('transparent')).toEqual([0, 0, 0, 0]);
  });

  it('gives nothing for what it cannot read, as a canvas ignores it', () => {
    for (const text of [
      '#12',
      '#12345',
      '#ggg',
      'rgb(1, 2)',
      'rgb(1, 2, 3, 4, 5)',
      'rgb(a, b, c)',
      'hsl(1, 2%, 3%)',
      'rebeccapurple',
      'xrgb(1, 2, 3)',
      'rgb(1, 2, 3)x',
      'rgb(1, x, 3)',
    ])
      expect(colourOf(text)).toBeUndefined();
  });
});

describe('colourAlong', () => {
  const stops: Gradient['stops'] = [
    [1, [200, 100, 0, 0]],
    [0, [0, 0, 100, 1]],
  ];

  it('blends between the stops either side, whatever order they were added in', () => {
    expect(colourAlong(stops, 0.25)).toEqual([50, 25, 75, 0.75]);
    expect(
      colourAlong(
        [
          [0, [0, 0, 0, 1]],
          [0.5, [100, 0, 0, 1]],
          [1, [100, 200, 0, 1]],
        ],
        0.75,
      ),
    ).toEqual([100, 100, 0, 1]);
  });

  it('holds the end colours beyond the ends', () => {
    expect(colourAlong(stops, 0)).toEqual([0, 0, 100, 1]);
    expect(
      colourAlong(
        [
          [0, [0, 0, 0, 1]],
          [0.5, [1, 1, 1, 1]],
          [0.5, [2, 2, 2, 1]],
          [1, [3, 3, 3, 1]],
        ],
        0.5,
      ),
    ).toEqual([2, 2, 2, 1]);
    expect(colourAlong(stops, 1)).toEqual([200, 100, 0, 0]);
    expect(colourAlong([[0.5, [9, 9, 9, 1]]], 0.2)).toEqual([9, 9, 9, 1]);
  });

  it('is transparent with no stops', () => {
    expect(colourAlong([], 0.5)).toEqual([0, 0, 0, 0]);
  });
});

describe('offsetOf', () => {
  it('measures a linear gradient along its line, and only along it', () => {
    const line: Gradient = { kind: 'linear', from: [10, 0, 30, 0], stops: [] };
    expect(offsetOf(line, 15, 99)).toBe(0.25);
    expect(offsetOf(line, 0, 0)).toBe(0);
    expect(offsetOf(line, 50, 0)).toBe(1);
    expect(offsetOf({ kind: 'linear', from: [0, 10, 0, 20], stops: [] }, 5, 12)).toBeCloseTo(0.2);
    expect(offsetOf({ kind: 'linear', from: [4, 4, 4, 4], stops: [] }, 9, 9)).toBe(0);
  });

  it('measures a radial gradient out from its inner radius to its outer one', () => {
    const glow: Gradient = { kind: 'radial', from: [0, 0, 10, 100, 100, 30], stops: [] };
    expect(offsetOf(glow, 120, 100)).toBe(0.5);
    expect(offsetOf(glow, 100, 103)).toBe(0);
    expect(offsetOf(glow, 100, 200)).toBe(1);
    expect(offsetOf({ kind: 'radial', from: [0, 0, 5, 0, 0, 5], stops: [] }, 9, 9)).toBe(0);
  });
});

describe('colourAt', () => {
  it('gives a colour as it is', () => {
    expect(colourAt([1, 2, 3, 1], IDENTITY, 5, 5)).toEqual([1, 2, 3, 1]);
  });

  it("reads a gradient at the pixel taken back to the square's units", () => {
    const gradient: Gradient = {
      kind: 'linear',
      from: [0, 0, 10, 0],
      stops: [
        [0, [0, 0, 0, 1]],
        [1, [100, 0, 0, 1]],
      ],
    };
    expect(colourAt(gradient, [0.5, 0, 0, 0.5, 0, 0], 10, 0)).toEqual([50, 0, 0, 1]);
  });
});
