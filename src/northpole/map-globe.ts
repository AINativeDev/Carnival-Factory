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
import { inviteFor } from './owners';
import type { MapRun } from './map-state';
import type { FrameBox } from './prompt-spot';
import { globeOn } from './tower';
import type { Spot, Tile } from './world';

/** Whether a spot stands as a tower, with a snow globe on its roof. */
const isTower = (m: MapRun, spot: Spot) =>
  spot.kind === 'attraction' && squareOf(m, spot)?.stall?.landmark === 'tower';

/** The snow globes on the map, one on each tower, in world pixels. */
const globesOf = (m: MapRun) => m.world.spots.filter((spot) => isTower(m, spot)).map(globeOn);

/** The snow globe under `point`, in world pixels, if a tower's is there. */
export function globeAt(m: MapRun, point: Tile) {
  return globesOf(m).find((globe) => Math.hypot(point.x - globe.x, point.y - globe.y) <= globe.r);
}

/** Whether `point`, in world pixels, is on the snow globe of a tower standing on the map. */
export const globeUnder = (m: MapRun, point: Tile) => globeAt(m, point) !== undefined;

/**
 * The room the call to action and a tag need over the globe: world pixels
 * from the globe's top to the prompt's foot, and screen pixels for the prompt.
 */
export const ROOM = { world: 80, screen: 72 };

/**
 * The lowest the camera's centre may look while The Factory's call to action
 * shows, so the whole globe, and the prompt over it, stay in view at `zoom` on
 * a screen `height` high: otherwise the prompt is pushed down onto the globe
 * and a click there opens The Factory instead of shaking it.
 */
export function globeFraming(m: MapRun, zoom: number, height: number) {
  const spot = inviteFor(m.selected, m.near);
  if (!spot || !isTower(m, spot)) return Infinity;
  const globe = globeOn(spot);
  return globe.y - globe.r - ROOM.world - ROOM.screen / zoom + height / 2 / zoom;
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
