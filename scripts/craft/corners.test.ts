import { describe, expect, it } from 'vitest';
import { arcTo, cornerRadius, roundRect } from './corners';
import { IDENTITY, Outline, type Matrix } from './outline';

const pointsOf = (outline: Outline) =>
  outline.subpaths.flatMap(({ points }) =>
    points.map(([x, y]) => [Math.round(x * 1000) / 1000 + 0, Math.round(y * 1000) / 1000 + 0]),
  );

describe('arcTo', () => {
  it('runs towards the corner and turns clockwise along a circle touching both lines', () => {
    const outline = new Outline(() => IDENTITY);
    outline.moveTo(0, 0);
    arcTo(outline, IDENTITY, 10, 0, 10, 10, 2);
    const points = pointsOf(outline);
    expect(points[1]).toEqual([8, 0]);
    expect(points.at(-1)).toEqual([10, 2]);
    expect(points).toHaveLength(2 + 17);
    expect(points[10]).toEqual([9.414, 0.586]);
  });

  it('turns anticlockwise for a corner the other way', () => {
    const outline = new Outline(() => IDENTITY);
    outline.moveTo(0, 0);
    arcTo(outline, IDENTITY, 10, 0, 10, -10, 2);
    const points = pointsOf(outline);
    expect(points[1]).toEqual([8, 0]);
    expect(points[10]).toEqual([9.414, -0.586]);
    expect(points.at(-1)).toEqual([10, -2]);
    expect(points).toHaveLength(19);
  });

  it('reads the last point back in the square’s own units', () => {
    const double: Matrix = [2, 0, 0, 2, 0, 0];
    const outline = new Outline(() => double);
    outline.moveTo(0, 0);
    arcTo(outline, double, 10, 0, 10, 10, 2);
    expect(pointsOf(outline)[1]).toEqual([16, 0]);
    expect(pointsOf(outline).at(-1)).toEqual([20, 4]);
  });

  it('runs a straight line to the corner with no radius, or no corner to turn', () => {
    for (const [x2, y2, radius] of [
      [10, 10, 0],
      [20, 0, 2],
      [10, 0, 2],
    ] as const) {
      const outline = new Outline(() => IDENTITY);
      outline.moveTo(0, 0);
      arcTo(outline, IDENTITY, 10, 0, x2, y2, radius);
      expect(pointsOf(outline)).toEqual([
        [0, 0],
        [10, 0],
      ]);
    }
    const atCorner = new Outline(() => IDENTITY);
    atCorner.moveTo(10, 0);
    arcTo(atCorner, IDENTITY, 10, 0, 10, 10, 2);
    expect(pointsOf(atCorner)).toEqual([
      [10, 0],
      [10, 0],
    ]);
  });

  it('starts a path at the corner when there is none', () => {
    const outline = new Outline(() => IDENTITY);
    arcTo(outline, IDENTITY, 3, 4, 10, 10, 2);
    expect(pointsOf(outline)).toEqual([[3, 4]]);
  });
});

describe('cornerRadius', () => {
  it('takes the first radius, at most half the shorter side', () => {
    expect(cornerRadius(3, 20, 20)).toBe(3);
    expect(cornerRadius([4, 1], 20, 20)).toBe(4);
    expect(cornerRadius(-5, 20, 20)).toBe(5);
    expect(cornerRadius(9, 30, -10)).toBe(5);
    expect(cornerRadius(9, -8, 30)).toBe(4);
    expect(cornerRadius(undefined, 20, 20)).toBe(0);
    expect(cornerRadius([{ x: 1 }], 20, 20)).toBe(0);
  });
});

describe('roundRect', () => {
  it('rounds each corner and closes the shape', () => {
    const outline = new Outline(() => IDENTITY);
    roundRect(outline, 0, 0, 10, 6, 2);
    const points = pointsOf(outline);
    expect(points[0]).toEqual([2, 0]);
    expect(points[1]).toEqual([8, 0]);
    expect(points[17]).toEqual([10, 2]);
    expect(points[18]).toEqual([10, 4]);
    expect(points[34]).toEqual([8, 6]);
    expect(points[35]).toEqual([2, 6]);
    expect(points[51]).toEqual([0, 4]);
    expect(points[52]).toEqual([0, 2]);
    expect(points[68]).toEqual([2, 0]);
    expect(points).toHaveLength(70);
    expect(outline.subpaths[0]?.closed).toBe(true);
  });

  it('draws the same shape from a negative width and height', () => {
    const forwards = new Outline(() => IDENTITY);
    roundRect(forwards, 0, 0, 10, 6, 2);
    const backwards = new Outline(() => IDENTITY);
    roundRect(backwards, 10, 6, -10, -6, 2);
    expect(pointsOf(backwards)).toEqual(pointsOf(forwards));
  });
});

describe('arcTo at a slant', () => {
  it('touches both lines at the same distance from the corner, round a centre a radius from each', () => {
    const [x0, y0, x1, y1, x2, y2, radius] = [1, 2, 9, 4, 5, 11, 1.5];
    const outline = new Outline(() => IDENTITY);
    outline.moveTo(x0, y0);
    arcTo(outline, IDENTITY, x1, y1, x2, y2, radius);
    const points = outline.subpaths[0]?.points ?? [];
    const [inX, inY] = [
      (x0 - x1) / Math.hypot(x0 - x1, y0 - y1),
      (y0 - y1) / Math.hypot(x0 - x1, y0 - y1),
    ];
    const [outX, outY] = [
      (x2 - x1) / Math.hypot(x2 - x1, y2 - y1),
      (y2 - y1) / Math.hypot(x2 - x1, y2 - y1),
    ];
    const half = Math.acos(inX * outX + inY * outY) / 2;
    const along = radius / Math.tan(half);
    const [bisectX, bisectY] = [
      (inX + outX) / Math.hypot(inX + outX, inY + outY),
      (inY + outY) / Math.hypot(inX + outX, inY + outY),
    ];
    const centre = [
      x1 + (bisectX * radius) / Math.sin(half),
      y1 + (bisectY * radius) / Math.sin(half),
    ];
    const near = (point: readonly number[] | undefined, x: number, y: number) => {
      expect(point?.[0]).toBeCloseTo(x);
      expect(point?.[1]).toBeCloseTo(y);
    };
    near(points[1], x1 + inX * along, y1 + inY * along);
    near(points.at(-1), x1 + outX * along, y1 + outY * along);
    for (const [x, y] of points.slice(1))
      expect(Math.hypot(x - (centre[0] ?? 0), y - (centre[1] ?? 0))).toBeCloseTo(radius);
    expect(points).toHaveLength(2 + Math.ceil(((Math.PI - half * 2) / (Math.PI * 2)) * 64) + 1);
  });
});
