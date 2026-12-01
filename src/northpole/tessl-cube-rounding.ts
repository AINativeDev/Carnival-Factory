/**
 * Rounding the Tessl cube's faces and pieces (issue #337) without letting a
 * thin one overshoot: each corner's radius is held to what its sides allow.
 */
import type { Tile } from './world';

/**
 * The radius a corner can take without its arc running past the middle of
 * either side. `arcTo` touches each side `radius / tan(angle / 2)` from the
 * corner and extends the sides when that is further, so a sharp corner of a
 * thin face would otherwise throw a spike far beyond the cube.
 */
export function cornerRadius(prev: Tile, corner: Tile, next: Tile, radius: number) {
  const [ax, ay] = [prev.x - corner.x, prev.y - corner.y];
  const [bx, by] = [next.x - corner.x, next.y - corner.y];
  const angle = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
  const shorter = Math.min(Math.hypot(ax, ay), Math.hypot(bx, by));
  return Math.min(radius, (Math.tan(angle / 2) * shorter) / 2);
}

/** Traces a quadrilateral with its corners rounded by up to `radius`, the way the mark's pieces are. */
export function rounded(
  ctx: CanvasRenderingContext2D,
  [a, b, c, d]: [Tile, Tile, Tile, Tile],
  radius: number,
) {
  const mid = (from: Tile, to: Tile) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  const start = mid(d, a);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (const [prev, corner, next] of [
    [d, a, b],
    [a, b, c],
    [b, c, d],
    [c, d, a],
  ] as const) {
    const to = mid(corner, next);
    ctx.arcTo(corner.x, corner.y, to.x, to.y, cornerRadius(prev, corner, next, radius));
  }
  ctx.closePath();
}
