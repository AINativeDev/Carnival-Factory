/**
 * Plays a square's recorded canvas calls (src/test-support/recording-canvas.ts)
 * onto a frame, for look-at-square.ts. Calls the frame leaves out, such as
 * shadows and images, are skipped.
 */
import type { CanvasCall } from '../../src/test-support/recording-canvas.ts';
import { keeps } from './canvas-settings.ts';
import { arcTo, roundRect } from './corners.ts';
import { drawText } from './lettering.ts';
import type { FillRule } from './coverage.ts';
import type { Frame } from './frame.ts';
import { invert } from './outline.ts';
import { addStop, colourOf, type Gradient, type Paint } from './paint.ts';
import { moved } from './transforms.ts';

const number = (value: unknown) => (typeof value === 'number' ? value : 0);
const rule = (value: unknown): FillRule => (value === 'evenodd' ? 'evenodd' : 'nonzero');

type Play = (frame: Frame, args: unknown[]) => void;
type Numbers = [number, number, number, number, number, number];

const numbers = (args: unknown[]) => args.map(number) as Numbers;

const PLAYS: Partial<Record<string, Play>> = {
  save: (frame) => {
    frame.save();
  },
  restore: (frame) => {
    frame.restore();
  },
  beginPath: (frame) => {
    frame.beginPath();
  },
  moveTo: (frame, args) => {
    frame.path.moveTo(number(args[0]), number(args[1]));
  },
  lineTo: (frame, args) => {
    frame.path.lineTo(number(args[0]), number(args[1]));
  },
  closePath: (frame) => {
    frame.path.closePath();
  },
  rect: (frame, args) => {
    frame.path.rect(...(numbers(args).slice(0, 4) as [number, number, number, number]));
  },
  arc: (frame, args) => {
    const [x, y, radius, start, end] = numbers(args);
    frame.path.arc(x, y, radius, start, end, args[5] === true);
  },
  ellipse: (frame, args) => {
    const [x, y, rx, ry, rotation, start] = numbers(args);
    frame.path.ellipse(x, y, rx, ry, rotation, start, number(args[6]), args[7] === true);
  },
  quadraticCurveTo: (frame, args) => {
    frame.path.curveTo(...numbers(args));
  },
  bezierCurveTo: (frame, args) => {
    frame.path.curveTo(...numbers(args));
  },
  arcTo: (frame, args) => {
    const [x1, y1, x2, y2, radius] = numbers(args);
    arcTo(frame.path, frame.state.matrix, x1, y1, x2, y2, radius);
  },
  roundRect: (frame, args) => {
    const [x, y, width, height] = numbers(args);
    roundRect(frame.path, x, y, width, height, args[4]);
  },
  fill: (frame, args) => {
    frame.fill(rule(args.at(-1)));
  },
  stroke: (frame) => {
    frame.stroke();
  },
  clip: (frame, args) => {
    frame.clip(rule(args.at(-1)));
  },
  fillRect: (frame, args) => {
    frame.fillRect(...(numbers(args).slice(0, 4) as [number, number, number, number]));
  },
  clearRect: (frame, args) => {
    frame.clearRect(...(numbers(args).slice(0, 4) as [number, number, number, number]));
  },
  strokeRect: (frame, args) => {
    const [x, y, width, height] = numbers(args);
    const path = frame.path;
    frame.beginPath();
    frame.path.rect(x, y, width, height);
    frame.stroke();
    frame.path = path;
  },
  fillText: (frame, args) => {
    const most = args[3];
    drawText(frame, String(args[0]), number(args[1]), number(args[2]), {
      maxWidth: typeof most === 'number' ? most : Infinity,
    });
  },
};

/**
 * The settings a square makes that change what the frame draws, each only when
 * a canvas would keep it (canvas-settings.ts); others, such as shadows, are skipped.
 */
const SETTINGS: Partial<
  Record<string, (frame: Frame, value: unknown, paint: () => Paint | undefined) => void>
> = {
  fillStyle: (frame, _value, paint) => {
    frame.state.fill = paint() ?? frame.state.fill;
  },
  strokeStyle: (frame, _value, paint) => {
    frame.state.stroke = paint() ?? frame.state.stroke;
  },
  globalAlpha: (frame, value) => {
    frame.state.alpha = value as number;
  },
  lineWidth: (frame, value) => {
    frame.state.lineWidth = value as number;
  },
  lineCap: (frame, value) => {
    frame.state.lineCap = value as Frame['state']['lineCap'];
  },
  lineJoin: (frame, value) => {
    frame.state.lineJoin = value as Frame['state']['lineJoin'];
  },
  miterLimit: (frame, value) => {
    frame.state.miterLimit = value as number;
  },
  font: (frame, value) => {
    frame.state.font = String(value);
  },
  textAlign: (frame, value) => {
    frame.state.textAlign = String(value);
  },
  textBaseline: (frame, value) => {
    frame.state.textBaseline = String(value);
  },
};

/** Plays every call onto the frame, in order, with the gradients the square made by their recorded names. */
export function replay(calls: readonly CanvasCall[], frame: Frame): void {
  const gradients = new Map<string, Gradient>();
  let made = 0;
  for (const [name, ...args] of calls) {
    if (name === 'createLinearGradient' || name === 'createRadialGradient')
      gradients.set(`gradient-${String(made)}`, {
        kind: name === 'createLinearGradient' ? 'linear' : 'radial',
        from: args.map(number),
        inverse: invert(frame.state.matrix),
        stops: [],
      });
    if (name.startsWith('create')) made++;
    // A gradient's one method is addColorStop, so any call on one adds a stop.
    const colour = typeof args[1] === 'string' ? colourOf(args[1]) : undefined;
    const gradient = colour && gradients.get(name.replace(/\..*/, ''));
    if (gradient) addStop(gradient, number(args[0]), colour);
    const value = args[0];
    // A recorded gradient is its name, and paint is only looked up once kept, so it is text.
    const paint = () => gradients.get(String(value)) ?? colourOf(String(value));
    const madeOne = (named: unknown) => gradients.has(named as string);
    frame.state.matrix = moved(frame.state.matrix, name, args);
    if (!name.startsWith('=')) PLAYS[name]?.(frame, args);
    else if (keeps(name.slice(1), value, madeOne)) SETTINGS[name.slice(1)]?.(frame, value, paint);
  }
}
