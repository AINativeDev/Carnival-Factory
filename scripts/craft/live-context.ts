/**
 * The canvas look-at-square.ts runs a square's `draw` on: the recording canvas
 * from src/test-support/recording-canvas.ts, answering what a square reads back
 * as a browser's canvas would. Its settings start at a canvas's defaults, keep
 * the last value a canvas would keep (canvas-settings.ts) and come back with
 * `restore`, getTransform gives the transform the drawing made, measureText
 * measures as lettering.ts draws, and a gradient kept from an earlier frame
 * still paints (kept-gradients.ts), so a drawing that multiplies `globalAlpha`,
 * lays words out by their width or makes its gradients once records what it
 * would paint. The recorder itself is left as tests know it.
 */
import { drawingOf, type CanvasCall } from '../../src/test-support/recording-canvas.ts';
import { keeps } from './canvas-settings.ts';
import { Gradients } from './kept-gradients.ts';
import { textWidth } from './lettering.ts';
import { IDENTITY, multiply, type Matrix } from './outline.ts';
import { matrixOf } from './replay.ts';

/** A canvas's settings before a square changes any. */
const DEFAULTS: Readonly<Record<string, unknown>> = {
  fillStyle: '#000000',
  strokeStyle: '#000000',
  globalAlpha: 1,
  globalCompositeOperation: 'source-over',
  lineWidth: 1,
  lineCap: 'butt',
  lineJoin: 'miter',
  miterLimit: 10,
  lineDashOffset: 0,
  font: '10px sans-serif',
  textAlign: 'start',
  textBaseline: 'alphabetic',
  direction: 'inherit',
  letterSpacing: '0px',
  shadowBlur: 0,
  shadowColor: 'rgba(0, 0, 0, 0)',
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  filter: 'none',
  imageSmoothingEnabled: true,
};

type Answer = (...args: unknown[]) => unknown;
type Numbers = [number, number, number, number, number, number];

/** The matrix each transforming call composes onto the transform, from its arguments. */
const MOVES: Partial<Record<string, (args: Numbers) => Matrix>> = {
  translate: ([x, y]) => [1, 0, 0, 1, x, y],
  scale: ([x, y]) => [x, 0, 0, y, 0, 0],
  rotate: ([angle]) => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0],
  transform: (args) => args,
};

/**
 * Runs `draw` on a recording canvas that reads back like a browser's, and
 * gives back every call it made. `gradients` carries the square's gradients
 * from one frame to the next.
 */
export function liveDrawingOf(
  draw: (ctx: CanvasRenderingContext2D) => void,
  gradients = new Gradients(),
): CanvasCall[] {
  gradients.begin();
  return drawingOf((recorder) => {
    const settings = recorder as unknown as Record<string, unknown>;
    const call = (key: string, args: unknown[]) => (settings[key] as Answer)(...args);
    let state = { ...DEFAULTS };
    let matrix = IDENTITY;
    const saved: [typeof state, Matrix][] = [];
    const answers: Partial<Record<string, Answer>> = {
      save: () => {
        saved.push([{ ...state }, matrix]);
        recorder.save();
      },
      restore: () => {
        [state, matrix] = saved.pop() ?? [state, matrix];
        recorder.restore();
      },
      setTransform: (...args) => {
        matrix = matrixOf(args);
        call('setTransform', args);
      },
      resetTransform: () => {
        matrix = IDENTITY;
        recorder.resetTransform();
      },
      getTransform: () => {
        recorder.getTransform();
        const [a, b, c, d, e, f] = matrix;
        return { a, b, c, d, e, f };
      },
      measureText: (text) => {
        recorder.measureText(String(text));
        return { width: textWidth(String(text), String(state.font)) };
      },
      createLinearGradient: (...args) =>
        gradients.make(recorder, 'createLinearGradient', args, matrix),
      createRadialGradient: (...args) =>
        gradients.make(recorder, 'createRadialGradient', args, matrix),
    };
    const moved = (key: string) => {
      const move = MOVES[key];
      return (
        move &&
        ((...args: unknown[]) => {
          matrix = multiply(matrix, move(args.map(Number) as Numbers));
          call(key, args);
        })
      );
    };
    const ctx = new Proxy(settings, {
      get: (_target, property) => {
        const key = String(property);
        return answers[key] ?? moved(key) ?? (key in state ? state[key] : settings[key]);
      },
      set: (_target, property, value: unknown) => {
        const key = String(property);
        if (keeps(key, value)) state[key] = value;
        settings[key] = gradients.paintOf(recorder, value);
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    draw(ctx);
  });
}
