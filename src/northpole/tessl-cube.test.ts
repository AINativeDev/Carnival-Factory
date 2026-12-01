import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import { CUBE_HALF, cubeFaces, cubeTurn, drawTesslCube, project } from './tessl-cube';
import { cornerRadius } from './tessl-cube-rounding';
import { theme } from './theme';
import type { Tile } from './world';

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

  it('drops a side as it turns edge-on, so no face is drawn only a few pixels wide', () => {
    const width = (face: { corners: { x: number }[] }) => {
      const xs = face.corners.map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    for (const turn of [Math.PI / 4 - 0.1, Math.PI / 4 - 0.05, Math.PI / 4 + 0.05]) {
      const faces = cubeFaces(turn);
      expect(faces).toHaveLength(2);
      for (const face of faces) expect(width(face)).toBeGreaterThan(4);
    }
    // Just before and after a quarter turn both sides are wide enough to show.
    for (const turn of [Math.PI / 2 - 0.1, Math.PI / 2 + 0.1]) {
      const faces = cubeFaces(turn);
      expect(faces).toHaveLength(3);
      for (const face of faces) expect(width(face)).toBeGreaterThan(4);
    }
  });

  it('rounds a corner no further than halfway along either of its sides', () => {
    const corner = { x: 0, y: 0 };
    // A right angle with long sides keeps the full radius.
    expect(cornerRadius({ x: 0, y: 10 }, corner, { x: 10, y: 0 }, 3)).toBe(3);
    // A short side holds the rounding to its middle.
    expect(cornerRadius({ x: 0, y: 2 }, corner, { x: 10, y: 0 }, 3)).toBeCloseTo(1);
    // A sliver's sharp corner gets almost none, so its arc can't overshoot.
    const sliver = cornerRadius({ x: 0.3, y: 10 }, corner, { x: 0, y: 10.5 }, 3);
    expect(sliver).toBeLessThan(0.2);
    expect(cornerRadius(corner, corner, { x: 10, y: 0 }, 3)).toBe(0);
  });

  it('keeps the rounding of every piece inside its corners all the way round', () => {
    const reach = (prev: Tile, at: Tile, next: Tile, r: number) => {
      const a = Math.atan2(prev.y - at.y, prev.x - at.x);
      const b = Math.atan2(next.y - at.y, next.x - at.x);
      const angle = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      return r / Math.tan(angle / 2);
    };
    const side = (p: Tile, q: Tile) => Math.hypot(p.x - q.x, p.y - q.y);
    for (let step = 0; step < 96; step++) {
      for (const face of cubeFaces((step / 96) * Math.PI * 2)) {
        for (const quad of [face.corners, ...face.pieces]) {
          quad.forEach((at, n) => {
            const prev = nth(quad, (n + 3) % 4);
            const next = nth(quad, (n + 1) % 4);
            const r = cornerRadius(prev, at, next, 3);
            const half = Math.min(side(prev, at), side(at, next)) / 2;
            expect(reach(prev, at, next, r)).toBeLessThanOrEqual(half + 1e-9);
          });
        }
      }
    }
  });
});
