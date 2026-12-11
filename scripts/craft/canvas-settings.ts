/**
 * Which settings a browser's canvas keeps. It ignores an assignment it can't
 * use, such as an alpha of 2 or a width of 0, and keeps the last one, so the
 * live context reads back what replay paints with (scripts/craft/live-context.ts,
 * scripts/craft/replay.ts).
 */
import { colourOf } from './paint.ts';

type Rule = (value: unknown, gradient: (value: unknown) => boolean) => boolean;

const above = (value: unknown, least: number) =>
  typeof value === 'number' && Number.isFinite(value) && value > least;
const paint: Rule = (value, gradient) =>
  gradient(value) || (typeof value === 'string' && colourOf(value) !== undefined);
const oneOf =
  (...words: string[]) =>
  (value: unknown) =>
    typeof value === 'string' && words.includes(value);

/**
 * A CSS font a canvas can read: the style, variant, weight and stretch words it
 * may start with, then a size, an optional line height (spaces allowed round its
 * slash), and a family, which starts with a letter or a quote.
 */
const FONT =
  /^\s*(?:(?:normal|italic|oblique|small-caps|bold|bolder|lighter|[1-9]00|(?:ultra-|extra-|semi-)?(?:condensed|expanded))\s+)*(?:\d*\.?\d+(?:px|pt|pc|in|cm|mm|q|em|rem|ex|ch|%)|(?:xx?-)?(?:small|large)|xxx-large|medium|smaller|larger)(?:\s*\/\s*(?:normal|\d*\.?\d+[a-z%]*))?\s+[\p{L}_"'-]/iu;

const RULES: Partial<Record<string, Rule>> = {
  globalAlpha: (value) => typeof value === 'number' && value >= 0 && value <= 1,
  lineWidth: (value) => above(value, 0),
  miterLimit: (value) => above(value, 0),
  lineCap: oneOf('butt', 'round', 'square'),
  lineJoin: oneOf('miter', 'round', 'bevel'),
  textAlign: oneOf('start', 'end', 'left', 'right', 'center'),
  textBaseline: oneOf('top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'),
  font: (value) => typeof value === 'string' && FONT.test(value),
  fillStyle: paint,
  strokeStyle: paint,
};

/**
 * Whether a canvas keeps `value` for `setting`, where `gradient` says whether
 * a value is a gradient the square made; one it has no rule for here is kept
 * as given.
 */
export const keeps = (
  setting: string,
  value: unknown,
  gradient: (value: unknown) => boolean = () => false,
): boolean => RULES[setting]?.(value, gradient) ?? true;
