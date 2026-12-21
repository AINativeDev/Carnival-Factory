/**
 * The rounded corners a square's path may have, `arcTo` and `roundRect`, built
 * from an outline's straight lines and arcs as a browser's canvas builds them.
 */
import { apply, invert, type Matrix, type Outline } from './outline.ts';

/**
 * `ctx.arcTo`: a line towards the corner at `x1`, `y1`, turning along a circle
 * of `radius` that touches both the line in and the line out towards `x2`, `y2`.
 */
export function arcTo(
  outline: Outline,
  matrix: Matrix,
  ...[x1, y1, x2, y2, radius]: [number, number, number, number, number]
): void {
  const last = outline.last;
  if (!last) {
    outline.moveTo(x1, y1);
    return;
  }
  const [x0, y0] = apply(invert(matrix), last[0], last[1]);
  const [inX, inY] = [x0 - x1, y0 - y1];
  const [outX, outY] = [x2 - x1, y2 - y1];
  const [inLength, outLength] = [Math.hypot(inX, inY), Math.hypot(outX, outY)];
  const cross = inX * outY - inY * outX;
  if (!radius || !inLength || !outLength || !cross) {
    outline.lineTo(x1, y1);
    return;
  }
  const between = Math.acos((inX * outX + inY * outY) / (inLength * outLength));
  const along = radius / Math.tan(between / 2);
  const [startX, startY] = [x1 + (inX / inLength) * along, y1 + (inY / inLength) * along];
  const [endX, endY] = [x1 + (outX / outLength) * along, y1 + (outY / outLength) * along];
  // The centre sits off the line in, on the side the corner turns to.
  // Stryker disable next-line EqualityOperator: cross is never nought here, the straight corner returned above
  const side = cross > 0 ? 1 : -1;
  const [centreX, centreY] = [
    startX - (inY / inLength) * radius * side,
    startY + (inX / inLength) * radius * side,
  ];
  outline.lineTo(startX, startY);
  outline.arc(
    centreX,
    centreY,
    radius,
    Math.atan2(startY - centreY, startX - centreX),
    Math.atan2(endY - centreY, endX - centreX),
    // Stryker disable next-line EqualityOperator: cross is never nought here, as above
    cross > 0,
  );
}

/** The one radius a rounded rectangle is drawn with: its first, no more than half a side. */
export function cornerRadius(radii: unknown, width: number, height: number): number {
  const first: unknown = Array.isArray(radii) ? radii[0] : radii;
  const radius = typeof first === 'number' ? Math.abs(first) : 0;
  return Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
}

/** `ctx.roundRect`, with every corner rounded by its first radius. */
export function roundRect(
  outline: Outline,
  ...[x, y, width, height, radii]: [number, number, number, number, unknown]
): void {
  const r = cornerRadius(radii, width, height);
  // Stryker disable next-line EqualityOperator: a rectangle of no width is the same either way round
  const [left, right] = width < 0 ? [x + width, x] : [x, x + width];
  // Stryker disable next-line EqualityOperator: a rectangle of no height is the same either way round
  const [top, bottom] = height < 0 ? [y + height, y] : [y, y + height];
  const quarter = Math.PI / 2;
  outline.moveTo(left + r, top);
  outline.arc(right - r, top + r, r, -quarter, 0);
  outline.arc(right - r, bottom - r, r, 0, quarter);
  outline.arc(left + r, bottom - r, r, quarter, quarter * 2);
  outline.arc(left + r, top + r, r, quarter * 2, quarter * 3);
  outline.closePath();
}
