/**
 * Reading where things are on the map's canvas, from the attributes the map
 * publishes for its tests: its camera, and the stage inside a square where the
 * square's drawing fills the back wall. Kept apart from the specs because the
 * pointer, the claim and the play tests all aim at the same places.
 */
import type { Locator } from '@playwright/test';
import { expect, type Page } from '../coverage';
import { worldToScreen } from '../../src/northpole/camera-view';
import type { Spot, Tile } from '../../src/northpole/world';
import { booths, present } from './carnival';

/** The canvas's box on the page. */
export async function boxOf(canvas: Locator) {
  return present(await canvas.boundingBox(), 'box for the map canvas');
}

/** Where the map's camera looks, and its zoom, as `data-camera` says. */
export function cameraFrom(camera: string) {
  const [x = NaN, y = NaN, zoom = NaN] = camera.split(',').map(Number);
  return { x, y, zoom };
}

/** Where the map's camera looks now. */
export async function cameraOf(canvas: Locator) {
  return cameraFrom(present(await canvas.getAttribute('data-camera'), 'camera on the map'));
}

/**
 * The stage inside a square, where its drawing fills the back wall, in the
 * page's own pixels: `data-stage` is in the canvas's device pixels.
 */
export async function stageOf(page: Page) {
  const canvas = page.locator('.map-canvas');
  const stage = present(await canvas.getAttribute('data-stage'), 'stage inside the square');
  const [x = NaN, y = NaN, w = NaN, h = NaN] = stage.split(',').map(Number);
  const box = await boxOf(canvas);
  const ratio = await page.evaluate(() => Math.min(2, devicePixelRatio || 1));
  return { x: box.x + x / ratio, y: box.y + y / ratio, w: w / ratio, h: h / ratio };
}

/**
 * The open booth whose spot is nearest `spot`. Opening the map on it frames
 * `spot` too, wherever new booths have pushed the free spots along the lanes.
 */
export function nearestBooth(spots: Spot[], spot: Spot) {
  const away = (other: Spot) => Math.hypot(other.x - spot.x, other.y - spot.y);
  const open = spots.filter((other) => other.kind === 'booth' && booths.includes(other.id ?? ''));
  const nearest = open.reduce<Spot | undefined>(
    (best, other) => (best && away(best) <= away(other) ? best : other),
    undefined,
  );
  return present(nearest?.id, `booth near spot ${spot.number}`);
}

/** Whether a point in the canvas's own pixels falls inside its box, where the pointer can reach it. */
function onCanvas(at: { x: number; y: number }, box: { width: number; height: number }) {
  return at.x >= 0 && at.y >= 0 && at.x <= box.width && at.y <= box.height;
}

/**
 * The first of `aims`, points of the world on screen tried in order, where the
 * mouse makes the map's tag name `spot` (`data-spot`, such as `open:15`), in the
 * canvas's own pixels. Something standing in front, a landmark or a booth, can
 * cover any one point of a spot as new booths move the free spots along the
 * lanes, so a test that hovers or clicks a spot finds a point the map gives it.
 */
export async function pointOn(page: Page, spot: string, aims: readonly Tile[]) {
  const canvas = page.locator('.map-canvas');
  const tag = page.locator('.map-tag');
  const { x, y, zoom } = await cameraOf(canvas);
  const box = await boxOf(canvas);
  for (const aim of aims) {
    const at = worldToScreen(aim, box.width, box.height, { x, y }, zoom);
    if (!onCanvas(at, box)) continue;
    await page.mouse.move(box.x + at.x, box.y + at.y);
    const named = await expect(tag)
      .toHaveAttribute('data-spot', spot, { timeout: 500 })
      .then(
        () => true,
        () => false,
      );
    if (named) return at;
  }
  throw new Error(`no point on the canvas where the map names ${spot}`);
}

/** Points down a spot's middle on screen, from `above` its ground up to the ground, then either side. */
export function aimsDown(centre: Tile, above: number) {
  const aims: Tile[] = [];
  for (const dx of [0, -16, 16])
    for (let up = above; up >= 0; up -= 20) aims.push({ x: centre.x + dx, y: centre.y - up });
  return aims;
}
