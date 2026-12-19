/**
 * How much of each pixel a filled shape covers, for look-at-square.ts: each
 * row is sampled on a few lines across it and each line's spans are added
 * with their exact ends, so edges come out smooth rather than jagged.
 */
import type { Point } from './outline.ts';

/** A canvas's fill rule. */
export type FillRule = 'nonzero' | 'evenodd';

/** How much a shape covers each pixel of the rows from `top` to before `bottom`, from 0 to 1. */
export interface Mask {
  top: number;
  bottom: number;
  cover: Float32Array;
}

/** Sample lines a pixel row is read on. */
const SAMPLES = 4;

interface Edge {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  winding: 1 | -1;
}

/** A polygon's edges, each pointing down the frame, with which way it went; flat ones cross nothing. */
function edgesOf(polygon: readonly Point[]): Edge[] {
  const edges: Edge[] = [];
  // The last point joins back to the first, so a polygon needn't repeat its start.
  // Stryker disable next-line ArrayDeclaration: only an empty polygon has no last point, and its loop never runs
  let [x0, y0] = polygon.at(-1) ?? [0, 0];
  for (const [x1, y1] of polygon) {
    // Stryker disable next-line EqualityOperator: a flat edge crosses no sample line, whichever list it is in
    if (y0 < y1) edges.push({ x0, y0, x1, y1, winding: 1 });
    // Stryker disable next-line ConditionalExpression,EqualityOperator: as above, a flat edge crosses nothing
    else if (y1 < y0) edges.push({ x0: x1, y0: y1, x1: x0, y1: y0, winding: -1 });
    [x0, y0] = [x1, y1];
  }
  return edges;
}

/** Adds `weight` across a row from `from` to `to`, sharing it out at the two ends by how much they cover. */
export function addSpan(row: Float32Array, from: number, to: number, weight: number): void {
  const [start, end] = [Math.max(0, from), Math.min(row.length, to)];
  // Stryker disable next-line EqualityOperator: an empty span adds nothing whether it returns here or not
  if (end <= start) return;
  const [first, last] = [Math.floor(start), Math.floor(end)];
  // A span ending on the row's last edge adds nothing past it: a typed array
  // ignores a write beyond its end, and reads it as missing.
  const add = (x: number, share: number) => {
    row[x] = (row[x] ?? 0) + share * weight;
  };
  if (first === last) {
    add(first, end - start);
    return;
  }
  add(first, first + 1 - start);
  for (let x = first + 1; x < last; x++) add(x, 1);
  add(last, end - last);
}

const isInside = (winding: number, rule: FillRule) =>
  rule === 'nonzero' ? winding !== 0 : winding % 2 !== 0;

/** What a set of polygons covers of a frame `width` by `height` pixels, under a fill rule. */
export function coverageOf(
  polygons: readonly (readonly Point[])[],
  width: number,
  height: number,
  rule: FillRule = 'nonzero',
): Mask {
  const edges = polygons.flatMap(edgesOf);
  const top = Math.max(0, Math.floor(Math.min(height, ...edges.map((edge) => edge.y0))));
  const bottom = Math.min(height, Math.ceil(Math.max(0, ...edges.map((edge) => edge.y1))));
  const cover = new Float32Array(width * Math.max(0, bottom - top));
  // Stryker disable next-line EqualityOperator: the row past the last is an empty view, so nothing is added to it
  for (let y = top; y < bottom; y++) {
    const row = cover.subarray((y - top) * width, (y - top + 1) * width);
    for (let sample = 0; sample < SAMPLES; sample++) {
      const line = y + (sample + 0.5) / SAMPLES;
      const crossings = edges
        .filter((edge) => edge.y0 <= line && line < edge.y1)
        .map((edge) => ({
          x: edge.x0 + ((line - edge.y0) * (edge.x1 - edge.x0)) / (edge.y1 - edge.y0),
          winding: edge.winding,
        }))
        .sort((one, other) => one.x - other.x);
      let winding = 0;
      let from = 0;
      for (const crossing of crossings) {
        const wasInside = isInside(winding, rule);
        // Stryker disable next-line AssignmentOperator: both rules ask only whether the count is nought or odd, either sign
        winding += crossing.winding;
        if (!wasInside && isInside(winding, rule)) from = crossing.x;
        else if (wasInside && !isInside(winding, rule)) addSpan(row, from, crossing.x, 1 / SAMPLES);
      }
    }
  }
  return { top, bottom: Math.max(top, bottom), cover };
}

/** How much a mask covers the pixel at `x`, `y`: none above or below its rows, which it doesn't hold. */
export const maskAt = (mask: Mask, width: number, x: number, y: number): number =>
  mask.cover[(y - mask.top) * width + x] ?? 0;
