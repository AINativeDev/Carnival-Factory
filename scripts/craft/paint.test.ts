import { describe, expect, it } from 'vitest';
import { IDENTITY } from './outline';
import { addStop, colourAlong, colourAt, colourOf, offsetOf, type Gradient } from './paint';

describe('colourOf', () => {
  it('reads hex colours of every length', () => {
    expect(colourOf('#0f1b33')).toEqual([15, 27, 51, 1]);
    expect(colourOf('#FFF')).toEqual([255, 255, 255, 1]);
    expect(colourOf('#f008')).toEqual([255, 0, 0, 0x88 / 255]);
    expect(colourOf('#00ff0080')).toEqual([0, 255, 0, 128 / 255]);
  });

  it('reads rgb and rgba, with commas or spaces, each channel as a number or a percentage', () => {
    expect(colourOf('rgb(100% 0% 50%)')).toEqual([255, 0, 127.5, 1]);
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

describe('addStop', () => {
  it('keeps the stops in order of offset, a stop at an offset already there after it', () => {
    const glow: Gradient = { kind: 'radial', from: [], inverse: IDENTITY, stops: [] };
    addStop(glow, 1, [3, 3, 3, 1]);
    addStop(glow, 0, [0, 0, 0, 1]);
    addStop(glow, 0.5, [1, 1, 1, 1]);
    addStop(glow, 0.5, [2, 2, 2, 1]);
    expect(glow.stops.map(([, [red]]) => red)).toEqual([0, 1, 2, 3]);
  });
});

describe('colourAlong', () => {
  const stops: Gradient['stops'] = [
    [0, [0, 0, 100, 1]],
    [1, [200, 100, 0, 0]],
  ];

  it('blends between the stops either side', () => {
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
  const gradient = (kind: Gradient['kind'], from: number[]): Gradient => ({
    kind,
    from,
    inverse: IDENTITY,
    stops: [],
  });

  it('measures a linear gradient along its line, and only along it', () => {
    const line = gradient('linear', [10, 0, 30, 0]);
    expect(offsetOf(line, 15, 99)).toBe(0.25);
    expect(offsetOf(line, 0, 0)).toBe(0);
    expect(offsetOf(line, 50, 0)).toBe(1);
    expect(offsetOf(gradient('linear', [0, 10, 0, 20]), 5, 12)).toBeCloseTo(0.2);
    expect(offsetOf(gradient('linear', [4, 4, 4, 4]), 9, 9)).toBe(0);
  });

  it('measures a radial gradient out from its inner circle to its outer one', () => {
    const glow = gradient('radial', [100, 100, 10, 100, 100, 30]);
    expect(offsetOf(glow, 120, 100)).toBe(0.5);
    expect(offsetOf(glow, 100, 103)).toBe(0);
    expect(offsetOf(glow, 100, 200)).toBe(1);
  });

  it('moves the circle from the first centre to the second as it grows', () => {
    const moving = gradient('radial', [0, 0, 0, 10, 0, 20]);
    expect(offsetOf(moving, 10, 0)).toBeCloseTo(1 / 3);
    expect(offsetOf(moving, 0, 0)).toBe(0);
    expect(offsetOf(moving, 40, 0)).toBe(1);
    expect(offsetOf(gradient('radial', [0, 0, 5, 0, 0, 5]), 9, 9)).toBeUndefined();
    const edge = gradient('radial', [0, 0, 0, 1, 0, 1]);
    expect([offsetOf(edge, 0, 5), offsetOf(edge, 2, 0)]).toEqual([undefined, 1]);
  });

  it('paints nothing outside the cone a small circle moving out of a big one sweeps', () => {
    const cone = gradient('radial', [0, 0, 1, 10, 0, 2]);
    expect(offsetOf(cone, 0, 50)).toBeUndefined();
    expect(offsetOf(cone, 5, 0)).toBeCloseTo(2 / 3);
    expect(offsetOf(cone, -50, 0)).toBeUndefined();
    const sameSize = gradient('radial', [0, 0, 2, 10, 0, 2]);
    expect(offsetOf(sameSize, 5, 1)).toBeCloseTo((5 + Math.sqrt(3)) / 10);
    expect(offsetOf(sameSize, 5, 3)).toBeUndefined();
  });
});

describe('colourAt', () => {
  it('gives a colour as it is', () => {
    expect(colourAt([1, 2, 3, 1], 5, 5)).toEqual([1, 2, 3, 1]);
  });

  it('reads a gradient at the pixel taken back to the units it was made in', () => {
    const gradient: Gradient = {
      kind: 'linear',
      from: [0, 0, 10, 0],
      inverse: [0.5, 0, 0, 0.5, 0, 0],
      stops: [
        [0, [0, 0, 0, 1]],
        [1, [100, 0, 0, 1]],
      ],
    };
    expect(colourAt(gradient, 10, 0)).toEqual([50, 0, 0, 1]);
    expect(colourAt({ ...gradient, kind: 'radial', from: [0, 0, 1, 0, 0, 1] }, 9, 9)).toEqual([
      0, 0, 0, 0,
    ]);
  });
});
