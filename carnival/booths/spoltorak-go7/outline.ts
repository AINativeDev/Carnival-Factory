/**
 * Tracing a flat shape through its corners, for the soil, the walls and the
 * window: the diorama's own `box` covers blocks, and these are the faces that
 * are not part of one.
 */
import type { Point } from '../../../src/northpole/diorama';

/** Starts a closed path through `points`, ready to fill, stroke or clip. */
export function outline(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  ctx.beginPath();
  points.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
}

/** Fills the flat shape through `points` in `colour`. */
export function face(ctx: CanvasRenderingContext2D, points: readonly Point[], colour: string) {
  ctx.fillStyle = colour;
  outline(ctx, points);
  ctx.fill();
}
