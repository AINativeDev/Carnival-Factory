import { describe, expect, it } from 'vitest';
import {
  apply,
  IDENTITY,
  invert,
  multiply,
  Outline,
  pointOnCurve,
  sweepOf,
  type Matrix,
} from './outline';

const rounded = (outline: Outline) =>
  outline.subpaths.map(({ points, closed }) => ({
    closed,
    points: points.map(([x, y]) => [
      Math.round(x * 1000) / 1000 + 0,
      Math.round(y * 1000) / 1000 + 0,
    ]),
  }));

describe('transforms', () => {
  const shift: Matrix = [1, 0, 0, 1, 10, 20];
  const double: Matrix = [2, 0, 0, 2, 0, 0];
  const quarterTurn: Matrix = [0, 1, -1, 0, 0, 0];

  it('applies a transform to a point', () => {
    expect(apply([1, 2, 3, 4, 5, 6], 10, 100)).toEqual([315, 426]);
  });

  it('composes the way ctx.transform does: the later one acts first', () => {
    expect(apply(multiply(shift, double), 1, 1)).toEqual([12, 22]);
    expect(apply(multiply(double, shift), 1, 1)).toEqual([22, 42]);
    expect(multiply([1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12])).toEqual([31, 46, 39, 58, 52, 76]);
  });

  it('undoes a transform', () => {
    const m = multiply(multiply(shift, quarterTurn), [3, 0, 1, 2, 4, 5]);
    const [x, y] = apply(m, 7, -3);
    const [backX, backY] = apply(invert(m), x, y);
    expect(backX).toBeCloseTo(7);
    expect(backY).toBeCloseTo(-3);
    expect(invert([0, 0, 0, 0, 3, 3])).toEqual(IDENTITY);
    expect(invert([2, 0, 0, 4, 6, 8])).toEqual([0.5, -0, -0, 0.25, -3, -2]);
    expect(invert([1, 2, 3, 4, 5, 6])).toEqual([-2, 1, 1.5, -0.5, 1, -2]);
  });
});

describe('sweepOf', () => {
  it('turns clockwise from start to end, a whole turn at most', () => {
    expect(sweepOf(0, Math.PI, false)).toBeCloseTo(Math.PI);
    expect(sweepOf(Math.PI, 0, false)).toBeCloseTo(Math.PI);
    expect(sweepOf(0, -Math.PI / 2, false)).toBeCloseTo(1.5 * Math.PI);
    expect(sweepOf(0, 7, false)).toBe(Math.PI * 2);
    expect(sweepOf(0, Math.PI * 2, false)).toBe(Math.PI * 2);
    expect(sweepOf(1, 1, false)).toBe(0);
  });

  it('turns anticlockwise when asked, a whole turn at most', () => {
    expect(sweepOf(0, Math.PI / 2, true)).toBeCloseTo(-1.5 * Math.PI);
    expect(sweepOf(0, -Math.PI / 2, true)).toBeCloseTo(-Math.PI / 2);
    expect(sweepOf(0, -7, true)).toBe(-Math.PI * 2);
    expect(sweepOf(0, -Math.PI * 2, true)).toBe(-Math.PI * 2);
    expect(sweepOf(1, 1, true)).toBe(0);
  });
});

describe('Outline', () => {
  it('adds each point under the transform of the moment', () => {
    let m: Matrix = IDENTITY;
    const outline = new Outline(() => m);
    outline.lineTo(1, 1);
    m = [2, 0, 0, 2, 0, 0];
    outline.lineTo(1, 1);
    outline.moveTo(3, 0);
    expect(rounded(outline)).toEqual([
      {
        closed: false,
        points: [
          [1, 1],
          [2, 2],
        ],
      },
      { closed: false, points: [[6, 0]] },
    ]);
    expect(outline.last).toEqual([6, 0]);
  });

  it('closes a subpath and starts the next at its start', () => {
    const outline = new Outline(() => IDENTITY);
    outline.closePath();
    expect(outline.last).toBeUndefined();
    outline.rect(1, 2, 3, 4);
    outline.lineTo(9, 9);
    expect(rounded(outline)).toEqual([
      {
        closed: true,
        points: [
          [1, 2],
          [4, 2],
          [4, 6],
          [1, 6],
        ],
      },
      {
        closed: false,
        points: [
          [1, 2],
          [9, 9],
        ],
      },
    ]);
  });

  it('draws an arc as edges from its start angle to its end', () => {
    const outline = new Outline(() => IDENTITY);
    outline.moveTo(0, 0);
    outline.arc(10, 10, 5, 0, Math.PI / 2);
    const points = rounded(outline)[0]?.points ?? [];
    expect(points).toHaveLength(18);
    expect(points[1]).toEqual([15, 10]);
    expect(points[9]).toEqual([13.536, 13.536]);
    expect(points.at(-1)).toEqual([10, 15]);
  });

  it('starts a path with an arc, and draws a whole one with enough edges to look round', () => {
    const outline = new Outline(() => IDENTITY);
    outline.arc(0, 0, 1, 0, -Math.PI * 2, true);
    expect(outline.subpaths).toHaveLength(1);
    expect(outline.subpaths[0]?.points).toHaveLength(65);
    const point = new Outline(() => IDENTITY);
    point.arc(0, 0, 1, 0, 0);
    expect(point.subpaths[0]?.points).toHaveLength(2);
  });

  it('draws a turned ellipse', () => {
    const outline = new Outline(() => IDENTITY);
    outline.ellipse(10, 0, 4, 2, Math.PI / 2, 0, Math.PI / 2);
    expect(rounded(outline)[0]?.points).toHaveLength(17);
    expect(rounded(outline)[0]?.points[0]).toEqual([10, 4]);
    expect(rounded(outline)[0]?.points.at(-1)).toEqual([8, 0]);
  });

  it('flattens a curve from the last point through its transformed controls', () => {
    const outline = new Outline(() => [2, 0, 0, 2, 0, 0]);
    outline.moveTo(0, 0);
    outline.curveTo(5, 10, 10, 0);
    const points = rounded(outline)[0]?.points ?? [];
    expect(points).toHaveLength(17);
    expect(points[8]).toEqual([10, 10]);
    expect(points.at(-1)).toEqual([20, 0]);
  });

  it('starts a curve at its first control when there is no last point, and skips one with none', () => {
    const outline = new Outline(() => IDENTITY);
    outline.curveTo();
    expect(outline.subpaths).toHaveLength(0);
    outline.curveTo(2, 2, 4, 4, 6, 6, 99);
    expect(rounded(outline)[0]?.points[0]).toEqual([2, 2]);
    expect(rounded(outline)[0]?.points.at(-1)).toEqual([6, 6]);
  });
});

describe('pointOnCurve', () => {
  it("finds a point along a curve by halving its controls' lines", () => {
    expect(
      pointOnCurve(
        [
          [0, 0],
          [10, 20],
          [20, 0],
        ],
        0.5,
      ),
    ).toEqual([10, 10]);
    expect(
      pointOnCurve(
        [
          [0, 0],
          [0, 10],
          [10, 10],
          [10, 0],
        ],
        0.25,
      ),
    ).toEqual([1.5625, 5.625]);
    expect(pointOnCurve([[3, 4]], 0.5)).toEqual([3, 4]);
    expect(pointOnCurve([], 0.5)).toEqual([0, 0]);
  });
});
