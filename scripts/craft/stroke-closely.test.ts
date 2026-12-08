import { describe, expect, it } from 'vitest';
import { coverageOf, maskAt } from './coverage';
import type { Point, Subpath } from './outline';
import { strokeOf } from './stroke';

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
        'butt',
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
        'butt',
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
        'square',
      ),
      7,
      7,
    );
    expect(corner[0]).toBe('#####+.');
    expect(corner[5]).toBe('....##.');
  });
});
