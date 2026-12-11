import { describe, expect, it } from 'vitest';
import { coverageOf, maskAt } from './coverage';
import type { Point, Subpath } from './outline';
import { clockwise, disc, strokeOf, type LineCap } from './stroke';

/** A stroke's ends as given, its corners mitred as a canvas starts. */
const style = (cap: LineCap) => ({ cap, join: 'miter' as const, miterLimit: 10 });

const line = (points: Point[], closed = false): Subpath[] => [{ points, closed }];
const rows = (polygons: Point[][], width: number, height: number) => {
  const mask = coverageOf(polygons, width, height);
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const cover = maskAt(mask, width, x, y);
      return cover >= 0.999 ? '#' : cover <= 0.001 ? '.' : '+';
    }).join(''),
  );
};

describe('clockwise', () => {
  it('turns a polygon clockwise on the frame, and leaves one that is', () => {
    const turning: Point[] = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];
    expect(clockwise(turning)).toBe(turning);
    expect(
      clockwise([
        [0, 0],
        [0, 1],
        [1, 1],
      ]),
    ).toEqual([
      [1, 1],
      [0, 1],
      [0, 0],
    ]);
    expect(
      clockwise([
        [1, 1],
        [1, 0],
        [0, 0],
      ]),
    ).toEqual(turning.slice().reverse().reverse().reverse().reverse());
    expect(
      clockwise([
        [1, 1],
        [1, 0],
        [0, 0],
      ]),
    ).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
  });
});

describe('disc', () => {
  it('rings a point at the radius, starting to its right', () => {
    const ring = disc([10, 10], 2);
    expect(ring).toHaveLength(16);
    expect(ring[0]).toEqual([12, 10]);
    expect(ring[4]?.[0]).toBeCloseTo(10);
    expect(ring[4]?.[1]).toBeCloseTo(12);
  });
});

describe('strokeOf', () => {
  it('draws a straight line as a band its width across, ending flat', () => {
    expect(
      rows(
        strokeOf(
          line([
            [1, 3],
            [5, 3],
          ]),
          1,
          style('butt'),
        ),
        7,
        5,
      ),
    ).toEqual(['.......', '.......', '.####..', '.####..', '.......']);
  });

  it('squares the ends half a width past each end', () => {
    expect(
      rows(
        strokeOf(
          line([
            [2, 2],
            [4, 2],
          ]),
          1,
          style('square'),
        ),
        7,
        4,
      ),
    ).toEqual(['.......', '.####..', '.####..', '.......']);
  });

  it('rounds the ends when asked', () => {
    const ends = strokeOf(
      line([
        [3, 3],
        [7, 3],
      ]),
      2,
      style('round'),
    );
    expect(ends).toHaveLength(3);
    const picture = rows(ends, 11, 6);
    expect(picture[3]?.slice(0, 10)).toBe('.+######+.');
    expect(
      rows(
        strokeOf(
          line([
            [3, 3],
            [7, 3],
          ]),
          2,
          style('butt'),
        ),
        11,
        6,
      )[3]?.slice(0, 10),
    ).toBe('...####...');
  });

  it('fills the corner where two edges meet, and skips a point given twice', () => {
    const corner = strokeOf(
      line([
        [1, 1],
        [1, 1],
        [5, 1],
        [5, 5],
      ]),
      1,
      style('butt'),
    );
    expect(corner).toHaveLength(3);
    expect(rows(corner, 7, 7)[0]).toEqual('.#####.');
    const otherWay = strokeOf(
      line([
        [1, 5],
        [5, 5],
        [5, 1],
      ]),
      1,
      style('butt'),
    );
    expect(rows(otherWay, 7, 7)[5]).toEqual('.#####.');
  });

  it('closes a closed line back to its start, with a corner at every point and no caps', () => {
    const outline = strokeOf(
      line(
        [
          [1.5, 1.5],
          [4.5, 1.5],
          [4.5, 4.5],
          [1.5, 4.5],
        ],
        true,
      ),
      0.5,
      style('square'),
    );
    expect(outline).toHaveLength(8);
    expect(rows(outline, 6, 6)).toEqual([
      '......',
      '.####.',
      '.#..#.',
      '.#..#.',
      '.####.',
      '......',
    ]);
  });

  it('draws nothing of a lone point', () => {
    expect(strokeOf(line([[1, 1]]), 1, style('round'))).toEqual([]);
    expect(
      strokeOf(
        line(
          [
            [1, 1],
            [1, 1],
          ],
          true,
        ),
        1,
        style('round'),
      ),
    ).toEqual([]);
  });
});
