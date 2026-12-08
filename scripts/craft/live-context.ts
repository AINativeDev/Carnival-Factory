/**
 * The canvas look-at-square.ts runs a square's `draw` on: the recording canvas
 * from src/test-support/recording-canvas.ts, answering what a square reads back
 * as a browser's canvas would. Its settings start at a canvas's defaults and
 * come back with `restore`, and measureText measures as lettering.ts draws, so
 * a drawing that multiplies `globalAlpha` or lays words out by their width
 * records what it would paint. The recorder itself is left as tests know it.
 */
import { drawingOf, type CanvasCall } from '../../src/test-support/recording-canvas.ts';
import { textWidth } from './lettering.ts';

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

/** Runs `draw` on a recording canvas that reads back like a browser's, and gives back every call it made. */
export function liveDrawingOf(draw: (ctx: CanvasRenderingContext2D) => void): CanvasCall[] {
  return drawingOf((recorder) => {
    const settings = recorder as unknown as Record<string, unknown>;
    let state = { ...DEFAULTS };
    const saved: (typeof state)[] = [];
    const answers: Partial<Record<string, (...args: unknown[]) => unknown>> = {
      save: () => {
        saved.push({ ...state });
        recorder.save();
      },
      restore: () => {
        state = saved.pop() ?? state;
        recorder.restore();
      },
      measureText: (text) => {
        recorder.measureText(String(text));
        return { width: textWidth(String(text), String(state.font)) };
      },
    };
    const ctx = new Proxy(settings, {
      get: (_target, property) => {
        const key = String(property);
        return answers[key] ?? (key in state ? state[key] : settings[key]);
      },
      set: (_target, property, value: unknown) => {
        state[String(property)] = value;
        settings[String(property)] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    draw(ctx);
  });
}
