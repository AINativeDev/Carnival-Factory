/**
 * One apple as the stand sees it: red or yellow and shiny on its branch, or
 * dipped in cinnamon and sugar glaze on a wooden stick. The tree, the rack and
 * every apple on its way through the stand are drawn with this.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc } from './brushes';
import type { AppleColour } from './orchard';

const { colors } = theme;

/** The skin colour of a red or a yellow apple. */
function skinOf(colour: AppleColour) {
  return colour === 'red' ? colors.berry : colors.gold;
}

/** The cinnamon glaze over an apple at (x, y), `r` round, `glaze` from 0 to 1 thick, with its sugar sparkling slowly. */
function glazeCoat(ctx: Ctx, x: number, y: number, r: number, glaze: number, time: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  // The glaze runs down from the top, so a half-dipped apple is coated at the bottom first.
  const top = y + r - 2 * r * glaze;
  ctx.fillStyle = colors.gingerbread;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(x - r, top, r * 2, r * 2);
  ctx.fillStyle = colors.cocoa;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x + r * 0.2, top, r, r * 2);
  ctx.restore();
  // Cinnamon sugar, glinting.
  for (let n = 0; n < 7; n++) {
    const a = n * 2.4;
    const sx = x + Math.cos(a) * r * 0.62;
    const sy = y + Math.sin(a) * r * 0.62;
    if (sy < top) continue;
    disc(ctx, sx, sy, r * 0.09, colors.snowLit, 0.55 + 0.35 * Math.sin(time / 500 + n));
  }
}

/**
 * An apple at (x, y), `r` round, in its `colour`: on its branch with a stem and
 * a leaf, or, once `stick` is true, on a wooden stick and glazed as far as `glaze`.
 */
export function apple(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  colour: AppleColour,
  time: number,
  glaze = 0,
  stick = false,
) {
  if (stick) {
    ctx.strokeStyle = colors.wood;
    ctx.lineWidth = r * 0.32;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.6);
    ctx.lineTo(x + r * 0.15, y - r * 2.1);
    ctx.stroke();
  }
  disc(ctx, x, y, r, skinOf(colour));
  // Shaded on the right, away from the light.
  disc(ctx, x + r * 0.35, y + r * 0.15, r * 0.72, colors.shadow, 0.22);
  if (glaze > 0) glazeCoat(ctx, x, y, r, glaze, time);
  disc(ctx, x - r * 0.38, y - r * 0.38, r * 0.28, colors.snowLit, 0.75);
  if (stick) return;
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = r * 0.18;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.8);
  ctx.lineTo(x + r * 0.15, y - r * 1.35);
  ctx.stroke();
  ctx.fillStyle = colors.pine;
  ctx.beginPath();
  ctx.ellipse(x + r * 0.5, y - r * 1.15, r * 0.4, r * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();
}
