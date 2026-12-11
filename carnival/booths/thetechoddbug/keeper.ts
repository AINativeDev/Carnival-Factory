/**
 * The walrus keeper in a bobble hat, on the lighthouse's gallery: waving
 * gently on its own, leaning over to look where the pointer is, and giving a
 * thumbs-up to every penguin who makes it home.
 */
import { theme } from '../../../src/northpole/theme';
import { clamp } from './harbour';
import { GALLERY } from './lighthouse';

const { colors } = theme;

/** How long the keeper's thumbs-up lasts after a penguin ties up, in ms. */
export const CHEER = 1_600;

/** How far the keeper leans towards the pointer's place across the square, in radians. */
export function leanToward(pointerX: number | undefined): number {
  if (pointerX === undefined) return 0;
  return clamp((pointerX - GALLERY.x) / 120, -0.25, 0.35);
}

/** The keeper's arm, raised in a slow wave or a thumbs-up. */
function arm(ctx: CanvasRenderingContext2D, time: number, cheering: boolean) {
  ctx.save();
  ctx.translate(2.2, -4.2);
  ctx.rotate(cheering ? -1.9 : -1.2 + 0.45 * Math.sin(time / 380));
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(1.8, 0, 2, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (cheering) {
    ctx.fillStyle = colors.gingerbread;
    ctx.fillRect(3.4, -1.4, 0.7, 1.4);
  }
  ctx.restore();
}

/** The keeper on the gallery, leaning by `lean`, cheering while `cheering`. */
export function keeper(
  ctx: CanvasRenderingContext2D,
  time: number,
  lean: number,
  cheering: boolean,
) {
  ctx.save();
  ctx.translate(GALLERY.x - 4.6, GALLERY.y + 0.8);
  ctx.rotate(lean);
  ctx.scale(1.15, 1.15);
  // The body, lit on the left.
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(0, -2.8, 2.8, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.ellipse(-0.7, -3, 1.8, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  arm(ctx, time, cheering);
  // The head, with its whiskered muzzle and tusks.
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.arc(0.4, -6.8, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.ellipse(0.9, -6, 1.5, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(0.3, -5.4, 0.35, 1.6);
  ctx.fillRect(1.3, -5.4, 0.35, 1.6);
  ctx.fillStyle = colors.ink;
  ctx.fillRect(-0.3, -7.6, 0.5, 0.5);
  ctx.fillRect(1.3, -7.6, 0.5, 0.5);
  // The bobble hat.
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.arc(0.4, -7.9, 1.9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(-1.5, -8.1, 3.8, 0.6);
  ctx.beginPath();
  ctx.arc(0.4 + 0.3 * Math.sin(time / 500), -10.1, 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
