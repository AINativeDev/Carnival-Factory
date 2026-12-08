/**
 * Which settings a browser's canvas keeps. It ignores an assignment it can't
 * use, such as an alpha of 2 or a width of 0, and keeps the last one, so the
 * live context reads back what replay paints with (scripts/craft/live-context.ts,
 * scripts/craft/replay.ts).
 */
import { colourOf } from './paint.ts';

const above = (value: unknown, least: number) =>
  typeof value === 'number' && Number.isFinite(value) && value > least;
const oneOf =
  (...words: string[]) =>
  (value: unknown) =>
    typeof value === 'string' && words.includes(value);
const paint = (value: unknown) =>
  typeof value === 'string' ? colourOf(value) !== undefined : typeof value === 'object' && !!value;

const RULES: Partial<Record<string, (value: unknown) => boolean>> = {
  globalAlpha: (value) => typeof value === 'number' && value >= 0 && value <= 1,
  lineWidth: (value) => above(value, 0),
  miterLimit: (value) => above(value, 0),
  lineCap: oneOf('butt', 'round', 'square'),
  lineJoin: oneOf('miter', 'round', 'bevel'),
  textAlign: oneOf('start', 'end', 'left', 'right', 'center'),
  textBaseline: oneOf('top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'),
  fillStyle: paint,
  strokeStyle: paint,
};

/** Whether a canvas keeps `value` for `setting`; one it has no rule for here is kept as given. */
export const keeps = (setting: string, value: unknown): boolean => RULES[setting]?.(value) ?? true;
