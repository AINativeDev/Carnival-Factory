/**
 * Text in a frame look-at-square.ts draws: one block a letter, about as wide as
 * the letter and as tall as a capital, so where words stand and whether they
 * overlap still shows without a font to draw them with.
 */
import type { Frame } from './frame.ts';

/** The font's size in pixels, from a CSS font such as `bold 18px Georgia`. */
export const fontSize = (font: string) => parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? '10');

/** How far each letter moves the next one on, as a share of the font's size. */
const ADVANCE = 0.55;

/** How wide a line of text in `font` stands, the same for measureText as for drawing it. */
export const textWidth = (text: string, font: string) => text.length * fontSize(font) * ADVANCE;

/**
 * Draws text as a block a letter: about as wide as the letter and as tall as
 * a capital, squeezed into `maxWidth` when it is wider, as a canvas does.
 */
export function drawText(
  frame: Frame,
  text: string,
  x: number,
  y: number,
  { maxWidth }: { maxWidth: number },
): void {
  const size = fontSize(frame.state.font);
  const natural = textWidth(text, frame.state.font);
  const squeeze = Math.max(0, Math.min(1, maxWidth / natural));
  const advance = size * ADVANCE * squeeze;
  const width = natural * squeeze;
  const { textAlign, textBaseline } = frame.state;
  const left =
    x -
    (textAlign === 'center' ? width / 2 : textAlign === 'right' || textAlign === 'end' ? width : 0);
  const cap = size * 0.7;
  const top =
    y -
    (textBaseline === 'middle'
      ? cap / 2
      : textBaseline === 'top' || textBaseline === 'hanging'
        ? 0
        : cap);
  Array.from({ length: text.length }, (_, at) => text.charAt(at)).forEach((letter, at) => {
    if (letter.trim())
      frame.fillRect(left + at * advance + size * 0.05 * squeeze, top, advance * 0.8, cap);
  });
}
