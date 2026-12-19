/**
 * The gradients a square makes, kept from one frame to the next as a browser
 * keeps them. look-at-square.ts records each frame on a new recorder, which
 * knows only the gradients made on it, so one a square made on an earlier
 * frame and holds on to is made again on this frame's, under the transform it
 * was first made under and with its stops, the first time it is painted with.
 */
import type { Matrix } from './outline.ts';

type Making = 'createLinearGradient' | 'createRadialGradient';

/** How a gradient was made: which kind, from what, under which transform, and its stops so far. */
interface Made {
  making: Making;
  from: number[];
  matrix: Matrix;
  stops: [offset: number, colour: string][];
}

/** Makes the gradient on a recorder, by the same call the square made it with. */
const makeOn = (recorder: CanvasRenderingContext2D, made: Made) => {
  const make: (...from: number[]) => CanvasGradient = recorder[made.making].bind(recorder);
  return make(...made.from);
};

/** Every gradient a square made, across the frames look-at-square.ts plays. */
export class Gradients {
  private readonly made = new WeakMap<object, Made>();
  private onFrame = new WeakMap<object, CanvasGradient>();

  /** Starts a frame on a new recorder, on which no gradient is made yet. */
  begin(): void {
    this.onFrame = new WeakMap();
  }

  /** Makes a gradient on this frame's recorder, and gives back the one the square holds. */
  make(
    recorder: CanvasRenderingContext2D,
    making: Making,
    from: unknown[],
    matrix: Matrix,
  ): CanvasGradient {
    const made: Made = { making, from: from.map(Number), matrix, stops: [] };
    const gradient: CanvasGradient = {
      addColorStop: (offset, colour) => {
        made.stops.push([offset, colour]);
        this.onFrame.get(gradient)?.addColorStop(offset, colour);
      },
    };
    this.made.set(gradient, made);
    this.onFrame.set(gradient, makeOn(recorder, made));
    return gradient;
  }

  /** Whether `value` is a gradient the square made, which a canvas keeps as paint. */
  holds(value: unknown): boolean {
    // A WeakMap answers false for anything that isn't an object.
    return this.made.has(value as object);
  }

  /**
   * What the recorder is given for a paint: this frame's own gradient for one
   * the square holds, made again where it was first made if it came from an
   * earlier frame, and anything else as it is.
   */
  paintOf(recorder: CanvasRenderingContext2D, value: unknown): unknown {
    // A WeakMap answers undefined for anything that isn't an object.
    const made = this.made.get(value as object);
    if (!made) return value;
    const ours = this.onFrame.get(value as object);
    if (ours) return ours;
    recorder.save();
    recorder.setTransform(...made.matrix);
    const again = makeOn(recorder, made);
    for (const [offset, colour] of made.stops) again.addColorStop(offset, colour);
    recorder.restore();
    this.onFrame.set(value as object, again);
    return again;
  }
}
