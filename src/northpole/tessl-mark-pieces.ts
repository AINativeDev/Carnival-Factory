/**
 * The Tessl mark's six pieces, for the snow globe's play (issue #337): each
 * click loosens them a little and they rattle, and the burst throws them
 * apart from the mark's middle, spinning, before they snap back into the
 * logo. Each piece is its own run of the mark's path, with its middle from
 * its points. Plain functions, so a test can check where each piece is.
 */
import { MARK_PATH, type MarkStep } from './tessl-mark-path';
import type { Tile } from './world';

/** One piece of the mark: its steps and its middle, in the logo's units. */
export interface MarkPiece {
  steps: MarkStep[];
  mid: Tile;
}

/** Where a step ends, the point it leaves the pen at, if it has one. */
function endOf(step: MarkStep): Tile | undefined {
  if (step[0] === 'closePath') return undefined;
  if (step[0] === 'bezierCurveTo') return { x: step[5], y: step[6] };
  return { x: step[1], y: step[2] };
}

/** Splits the path at each `moveTo`. The tiny notch inside the L piece is left out, as tessl.io's own pieces leave it. */
function piecesOf(path: MarkStep[]): MarkPiece[] {
  const runs: MarkStep[][] = [];
  for (const step of path) {
    if (step[0] === 'moveTo') runs.push([]);
    runs.at(-1)?.push(step);
  }
  return runs
    .filter((steps) => steps.length > 5)
    .map((steps) => {
      const points = steps.map(endOf).filter((point) => point !== undefined);
      const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
      const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
      return { steps, mid: { x, y } };
    });
}

export const MARK_PIECES = piecesOf(MARK_PATH);

/** The point the pieces fly out from, in the logo's units. */
export const BURST_FROM: Tile = { x: 12.45, y: 14 };

/**
 * Where piece `n` is moved to and how far it is turned, at how far `apart`
 * the burst has thrown them (0 to 1) and how `wound` up the globe is (its
 * clicks): out from the middle, rattling, and turning alternately each way.
 */
export function pieceShift(
  piece: MarkPiece,
  n: number,
  apart: number,
  wound: number,
  time: number,
) {
  const out = apart * 1.5 + wound * 0.05;
  const rattle = wound * 0.22 * Math.sin(time / 30 + n * 2.1);
  return {
    x: (piece.mid.x - BURST_FROM.x) * out + rattle,
    y: (piece.mid.y - BURST_FROM.y) * out - rattle,
    turn: apart * (n % 2 ? 1.3 : -1.3) + rattle * 0.08,
  };
}
