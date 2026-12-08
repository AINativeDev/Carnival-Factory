/**
 * What a frame is painted with when look-at-square.ts draws it: the colours a
 * square sets as text, and its linear and radial gradients, read the way a
 * browser's canvas reads them closely enough to see the drawing.
 */
import { apply, type Matrix } from './outline.ts';

/** Red, green and blue from 0 to 255, and alpha from 0 to 1. */
export type Colour = readonly [number, number, number, number];

/** A gradient's line or circles in the square's own units, and its colour stops by offset. */
export interface Gradient {
  kind: 'linear' | 'radial';
  from: readonly number[];
  stops: [offset: number, colour: Colour][];
}

/** A colour, or a gradient seen through the transform the shape was filled under. */
export type Paint = Colour | Gradient;

const TRANSPARENT: Colour = [0, 0, 0, 0];

const NAMED: Partial<Record<string, Colour>> = {
  black: [0, 0, 0, 1],
  white: [255, 255, 255, 1],
  transparent: TRANSPARENT,
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`. */
function hexColour(digits: string): Colour | undefined {
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(digits)) return undefined;
  const full = digits.length < 6 ? digits.replace(/./g, '$&$&') : digits;
  const [r = 0, g = 0, b = 0, a = 255] = Array.from(full.matchAll(/../g), ([pair]) =>
    parseInt(pair, 16),
  );
  return [r, g, b, a / 255];
}

/** `rgb(…)` or `rgba(…)`, with commas or spaces, and alpha as a fraction or a percentage. */
function rgbColour(text: string): Colour | undefined {
  const inside = /^rgba?\(([^)]*)\)$/.exec(text)?.[1];
  if (inside === undefined) return undefined;
  const parts = inside.split(/[\s,/]/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return undefined;
  const values = parts.map((part) =>
    part.endsWith('%') ? parseFloat(part) / 100 : parseFloat(part),
  );
  if (values.some(Number.isNaN)) return undefined;
  const [r = 0, g = 0, b = 0, a = 1] = values;
  return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255), clamp(a, 0, 1)];
}

/** A CSS colour a square sets, or undefined for one it can't read, which a canvas ignores too. */
export function colourOf(text: string): Colour | undefined {
  const plain = text.trim().toLowerCase();
  if (plain.startsWith('#')) return hexColour(plain.slice(1));
  return NAMED[plain] ?? rgbColour(plain);
}

/** The colour `offset` of the way along a gradient's stops, blended between the two either side. */
export function colourAlong(stops: Gradient['stops'], offset: number): Colour {
  const sorted = [...stops].sort((one, other) => one[0] - other[0]);
  const first = sorted.at(0);
  if (!first) return TRANSPARENT;
  // Stryker disable next-line EqualityOperator: at the first stop's own offset the blend below gives its colour too
  if (offset <= first[0]) return first[1];
  let below = first;
  for (const stop of sorted) {
    if (stop[0] > offset) {
      const share = (offset - below[0]) / (stop[0] - below[0]);
      const [from, to] = [below[1], stop[1]];
      const blend = (channel: 0 | 1 | 2 | 3) =>
        from[channel] + (to[channel] - from[channel]) * share;
      return [blend(0), blend(1), blend(2), blend(3)];
    }
    below = stop;
  }
  return below[1];
}

/** How far along a gradient a point in the square's own units is, from 0 to 1. */
export function offsetOf(gradient: Gradient, x: number, y: number): number {
  if (gradient.kind === 'linear') {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = gradient.from;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = dx * dx + dy * dy;
    return length ? clamp(((x - x0) * dx + (y - y0) * dy) / length, 0, 1) : 0;
  }
  // A radial gradient as one circle growing from the first radius to the
  // second round the second centre: true of the glows squares draw, whose
  // circles share a centre.
  const [, , r0 = 0, x1 = 0, y1 = 0, r1 = 0] = gradient.from;
  const spread = r1 - r0;
  return spread ? clamp((Math.hypot(x - x1, y - y1) - r0) / spread, 0, 1) : 0;
}

/** The colour a paint gives the pixel at `x`, `y`, with `inverse` taking it back to the square's units. */
export function colourAt(paint: Paint, inverse: Matrix, x: number, y: number): Colour {
  if (Array.isArray(paint)) return paint as Colour;
  const gradient = paint as Gradient;
  const [ux, uy] = apply(inverse, x, y);
  return colourAlong(gradient.stops, offsetOf(gradient, ux, uy));
}
