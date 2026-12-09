/**
 * How long the map takes to draw a frame, written on the canvas for the smoke
 * test's frame budget. Kept apart so the map's frame and a room's frame are
 * timed the same way.
 */
import type { MapRun } from './map-state';

/** Frames the map draws before it starts timing them, while the page warms up. */
const WARM_UP_FRAMES = 30;

/**
 * The typical frame of `frames`: the middle one by length. Not the mean, so a
 * few frames a shared CI runner stalled can't tip a map that draws within its
 * budget over it, while a map that draws every frame slowly still fails (ADR 0095).
 */
function typical(frames: number[]) {
  const sorted = [...frames].sort((a, b) => a - b);
  // One frame in the middle of an odd count, the two either side of it in an even one.
  const middle = sorted.slice((sorted.length - 1) >> 1, (sorted.length >> 1) + 1);
  return middle.reduce((a, b) => a + b, 0) / middle.length;
}

/** Notes how long a frame took to draw, from `started`, for the smoke test's budget. */
export function timeFrame(m: MapRun, started: number) {
  const spent = performance.now() - started;
  if (++m.frames <= WARM_UP_FRAMES) return;
  m.slowest = Math.max(m.slowest, spent);
  m.recent.push(spent);
  if (m.recent.length > 60) m.recent.shift();
  if (m.frames % 15 === 0) {
    m.canvas.dataset.frameMs = typical(m.recent).toFixed(2);
    m.canvas.dataset.slowestFrameMs = m.slowest.toFixed(2);
  }
}
