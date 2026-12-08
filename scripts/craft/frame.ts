/**
 * The frame look-at-square.ts paints: a canvas's state (transform, paints,
 * alpha, line, text and clip), its path, and the pixels the square's fills and
 * strokes land on. Shadows, filters, dashes, images and blend modes are left
 * out: the frame is for seeing a drawing's shapes and colours, not every effect.
 */
import { coverageOf, maskAt, type FillRule, type Mask } from './coverage.ts';
import { IDENTITY, multiply, Outline, type Matrix, type Point } from './outline.ts';
import { colourAt, type Paint } from './paint.ts';
import { strokeOf, type LineCap, type LineJoin } from './stroke.ts';

/** What `save` keeps and `restore` brings back. */
export interface FrameState {
  matrix: Matrix;
  fill: Paint;
  stroke: Paint;
  alpha: number;
  lineWidth: number;
  lineCap: LineCap;
  lineJoin: LineJoin;
  miterLimit: number;
  font: string;
  textAlign: string;
  textBaseline: string;
  clip: Mask | undefined;
}

const BLACK: Paint = [0, 0, 0, 1];

/** A frame of `width` by `height` pixels, transparent to begin with. */
export class Frame {
  /** Red, green, blue and alpha from 0 to 1 for every pixel, the colours already times alpha. */
  readonly pixels: Float32Array;
  state: FrameState = {
    matrix: IDENTITY,
    fill: BLACK,
    stroke: BLACK,
    alpha: 1,
    lineWidth: 1,
    // Stryker disable next-line StringLiteral: an unknown cap is drawn butt, as this one is
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    // Stryker disable next-line StringLiteral: a font with no size is read as ten pixels, as this one is
    font: '10px sans-serif',
    // Stryker disable next-line StringLiteral: an unknown alignment starts at x, as this one does
    textAlign: 'start',
    // Stryker disable next-line StringLiteral: an unknown baseline stands on y, as this one does
    textBaseline: 'alphabetic',
    clip: undefined,
  };
  path: Outline = this.newPath();
  private readonly saved: FrameState[] = [];

  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Float32Array(width * height * 4);
  }

  save(): void {
    this.saved.push({ ...this.state });
  }

  restore(): void {
    this.state = this.saved.pop() ?? this.state;
  }

  /** Composes `m` onto the transform, as translate, scale, rotate and transform do. */
  transform(m: Matrix): void {
    this.state.matrix = multiply(this.state.matrix, m);
  }

  beginPath(): void {
    this.path = this.newPath();
  }

  fill(rule: FillRule = 'nonzero'): void {
    this.paint(coverageOf(this.polygons(), this.width, this.height, rule), this.state.fill);
  }

  stroke(): void {
    const [a, b, c, d] = this.state.matrix;
    const half = (this.state.lineWidth / 2) * Math.sqrt(Math.abs(a * d - b * c));
    const { lineCap: cap, lineJoin: join, miterLimit } = this.state;
    const polygons = strokeOf(this.path.subpaths, half, { cap, join, miterLimit });
    this.paint(coverageOf(polygons, this.width, this.height), this.state.stroke);
  }

  clip(rule: FillRule = 'nonzero'): void {
    const mask = coverageOf(this.polygons(), this.width, this.height, rule);
    const outer = this.state.clip;
    if (outer)
      mask.cover.forEach((cover, at) => {
        const x = at % this.width;
        mask.cover[at] = cover * maskAt(outer, this.width, x, mask.top + (at - x) / this.width);
      });
    this.state.clip = mask;
  }

  /** Clears what a rectangle covers back to transparent. */
  clearRect(x: number, y: number, width: number, height: number): void {
    const mask = this.rectMask(x, y, width, height);
    this.eachPixel(mask, (at, cover) => {
      const pixel = this.pixels.subarray(at, at + 4);
      pixel.set(pixel.map((channel) => channel * (1 - cover)));
    });
  }

  /** Fills a rectangle with `paint` without touching the path, as fillRect and strokeRect's outline do. */
  fillRect(x: number, y: number, width: number, height: number, paint = this.state.fill): void {
    this.paint(this.rectMask(x, y, width, height), paint);
  }

  private newPath(): Outline {
    return new Outline(() => this.state.matrix);
  }

  private polygons(): Point[][] {
    return this.path.subpaths.map((subpath) => subpath.points);
  }

  private rectMask(x: number, y: number, width: number, height: number): Mask {
    const outline = new Outline(() => this.state.matrix);
    outline.rect(x, y, width, height);
    return coverageOf(
      outline.subpaths.map((subpath) => subpath.points),
      this.width,
      this.height,
    );
  }

  /** Visits each pixel a mask covers, inside the clip, with how much of it is covered. */
  private eachPixel(mask: Mask, visit: (at: number, cover: number) => void): void {
    const clip = this.state.clip;
    // Stryker disable next-line EqualityOperator: the row past a mask's last covers nothing
    for (let y = mask.top; y < mask.bottom; y++)
      for (let x = 0; x < this.width; x++) {
        const cover =
          Math.min(1, maskAt(mask, this.width, x, y)) * (clip ? maskAt(clip, this.width, x, y) : 1);
        // Stryker disable next-line ConditionalExpression,EqualityOperator: a pixel with no cover is left as it is either way; skipping it is for speed
        if (cover > 0) visit((y * this.width + x) * 4, cover);
      }
  }

  /** Lays `paint` over the pixels a mask covers, at the frame's alpha, over what is there. */
  private paint(mask: Mask, paint: Paint): void {
    this.eachPixel(mask, (at, cover) => {
      const pixel = at / 4;
      const x = (pixel % this.width) + 0.5;
      const y = Math.floor(pixel / this.width) + 0.5;
      const [r, g, b, a] = colourAt(paint, x, y);
      const alpha = a * cover * this.state.alpha;
      const keep = 1 - alpha;
      const [red = 0, green = 0, blue = 0, opacity = 0] = this.pixels.subarray(at, at + 4);
      this.pixels.set(
        [
          (r / 255) * alpha + red * keep,
          (g / 255) * alpha + green * keep,
          (b / 255) * alpha + blue * keep,
          alpha + opacity * keep,
        ],
        at,
      );
    });
  }
}

/** The frame's pixels as bytes a PNG holds: red, green, blue and alpha, the colours no longer times alpha. */
export function bytesOf(frame: Frame): Uint8Array {
  const bytes = new Uint8Array(frame.pixels.length);
  for (let at = 0; at < bytes.length; at += 4) {
    const [red = 0, green = 0, blue = 0, alpha = 0] = frame.pixels.subarray(at, at + 4);
    const unmix = (channel: number) => Math.round(alpha ? (channel / alpha) * 255 : 0);
    bytes.set([unmix(red), unmix(green), unmix(blue), Math.round(alpha * 255)], at);
  }
  return bytes;
}
