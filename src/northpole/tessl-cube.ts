/**
 * The Tessl mark as a cube, turning slowly on The Factory's roof like a lit
 * sign on a company's building (issue #337). It is drawn as the faces in view,
 * each a quadrilateral projected from the cube's turn in true isometric, as the
 * logo is, with its pieces as rounded polygons and the grooves between them in
 * deep shadow. The turn and where each face lands are plain functions, so a
 * test can check them without a canvas.
 */
import { theme } from './theme';
import type { Tile } from './world';

const { colors } = theme;

/** Half the cube's side, in world pixels: twice the cog it replaced, so it reads with the whole island in view. */
export const CUBE_HALF = 22;

/** How far the cube has turned at `time`, in radians: one slow turn every 12 seconds, as the cog did. */
export const cubeTurn = (time: number) => ((time / 12_000) % 1) * Math.PI * 2;

/** A point on the cube, from its middle: `x` and `y` across the ground, `z` up. */
interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** One face in view: its corners on screen, and how far it faces right, from -1 (left) to 1 (right). */
export interface CubeFace {
  corners: Quad<Tile>;
  facing: number;
  pieces: Quad<Tile>[];
}

/** Four of a thing, in order round a face or a piece. */
type Quad<T> = [T, T, T, T];

/** Each of a quad's four, mapped. */
const mapQuad = <T, U>([a, b, c, d]: Quad<T>, each: (one: T) => U): Quad<U> => [
  each(a),
  each(b),
  each(c),
  each(d),
];

const COS30 = Math.cos(Math.PI / 6);

/** Where a point of the turned cube lands on screen, from the cube's middle, in true isometric. */
export function project(point: Point3, turn: number): Tile {
  const x = point.x * Math.cos(turn) - point.y * Math.sin(turn);
  const y = point.x * Math.sin(turn) + point.y * Math.cos(turn);
  return { x: (x - y) * COS30 * CUBE_HALF, y: ((x + y) / 2 - point.z) * CUBE_HALF };
}

/** A face's cells as [u from, u to, v from, v to] across a 2 by 2 grid: one bar and two squares. */
type Cell = [number, number, number, number];

/** The left face's pieces at rest: the bar the column along its front edge, squares on the back column. */
const SIDE: Cell[] = [
  [0.5, 1, 0, 1],
  [0, 0.5, 0, 0.5],
  [0, 0.5, 0.5, 1],
];

/** The top's pieces, across x and y: the bar along the left face's edge, squares at the back and right corners. */
const TOP: Cell[] = [
  [0, 1, 0.5, 1],
  [0, 0.5, 0, 0.5],
  [0.5, 1, 0, 0.5],
];

/** The gap a groove leaves round each piece, as a share of the face. */
const GROOVE = 0.05;

/** A cell's corners, shrunk by the groove, each turned a quarter `quarters` times about the face's middle. */
function cellCorners([u0, u1, v0, v1]: Cell, quarters: number): Quad<[number, number]> {
  const g = GROOVE / 2;
  const square: Quad<[number, number]> = [
    [u0 + g, v1 - g],
    [u1 - g, v1 - g],
    [u1 - g, v0 + g],
    [u0 + g, v0 + g],
  ];
  return mapQuad(square, ([u, v]) => {
    let [du, dv] = [u - 0.5, v - 0.5];
    for (let n = 0; n < quarters; n++) [du, dv] = [-dv, du];
    return [du + 0.5, dv + 0.5];
  });
}

/**
 * The faces in view at `turn`, sides first and the top last, so the top is
 * painted over their edges. Each side carries the left face's pattern turned a
 * quarter more than the one before it, so the bars wind round like a pinwheel.
 */
export function cubeFaces(turn: number): CubeFace[] {
  const at = (point: Point3) => project(point, turn);
  const faces: CubeFace[] = [];
  const normals = [
    { x: 0, y: 1 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: -1, y: 0 },
  ];
  normals.forEach((n, k) => {
    const nx = n.x * Math.cos(turn) - n.y * Math.sin(turn);
    const ny = n.x * Math.sin(turn) + n.y * Math.cos(turn);
    // A side faces us when it points down the screen, towards +x and +y.
    if (nx + ny <= 1e-6) return;
    const t = { x: n.y, y: -n.x };
    const point = (u: number, v: number) =>
      at({ x: n.x + t.x * (2 * u - 1), y: n.y + t.y * (2 * u - 1), z: 2 * v - 1 });
    faces.push({
      corners: [point(0, 1), point(1, 1), point(1, 0), point(0, 0)],
      facing: (nx - ny) / Math.SQRT2,
      pieces: SIDE.map((cell) => mapQuad(cellCorners(cell, k), ([u, v]) => point(u, v))),
    });
  });
  const top = (u: number, v: number) => at({ x: 2 * u - 1, y: 2 * v - 1, z: 1 });
  faces.push({
    corners: [top(0, 0), top(1, 0), top(1, 1), top(0, 1)],
    facing: 0,
    pieces: TOP.map((cell) => mapQuad(cellCorners(cell, 0), ([u, v]) => top(u, v))),
  });
  return faces;
}

/** Traces a quadrilateral with its corners rounded by `radius`, the way the mark's pieces are. */
function rounded(ctx: CanvasRenderingContext2D, [a, b, c, d]: Quad<Tile>, radius: number) {
  const mid = (from: Tile, to: Tile) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  const start = mid(d, a);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (const [corner, next] of [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
  ] as const) {
    const to = mid(corner, next);
    ctx.arcTo(corner.x, corner.y, to.x, to.y, radius);
  }
  ctx.closePath();
}

/** Paints one face: the deep groove colour under it, then its pieces, lit from the upper left. */
function paintFace(ctx: CanvasRenderingContext2D, face: CubeFace, top: boolean) {
  ctx.fillStyle = colors.tesslDeep;
  rounded(ctx, face.corners, 3);
  ctx.fill();
  for (const piece of face.pieces) {
    rounded(ctx, piece, 2.5);
    ctx.fillStyle = top ? colors.tessl : colors.tesslSide;
    ctx.fill();
    if (top) continue;
    // A side turning right of us falls into the shade, as every wall on the map does.
    ctx.globalAlpha = Math.max(0, Math.min(1, 0.5 + face.facing / 2)) * 0.7;
    ctx.fillStyle = colors.tesslShade;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** The cube on its post over the roof at (`x`, `roof`), with a soft green glow behind it against the dusk sky. */
export function drawTesslCube(
  ctx: CanvasRenderingContext2D,
  x: number,
  roof: number,
  time: number,
) {
  const y = roof - CUBE_HALF * 2.7 + Math.sin(time / 900) * 1.5;
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 2, y + CUBE_HALF * 1.5, 4, roof - y - CUBE_HALF * 1.5);
  ctx.fillStyle = colors.tessl;
  for (const r of [2.6, 2, 1.5]) {
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(x, y, CUBE_HALF * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  const faces = cubeFaces(cubeTurn(time));
  faces.forEach((face, n) => {
    paintFace(ctx, face, n === faces.length - 1);
  });
  ctx.restore();
}
