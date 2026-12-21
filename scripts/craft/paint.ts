/**
 * What a frame is painted with when look-at-square.ts draws it: the colours a
 * square sets as text, and its linear and radial gradients, read the way a
 * browser's canvas reads them closely enough to see the drawing.
 */
import { apply, type Matrix } from './outline.ts';

/** Red, green and blue from 0 to 255, and alpha from 0 to 1. */
export type Colour = readonly [number, number, number, number];

/**
 * A gradient's line or circles in the units it was made in, the inverse of
 * the transform it was made under, which a canvas fixes it to however the
 * shapes it fills are moved later, and its colour stops in order of offset.
 */
export interface Gradient {
  kind: 'linear' | 'radial';
  from: readonly number[];
  inverse: Matrix;
  stops: [offset: number, colour: Colour][];
}

/** A colour, or a gradient fixed where it was made. */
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

/** `rgb(…)` or `rgba(…)`, with commas or spaces, and each channel as a number or a percentage. */
function rgbColour(text: string): Colour | undefined {
  const inside = /^rgba?\(([^)]*)\)$/.exec(text)?.[1];
  if (inside === undefined) return undefined;
  const parts = inside.split(/[\s,/]/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return undefined;
  // A percentage is of 255 for red, green and blue, and of 1 for alpha.
  const values = parts.map((part, at) =>
    part.endsWith('%') ? (parseFloat(part) / 100) * (at < 3 ? 255 : 1) : parseFloat(part),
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

/**
 * Adds a colour stop after any at the same offset or before, as a canvas
 * orders them, so painting reads the stops in order without sorting them for
 * every pixel.
 */
export function addStop(gradient: Gradient, offset: number, colour: Colour): void {
  const after = gradient.stops.findIndex(([other]) => other > offset);
  gradient.stops.splice(after < 0 ? gradient.stops.length : after, 0, [offset, colour]);
}

/** The colour `offset` of the way along a gradient's stops, in order, blended between the two either side. */
export function colourAlong(stops: Gradient['stops'], offset: number): Colour {
  const first = stops.at(0);
  if (!first) return TRANSPARENT;
  // Stryker disable next-line EqualityOperator: at the first stop's own offset the blend below gives its colour too
  if (offset <= first[0]) return first[1];
  let below = first;
  for (const stop of stops) {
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

/**
 * How far along a gradient a point in its own units is, from 0 to 1, or
 * undefined where a radial gradient paints nothing.
 */
export function offsetOf(gradient: Gradient, x: number, y: number): number | undefined {
  if (gradient.kind === 'linear') {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = gradient.from;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const length = dx * dx + dy * dy;
    return length ? clamp(((x - x0) * dx + (y - y0) * dy) / length, 0, 1) : 0;
  }
  return radialOffset(gradient.from, x, y);
}

/**
 * A radial gradient as a canvas paints it: a circle moving and growing from
 * the first to the second, the point taking the furthest one along that
 * passes through it with a radius not below zero.
 */
function radialOffset(from: readonly number[], x: number, y: number): number | undefined {
  const [x0 = 0, y0 = 0, r0 = 0, x1 = 0, y1 = 0, r1 = 0] = from;
  const [dx, dy, dr] = [x1 - x0, y1 - y0, r1 - r0];
  const [px, py] = [x - x0, y - y0];
  // |p - w d| = r0 + w dr, as a w^2 - 2 b w + c = 0.
  const a = dx * dx + dy * dy - dr * dr;
  const b = px * dx + py * dy + r0 * dr;
  const c = px * px + py * py - r0 * r0;
  const roots = a ? rootsOf(a, b, c) : b ? [c / (2 * b)] : [];
  const along = roots.find((w) => r0 + w * dr >= 0);
  return along === undefined ? undefined : clamp(along, 0, 1);
}

/** The roots of a w^2 - 2 b w + c = 0, the larger first. */
function rootsOf(a: number, b: number, c: number): number[] {
  const spread = b * b - a * c;
  if (spread < 0) return [];
  const root = Math.sqrt(spread);
  return [(b + root) / a, (b - root) / a].sort((one, other) => other - one);
}

/** The colour a paint gives the pixel at `x`, `y`, a gradient read in the units it was made in. */
export function colourAt(paint: Paint, x: number, y: number): Colour {
  if (Array.isArray(paint)) return paint as Colour;
  const gradient = paint as Gradient;
  const offset = offsetOf(gradient, ...apply(gradient.inverse, x, y));
  return offset === undefined ? TRANSPARENT : colourAlong(gradient.stops, offset);
}
