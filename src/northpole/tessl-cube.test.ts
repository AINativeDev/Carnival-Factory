import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import { CUBE_HALF, cubeFaces, cubeTurn, drawTesslCube, project } from './tessl-cube';
import { theme } from './theme';

const { colors } = theme;
const near = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x);
  expect(a.y).toBeCloseTo(b.y);
};
const H = CUBE_HALF;
/** The `n`th of a list, failing the test when it's missing. */
const nth = <T>(list: T[], n: number): T => {
  const found = list.at(n);
  if (found === undefined) throw new Error(`nothing at ${String(n)}`);
  return found;
};
const C = Math.cos(Math.PI / 6);

describe('the Tessl cube', () => {
  it('turns once every twelve seconds, calmly, as the cog did', () => {
    expect(cubeTurn(0)).toBe(0);
    expect(cubeTurn(3_000)).toBeCloseTo(Math.PI / 2);
    expect(cubeTurn(12_000)).toBeCloseTo(0);
  });

  it('stands in true isometric at rest, as the logo does', () => {
    near(project({ x: 1, y: 1, z: 1 }, 0), { x: 0, y: 0 });
    near(project({ x: 1, y: -1, z: 0 }, 0), { x: 2 * C * H, y: 0 });
    near(project({ x: -1, y: -1, z: 1 }, 0), { x: 0, y: -2 * H });
    near(project({ x: 1, y: 1, z: -1 }, 0), { x: 0, y: 2 * H });
  });

  it('shows its top and two sides at rest: the lit left and the shaded right', () => {
    const faces = cubeFaces(0);
    expect(faces).toHaveLength(3);
    const [left, right, top] = [nth(faces, 0), nth(faces, 1), nth(faces, 2)];
    expect(left.facing).toBeCloseTo(-Math.SQRT1_2);
    expect(right.facing).toBeCloseTo(Math.SQRT1_2);
    expect(top.facing).toBe(0);
    // The left face runs from the cube's left corner to its front edge.
    near(nth(left.corners, 0), { x: -2 * C * H, y: -H });
    near(nth(left.corners, 1), { x: 0, y: 0 });
    near(nth(right.corners, 2), { x: 2 * C * H, y: H });
  });

  it('cuts each face into a bar and two squares, winding round like a pinwheel', () => {
    const faces = cubeFaces(0);
    const [left, right, top] = [nth(faces, 0), nth(faces, 1), nth(faces, 2)];
    const width = (piece: { x: number; y: number }[]) => {
      const xs = piece.map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    // The left face's bar is the column on its front edge, upright and narrow.
    expect(width(nth(left.pieces, 0))).toBeCloseTo(width(nth(left.pieces, 1)));
    expect(Math.min(...nth(left.pieces, 0).map((p) => p.x))).toBeGreaterThan(-C * H);
    // The right face's bar is the row along its top edge, as wide as the face.
    expect(width(nth(right.pieces, 0))).toBeGreaterThan(1.8 * width(nth(right.pieces, 1)));
    expect(Math.max(...nth(right.pieces, 0).map((p) => p.y))).toBeLessThan(H);
    // The top's bar runs along its edge with the left face.
    expect(top.pieces).toHaveLength(3);
    expect(Math.min(...nth(top.pieces, 0).map((p) => p.x))).toBeLessThan(-1.5 * C * H);
  });

  it('shows one side face on at an eighth of a turn, and the next pair a quarter on', () => {
    expect(cubeFaces(Math.PI / 4)).toHaveLength(2);
    const quarter = cubeFaces(Math.PI / 2);
    expect(quarter).toHaveLength(3);
    near(nth(nth(quarter, 0).corners, 1), { x: 0, y: 0 });
  });

  it('draws in Tessl green, glowing, with grooves in the deep green', () => {
    const calls = drawingOf((ctx) => {
      drawTesslCube(ctx, 0, 0, 1_000);
    });
    const fills = calls.filter(([name]) => name === '=fillStyle').map(([, colour]) => colour);
    for (const colour of [colors.tessl, colors.tesslSide, colors.tesslShade, colors.tesslDeep])
      expect(fills).toContain(colour);
    expect(calls.filter(([name]) => name === 'arcTo').length).toBeGreaterThan(20);
  });
});
