import { describe, expect, it } from 'vitest';
import { coverageOf, maskAt } from './coverage';
import type { Point, Subpath } from './outline';
import { strokeOf, type LineCap, type LineJoin } from './stroke';

/** A stroke's ends as given, its corners mitred unless told otherwise, as a canvas starts. */
const style = (cap: LineCap, join: LineJoin = 'miter', miterLimit = 10) => ({
  cap,
  join,
  miterLimit,
});

const line = (points: Point[]): Subpath[] => [{ points, closed: false }];
/** A stroke's pixels as text: # covered, + partly, . not at all. */
const rows = (polygons: Point[][], width: number, height: number) => {
  const mask = coverageOf(polygons, width, height);
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const cover = maskAt(mask, width, x, y);
      return cover >= 0.999 ? '#' : cover <= 0.001 ? '.' : '+';
    }).join(''),
  );
};

describe('strokeOf, more closely', () => {
  it('puts no disc where a line runs straight on, at any slope', () => {
    expect(
      strokeOf(
        line([
          [2, 1],
          [4, 2],
          [6, 3],
        ]),
        1,
        style('butt'),
      ),
    ).toHaveLength(2);
    expect(
      strokeOf(
        line([
          [2, 1],
          [4, 2],
          [6, 4],
        ]),
        1,
        style('butt'),
      ),
    ).toHaveLength(3);
  });

  it('squares only the two ends of a line that bends', () => {
    const corner = rows(
      strokeOf(
        line([
          [1, 1],
          [5, 1],
          [5, 5],
        ]),
        1,
        style('square'),
      ),
      7,
      7,
    );
    expect(corner[0]).toBe('######.');
    expect(corner[5]).toBe('....##.');
  });

  it('joins a corner round, bevelled or mitred as asked, bevelling a mitre past its limit', () => {
    const bend = line([
      [1, 1],
      [5, 1],
      [5, 5],
    ]);
    const joined = (join: LineJoin, limit?: number) =>
      strokeOf(bend, 1, style('butt', join, limit));
    expect(rows(joined('round'), 7, 7)[0]).toEqual('.####+.');
    expect(joined('round')[2]).toHaveLength(16);
    expect(rows(joined('bevel'), 7, 7)[0]).toEqual('.####+.');
    expect(joined('bevel')[2]).toHaveLength(3);
    expect(joined('miter', 1.4)[2]).toHaveLength(3);
    expect(joined('miter', 1.5)[2]).toHaveLength(4);
  });
});
