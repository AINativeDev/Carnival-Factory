/**
 * Lettering in the booth's 0 to 100 units. A canvas font is set in whole
 * pixels, so a label is set at the theme's size and scaled down to fit, which
 * reads the same on the map and at full size.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';

/** Where a line of text goes: its anchor, how tall it is and the widest it may be, in 0 to 100 units. */
export interface LabelBox {
  x: number;
  y: number;
  height: number;
  width: number;
}

/** One line of text at `at`, in `colour`, centred or from the left. */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  at: LabelBox,
  colour: string,
  align: 'left' | 'center' = 'center',
) {
  const px = theme.font.title;
  const scale = at.height / px;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(scale, scale);
  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0, at.width / scale);
  ctx.restore();
}

/** A rounded panel behind the HUD's words, in the theme's surface colour. */
export function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = theme.colors.surface;
  ctx.globalAlpha *= 0.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
}
