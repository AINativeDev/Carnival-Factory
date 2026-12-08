/**
 * Lettering in the booth's 0 to 100 units. A canvas font is set in whole
 * pixels, so a label is set at the theme's size and scaled down to fit,
 * which reads the same on the map and at full size.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';

/** One line of text centred or left at (x, y), `height` units tall and at most `width` wide, in `colour`. */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  at: { x: number; y: number; height: number; width: number },
  colour: string,
  align: 'left' | 'center' | 'right' = 'center',
  sign = false,
) {
  const px = theme.font.title;
  const scale = at.height / px;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(scale, scale);
  ctx.font = sign ? signFont('slab', px) : canvasFont('title', 'bold');
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, at.width / scale);
  ctx.restore();
}
