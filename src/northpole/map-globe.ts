/**
 * The Factory's snow globe as its own target on the map (issue #337): a
 * click or a tap on it plays with it instead of going inside, as the AI
 * DevCon billboard is a target of its own, and the hover tag stays off it.
 * Each click winds it up, and the fifth bursts it, with a sound if the
 * visitor has switched sound on. The canvas's `data-globe` says how it is,
 * so the smoke test can see.
 */
import { worldToScreen } from './camera-view';
import { clickGlobe, globeState } from './globe-play';
import { squareOf } from './map-labels';
import type { MapRun } from './map-state';
import type { FrameBox } from './prompt-spot';
import { globeOn } from './tower';
import type { Tile } from './world';

/** The snow globes on the map, one on each tower, in world pixels. */
const globesOf = (m: MapRun) =>
  m.world.spots
    .filter((spot) => spot.kind === 'attraction' && squareOf(m, spot)?.stall?.landmark === 'tower')
    .map(globeOn);

/** Whether `point`, in world pixels, is on the snow globe of a tower standing on the map. */
export function globeUnder(m: MapRun, point: Tile) {
  return globesOf(m).some((globe) => Math.hypot(point.x - globe.x, point.y - globe.y) <= globe.r);
}

/**
 * Where each globe is on the screen, for the call to action to keep clear of,
 * so a click on the globe always reaches it.
 */
export function globeBoxes(
  m: MapRun,
  width: number,
  height: number,
  centre: Tile,
  zoom: number,
): FrameBox[] {
  return globesOf(m).map((globe) => {
    const at = worldToScreen(globe, width, height, centre, zoom);
    const r = globe.r * zoom;
    return { x: at.x - r, y: at.y - r, w: r * 2, h: r * 2 };
  });
}

/** A click on the globe, at the latest frame's time: it rocks and winds up, or bursts, and sounds. */
export function shakeGlobe(m: MapRun) {
  const now = m.last ?? 0;
  const heard = clickGlobe(m.globe, now);
  m.globe = heard.play;
  if (heard.burst) m.options.sound?.burst();
  else m.options.sound?.click(heard.wound - 1);
  showGlobe(m, now);
}

/** Says on the canvas how the globe is at `time`: still, wound up and how far, or bursting. */
export function showGlobe(m: MapRun, time: number) {
  const state = globeState(m.globe, time);
  if (m.canvas.dataset.globe !== state) m.canvas.dataset.globe = state;
}
