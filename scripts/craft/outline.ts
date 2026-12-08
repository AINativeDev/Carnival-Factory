/**
 * A canvas path as look-at-square.ts keeps it: every curve flattened into
 * straight edges in the frame's pixels as it is added, under the transform of
 * that moment, the way a browser's canvas applies it.
 */

/** An affine transform as a canvas keeps it: x' = a x + c y + e, y' = b x + d y + f. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/** A point in the frame's pixels. */
export type Point = readonly [number, number];

/** One run of a path from a moveTo, and whether it was closed back to its start. */
export interface Subpath {
  points: Point[];
  closed: boolean;
}

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** Straight edges a whole turn of an arc is drawn with; enough that a big circle looks round. */
const TURN_EDGES = 64;
/** Straight edges a curve is drawn with. */
const CURVE_EDGES = 16;
const TURN = Math.PI * 2;

/** `m` followed by `n` in the square's own units, as `ctx.transform` composes them. */
export function multiply(m: Matrix, n: Matrix): Matrix {
  const [a, b, c, d, e, f] = m;
  const [a2, b2, c2, d2, e2, f2] = n;
  return [
    a * a2 + c * b2,
    b * a2 + d * b2,
    a * c2 + c * d2,
    b * c2 + d * d2,
    a * e2 + c * f2 + e,
    b * e2 + d * f2 + f,
  ];
}

/** Where a transform takes a point. */
export const apply = (m: Matrix, x: number, y: number): Point => [
  m[0] * x + m[2] * y + m[4],
  m[1] * x + m[3] * y + m[5],
];

/** The transform that undoes `m`, or the identity when `m` squashes everything flat. */
export function invert(m: Matrix): Matrix {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c;
  if (!det) return IDENTITY;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

/** How far an arc turns from `start` to `end`, as a canvas measures it. */
export function sweepOf(start: number, end: number, anticlockwise: boolean): number {
  const turn = end - start;
  if (!anticlockwise && turn >= TURN) return TURN;
  if (anticlockwise && -turn >= TURN) return -TURN;
  const within = ((turn % TURN) + TURN) % TURN;
  return anticlockwise ? within - (within ? TURN : 0) : within;
}

/** A path being built, reading the transform each time a point is added. */
export class Outline {
  readonly subpaths: Subpath[] = [];
  private current: Subpath | undefined;

  private readonly transform: () => Matrix;

  constructor(transform: () => Matrix) {
    this.transform = transform;
  }

  /** The last point added, in the frame's pixels. */
  get last(): Point | undefined {
    return this.current?.points.at(-1);
  }

  moveTo(x: number, y: number): void {
    this.startAt(apply(this.transform(), x, y));
  }

  lineTo(x: number, y: number): void {
    this.toPoint(apply(this.transform(), x, y));
  }

  closePath(): void {
    const start = this.current?.points[0];
    if (!this.current || !start) return;
    this.current.closed = true;
    this.startAt(start);
  }

  rect(x: number, y: number, width: number, height: number): void {
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.closePath();
  }

  ellipse(
    ...[x, y, rx, ry, rotation, start, end, anticlockwise = false]: [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      boolean?,
    ]
  ): void {
    const sweep = sweepOf(start, end, anticlockwise);
    const edges = Math.max(1, Math.ceil((Math.abs(sweep) / TURN) * TURN_EDGES));
    const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
    for (let step = 0; step <= edges; step++) {
      const angle = start + (sweep * step) / edges;
      const [px, py] = [rx * Math.cos(angle), ry * Math.sin(angle)];
      this.lineTo(x + px * cos - py * sin, y + px * sin + py * cos);
    }
  }

  arc(x: number, y: number, radius: number, start: number, end: number, anticlockwise = false) {
    this.ellipse(x, y, radius, radius, 0, start, end, anticlockwise);
  }

  /** A quadratic or cubic curve from the last point through its controls, in the square's units. */
  curveTo(...controls: number[]): void {
    const m = this.transform();
    const ends: Point[] = [];
    for (let at = 0; at + 1 < controls.length; at += 2) {
      const [x = 0, y = 0] = controls.slice(at, at + 2);
      ends.push(apply(m, x, y));
    }
    const start = this.last ?? ends.at(0);
    if (!start) return;
    if (!this.last) this.startAt(start);
    const points = [start, ...ends];
    for (let step = 1; step <= CURVE_EDGES; step++)
      this.toPoint(pointOnCurve(points, step / CURVE_EDGES));
  }

  private startAt(point: Point): void {
    this.current = { points: [point], closed: false };
    this.subpaths.push(this.current);
  }

  private toPoint(point: Point): void {
    if (this.current) this.current.points.push(point);
    else this.startAt(point);
  }
}

/** The point `t` of the way along a Bézier curve, by de Casteljau's halving of its controls. */
export function pointOnCurve(points: readonly Point[], t: number): Point {
  let level = points;
  while (level.length > 1)
    level = level.slice(1).map((point, at) => {
      const [before = point] = level.slice(at);
      return [before[0] + (point[0] - before[0]) * t, before[1] + (point[1] - before[1]) * t];
    });
  return level[0] ?? [0, 0];
}
