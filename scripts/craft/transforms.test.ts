import { describe, expect, it } from 'vitest';
import { matrixOf, moved, transforms } from './transforms';

describe('matrixOf', () => {
  it('reads six numbers, an object of them or nothing, as setTransform does', () => {
    expect(matrixOf([2, 0, 0, 2, 1, 1])).toEqual([2, 0, 0, 2, 1, 1]);
    expect(matrixOf([])).toEqual([1, 0, 0, 1, 0, 0]);
    expect(matrixOf([{ a: 2, d: 3 }])).toEqual([2, 0, 0, 3, 0, 0]);
    expect(matrixOf([{ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 }])).toEqual([1, 2, 3, 4, 5, 6]);
    expect(matrixOf([{ a: 'two' }])).toEqual([1, 0, 0, 1, 0, 0]);
    expect(matrixOf(['two'])).toEqual([1, 0, 0, 1, 0, 0]);
  });
});

describe('moved', () => {
  const shifted = [1, 0, 0, 1, 1, 1] as const;

  it('composes translate, scale, rotate and transform onto the transform', () => {
    expect(moved([...shifted], 'translate', [2, 3])).toEqual([1, 0, 0, 1, 3, 4]);
    expect(moved([...shifted], 'translate', ['2', 3])).toEqual([1, 0, 0, 1, 3, 4]);
    expect(moved([...shifted], 'scale', [2, 3])).toEqual([2, 0, 0, 3, 1, 1]);
    expect(moved([...shifted], 'rotate', [Math.PI]).map((n) => Math.round(n) + 0)).toEqual([
      -1, 0, 0, -1, 1, 1,
    ]);
    expect(moved([...shifted], 'transform', [1, 0, 0, 1, 1, 0])).toEqual([1, 0, 0, 1, 2, 1]);
  });

  it('replaces it with setTransform and resetTransform', () => {
    expect(moved([...shifted], 'setTransform', [2, 0, 0, 2, 0, 0])).toEqual([2, 0, 0, 2, 0, 0]);
    expect(moved([...shifted], 'resetTransform', [])).toEqual([1, 0, 0, 1, 0, 0]);
  });

  it('keeps it through a call with a number that is not finite', () => {
    for (const [name, args] of [
      ['translate', [Infinity, 0]],
      ['scale', [1, NaN]],
      ['rotate', [-Infinity]],
      ['transform', [1, 0, 0, 1, 0, NaN]],
      ['setTransform', [1, 0, 0, 1, Infinity, 0]],
      ['setTransform', [{ e: NaN }]],
      ['translate', ['two', 1]],
    ] as const)
      expect(moved([...shifted], name, [...args])).toEqual(shifted);
  });

  it('keeps it through a call that does not transform', () => {
    expect(moved([...shifted], 'fillRect', [2, 0, 0, 2, 0, 0])).toEqual(shifted);
    expect(['rotate', 'setTransform', 'resetTransform', 'fillRect'].map(transforms)).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
});
