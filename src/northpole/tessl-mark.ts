/**
 * The Tessl mark, standing still inside The Factory's snow globe (issue #337),
 * lit as the cube it is: a hexagon of deep green behind its pieces, so the
 * gaps between them read as grooves, then the mark filled three times, each
 * clipped to one face of the cube, the three meeting at the mark's middle.
 */
import { MARK_PATH, MARK_SIZE, type MarkStep } from './tessl-mark-path';
import { MARK_PIECES, pieceShift } from './tessl-mark-pieces';
import { theme } from './theme';
import type { Tile } from './world';

const { colors } = theme;

/** Where the cube's three faces meet, in the logo's units. */
export const MARK_MIDDLE: Tile = { x: 12.45, y: 14.38 };

/** The hexagon round the mark, its corners clockwise from the top, in the logo's units. */
const { w, h } = MARK_SIZE;
const HEXAGON = {
  top: { x: w / 2, y: 0 },
  upperRight: { x: w, y: h / 4 },
  lowerRight: { x: w, y: (h * 3) / 4 },
  bottom: { x: w / 2, y: h },
  lowerLeft: { x: 0, y: (h * 3) / 4 },
  upperLeft: { x: 0, y: h / 4 },
};

/** The cube's faces, each the corners it is clipped to and the green it is lit in, from the upper left. */
export const MARK_FACES: { corners: Tile[]; color: string }[] = [
  {
    corners: [HEXAGON.top, HEXAGON.upperRight, MARK_MIDDLE, HEXAGON.upperLeft],
    color: colors.tessl,
  },
  {
    corners: [HEXAGON.upperLeft, MARK_MIDDLE, HEXAGON.bottom, HEXAGON.lowerLeft],
    color: colors.tesslSide,
  },
  {
    corners: [HEXAGON.upperRight, HEXAGON.lowerRight, HEXAGON.bottom, MARK_MIDDLE],
    color: colors.tesslShade,
  },
];

/** Traces a polygon, `inset` of the way in towards the mark's middle. */
function polygon(ctx: CanvasRenderingContext2D, points: Tile[], inset = 0) {
  ctx.beginPath();
  points.forEach((point, n) => {
    const x = point.x + (MARK_MIDDLE.x - point.x) * inset;
    const y = point.y + (MARK_MIDDLE.y - point.y) * inset;
    if (n === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

/** Traces the mark's own path, piece by piece, or one piece's `steps`. */
export function traceMark(ctx: CanvasRenderingContext2D, steps: MarkStep[] = MARK_PATH) {
  ctx.beginPath();
  for (const step of steps) {
    if (step[0] === 'moveTo') ctx.moveTo(step[1], step[2]);
    else if (step[0] === 'lineTo') ctx.lineTo(step[1], step[2]);
    else if (step[0] === 'bezierCurveTo')
      ctx.bezierCurveTo(step[1], step[2], step[3], step[4], step[5], step[6]);
    else ctx.closePath();
  }
}

/** How loose the pieces are: how far `apart` the burst has thrown them, how `wound` up the globe is, and the time they rattle by. */
export interface Loose {
  apart: number;
  wound: number;
  time: number;
}

/** Fills `steps` three times, each clipped to one face of the cube and lit in its green. */
function litFaces(ctx: CanvasRenderingContext2D, steps: MarkStep[]) {
  for (const face of MARK_FACES) {
    ctx.save();
    polygon(ctx, face.corners);
    ctx.clip();
    ctx.fillStyle = face.color;
    traceMark(ctx, steps);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws the mark `width` wide with its middle at (`x`, `y`). Loose, each
 * piece is drawn on its own where the play has moved it, and the grooves
 * fade as the pieces fly apart; at rest, it is the whole logo, exactly.
 */
export function drawTesslMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  loose: Loose = { apart: 0, wound: 0, time: 0 },
) {
  const scale = width / w;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-MARK_MIDDLE.x, -MARK_MIDDLE.y);
  // The grooves, held a little inside the mark's rounded corners so no sharp corner shows past them.
  ctx.fillStyle = colors.tesslDeep;
  // As the pieces fly apart, the grooves between them fade.
  const fading = loose.apart > 0;
  if (fading) ctx.globalAlpha = 1 - loose.apart;
  polygon(ctx, Object.values(HEXAGON), 0.04);
  ctx.fill();
  if (fading) ctx.globalAlpha = 1;
  if (loose.apart === 0 && loose.wound === 0) litFaces(ctx, MARK_PATH);
  else
    MARK_PIECES.forEach((piece, n) => {
      const shift = pieceShift(piece, n, loose.apart, loose.wound, loose.time);
      ctx.save();
      ctx.translate(piece.mid.x + shift.x, piece.mid.y + shift.y);
      ctx.rotate(shift.turn);
      ctx.translate(-piece.mid.x, -piece.mid.y);
      litFaces(ctx, piece.steps);
      ctx.restore();
    });
  ctx.restore();
}
