import { describe, expect, it } from 'vitest';
import { addSpan, coverageOf, maskAt, type Mask } from './coverage';
import type { Point } from './outline';

const square = (x: number, y: number, side: number): Point[] => [
  [x, y],
  [x + side, y],
  [x + side, y + side],
  [x, y + side],
];

/** A mask's rows as text: # for a covered pixel, . for an empty one, digits for a share. */
const picture = (mask: Mask, width: number, height: number) =>
  Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const cover = maskAt(mask, width, x, y);
      return cover >= 0.999 ? '#' : cover <= 0.001 ? '.' : String(Math.floor(cover * 10));
    }).join(''),
  );

describe('addSpan', () => {
  it('shares the weight out at the two ends by how much of the pixel they cover', () => {
    const row = new Float32Array(5);
    addSpan(row, 0.5, 3.25, 1);
    expect([...row]).toEqual([0.5, 1, 1, 0.25, 0]);
  });

  it('adds within one pixel, and to what is there', () => {
    const row = Float32Array.from([0.5, 0, 0]);
    addSpan(row, 0.25, 0.75, 0.5);
    addSpan(row, 1, 2, 1);
    expect([...row]).toEqual([0.75, 1, 0]);
  });

  it('keeps to the row', () => {
    const row = new Float32Array(3);
    addSpan(row, -2, 9, 1);
    addSpan(row, 5, 9, 1);
    addSpan(row, 2, 1, 1);
    expect([...row]).toEqual([1, 1, 1]);
  });
});

describe('coverageOf', () => {
  it('covers the pixels inside a shape whole, and only its rows', () => {
    const mask = coverageOf([square(1, 1, 2)], 4, 4);
    expect(mask.top).toBe(1);
    expect(mask.bottom).toBe(3);
    expect(picture(mask, 4, 4)).toEqual(['....', '.##.', '.##.', '....']);
  });

  it('smooths an edge that falls inside a pixel, across and down', () => {
    expect(picture(coverageOf([square(0.5, 0.5, 2)], 3, 3), 3, 3)).toEqual(['252', '5#5', '252']);
  });

  it('fills a shape drawn either way round', () => {
    const back = [...square(0, 0, 2)].reverse();
    expect(picture(coverageOf([back], 2, 2), 2, 2)).toEqual(['##', '##']);
  });

  it('leaves a hole where shapes overlap under evenodd, and fills it under nonzero', () => {
    const shapes = [square(0, 0, 3), square(1, 1, 1)];
    expect(picture(coverageOf(shapes, 3, 3, 'evenodd'), 3, 3)).toEqual(['###', '#.#', '###']);
    expect(picture(coverageOf(shapes, 3, 3), 3, 3)).toEqual(['###', '###', '###']);
    const turnedBack = [square(0, 0, 3), [...square(1, 1, 1)].reverse()];
    expect(picture(coverageOf(turnedBack, 3, 3), 3, 3)).toEqual(['###', '#.#', '###']);
  });

  it('keeps to the frame, and covers nothing with nothing to fill', () => {
    const mask = coverageOf([square(-5, -5, 20)], 2, 2);
    expect([mask.top, mask.bottom]).toEqual([0, 2]);
    expect(picture(mask, 2, 2)).toEqual(['##', '##']);
    const below = coverageOf([square(0, 5, 2)], 2, 2);
    expect([below.top, below.bottom, below.cover.length]).toEqual([2, 2, 0]);
    expect(coverageOf([], 2, 2).cover.length).toBe(0);
    expect(coverageOf([[]], 2, 2).cover.length).toBe(0);
    expect(
      coverageOf(
        [
          [
            [0, 0],
            [2, 0],
          ],
        ],
        2,
        2,
      ).cover.length,
    ).toBe(0);
  });

  it('covers a triangle by half along its slope', () => {
    const mask = coverageOf(
      [
        [
          [0, 0],
          [2, 2],
          [0, 2],
        ],
      ],
      2,
      2,
    );
    expect(maskAt(mask, 2, 0, 0)).toBeCloseTo(0.5);
    expect(maskAt(mask, 2, 1, 1)).toBeCloseTo(0.5);
    expect(maskAt(mask, 2, 0, 1)).toBe(1);
    expect(maskAt(mask, 2, 1, 0)).toBe(0);
  });
});

describe('maskAt', () => {
  it('is empty above and below the rows a mask holds', () => {
    const mask: Mask = { top: 1, bottom: 2, cover: Float32Array.from([0.5, 1]) };
    expect([0, 1, 2].map((y) => maskAt(mask, 2, 1, y))).toEqual([0, 1, 0]);
    expect(maskAt(mask, 2, 5, 1)).toBe(0);
  });
});

describe('coverageOf on the sample lines', () => {
  it('counts an edge from the sample line it starts on, and not the one it ends on', () => {
    const mask = coverageOf([square(0, 0.125, 1)], 1, 2);
    expect([maskAt(mask, 1, 0, 0), maskAt(mask, 1, 0, 1)]).toEqual([1, 0]);
  });

  it('follows a slope that starts partway down the frame', () => {
    const mask = coverageOf(
      [
        [
          [0, 1],
          [2, 3],
          [0, 3],
        ],
      ],
      2,
      3,
    );
    expect(maskAt(mask, 2, 0, 1)).toBeCloseTo(0.5);
    expect(maskAt(mask, 2, 1, 2)).toBeCloseTo(0.5);
    expect(maskAt(mask, 2, 0, 2)).toBe(1);
    expect(maskAt(mask, 2, 1, 1)).toBe(0);
  });
});
