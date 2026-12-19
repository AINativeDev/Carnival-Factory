/**
 * A stroked line as the polygons that fill it, for look-at-square.ts: a band
 * along every edge, every corner joined and its ends capped as the square
 * asked. Every polygon turns the same way, so filled together under the
 * nonzero rule they add up to one line, with no holes where they overlap.
 */
import type { Point, Subpath } from './outline.ts';

/** How a canvas ends an open line. */
export type LineCap = 'butt' | 'round' | 'square';

/** How a canvas fills the outside of a corner. */
export type LineJoin = 'miter' | 'round' | 'bevel';

/** How a stroke's ends and corners are drawn. */
export interface LineStyle {
  cap: LineCap;
  join: LineJoin;
  /** How far a mitred corner's point may reach, in line widths, before it is bevelled instead. */
  miterLimit: number;
}

/** Edges a corner's disc is drawn with. */
const DISC_EDGES = 16;

/** Twice a polygon's area, positive when it turns clockwise on the frame. */
const signedArea = (polygon: readonly Point[]) =>
  polygon.reduce((sum, [nextX, nextY], at) => {
    // Stryker disable next-line ArrayDeclaration: a slice of a polygon being reduced always has a first point
    const [[x, y] = [0, 0]] = polygon.slice(at - 1);
    return sum + x * nextY - nextX * y;
  }, 0);

/** The polygon turned clockwise, whichever way it was drawn. */
export const clockwise = (polygon: Point[]): Point[] =>
  // Stryker disable next-line EqualityOperator: a polygon with no area fills nothing, either way round
  signedArea(polygon) < 0 ? [...polygon].reverse() : polygon;

/** A disc of `radius` round a point. */
export const disc = ([x, y]: Point, radius: number): Point[] =>
  Array.from({ length: DISC_EDGES }, (_, at) => {
    const angle = (at / DISC_EDGES) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as Point;
  });

const unit = (from: Point, to: Point): Point => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
};

/**
 * What fills the gap the bands either side of `corner` leave on its outside:
 * a disc, a bevel across it or a mitred point, or nothing where the line goes
 * straight on or straight back.
 */
function join(before: Point, corner: Point, after: Point, half: number, line: LineStyle) {
  const [[ux, uy], [vx, vy]] = [unit(before, corner), unit(corner, after)];
  const turn = ux * vy - uy * vx;
  if (!turn) return undefined;
  if (line.join === 'round') return disc(corner, half);
  // The outside of the corner is the side the line turns away from.
  const side = turn > 0 ? -half : half;
  const [x, y] = corner;
  const inward: Point = [x - uy * side, y + ux * side];
  const outward: Point = [x - vy * side, y + vx * side];
  const along = 1 + (-uy * -vy + ux * vx);
  // A mitre reaches 1 / cos(half the turn) line widths: sqrt(2 / along).
  if (line.join === 'bevel' || 2 / along > line.miterLimit ** 2) return [corner, inward, outward];
  const tip: Point = [x + ((-uy - vy) * side) / along, y + ((ux + vx) * side) / along];
  return [corner, inward, tip, outward];
}

/** The band `half` either side of the edge from `start` to `end`, reaching `past` beyond each end. */
function band(start: Point, end: Point, half: number, past: [number, number]): Point[] {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const [ux, uy] = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
  const [a, b] = [
    [start[0] - ux * past[0], start[1] - uy * past[0]],
    [end[0] + ux * past[1], end[1] + uy * past[1]],
  ] as const;
  return clockwise([
    [a[0] - uy * half, a[1] + ux * half],
    [b[0] - uy * half, b[1] + ux * half],
    [b[0] + uy * half, b[1] - ux * half],
    [a[0] + uy * half, a[1] - ux * half],
  ]);
}

/** The polygons a stroke `half` a line width either side of each subpath fills. */
export function strokeOf(subpaths: readonly Subpath[], half: number, line: LineStyle): Point[][] {
  const { cap } = line;
  const polygons: Point[][] = [];
  for (const { points, closed } of subpaths) {
    // Each point once, however many times in a row the path gave it.
    const corners: Point[] = [];
    for (const point of points) {
      const last = corners.at(-1);
      if (!last || last[0] !== point[0] || last[1] !== point[1]) corners.push(point);
    }
    if (corners.length < 2) continue;
    const ring = closed ? [...corners, ...corners.slice(0, 1)] : corners;
    const edges = ring.length - 1;
    const squared = !closed && cap === 'square' ? half : 0;
    ring.slice(1).forEach((end, at) => {
      const [start = end] = ring.slice(at);
      polygons.push(
        band(start, end, half, [at === 0 ? squared : 0, at === edges - 1 ? squared : 0]),
      );
    });
    corners.forEach((corner, at) => {
      // A closed line's neighbours wrap round from its last corner to its first.
      const [before = corner] = corners.slice(at - 1);
      const [after = corner] = corners.slice((at + 1) % corners.length);
      const end = !closed && (at === 0 || at === corners.length - 1);
      const filled = end
        ? cap === 'round' && disc(corner, half)
        : join(before, corner, after, half, line);
      if (filled) polygons.push(clockwise(filled));
    });
  }
  return polygons;
}
