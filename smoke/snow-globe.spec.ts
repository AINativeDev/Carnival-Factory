import { expect, test, type Page } from './coverage';
import { worldToScreen } from '../src/northpole/camera-view';
import { globeOn } from '../src/northpole/tower';
import { SOUND_KEY } from '../src/sound-switch';
import { carnivalWorld, present, watch } from './support/carnival';
import { boxOf, cameraOf } from './support/map-canvas';

/**
 * The Factory's snow globe, end to end (docs/specs/attractions.md, ADR 0073):
 * a click on it plays with it instead of going inside, five quick clicks
 * burst it, a click on the tower below it still opens The Factory, and the
 * sound switch is off on a first visit and toggles. At The Factory's own
 * framing, nothing on the page covers the globe, and hovering it says "Shake
 * me". At two laptop sizes and a phone's, since the camera frames the tower
 * differently on each.
 */

const VIEWPORTS = [
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];

/** Where a point of the world is on the page, from the camera the map says it has. */
async function onPage(page: Page, point: { x: number; y: number }) {
  const canvas = page.locator('.map-canvas');
  // Let the camera settle on The Factory first.
  let camera = '';
  while (camera !== (camera = present(await canvas.getAttribute('data-camera'), 'camera'))) {
    await page.waitForTimeout(200);
  }
  const { x, y, zoom } = await cameraOf(canvas);
  const box = await boxOf(canvas);
  return worldToScreen(point, box.width, box.height, { x, y }, zoom);
}

/** The Factory's spot on the map. */
const factory = () =>
  present(
    carnivalWorld().spots.find((spot) => spot.kind === 'attraction' && spot.id === 'the-factory'),
    "The Factory's spot",
  );

for (const viewport of VIEWPORTS) {
  test(`The Factory's snow globe shakes, bursts and keeps the tower's way in (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const problems = watch(page);
    await page.goto('#/?attraction=the-factory');
    const canvas = page.locator('.map-canvas');
    await expect(canvas).toHaveAttribute('data-selected', 'attraction:the-factory');
    await expect(canvas).toHaveAttribute('data-globe', 'still');
    const globe = globeOn(factory());
    const at = await onPage(page, globe);
    const upper = await onPage(page, { x: globe.x, y: globe.y - globe.r / 2 });

    await test.step('the whole globe shows, and nothing on the page sits over it', async () => {
      const box = await boxOf(canvas);
      const top = await onPage(page, { x: globe.x, y: globe.y - globe.r + 3 });
      for (const point of [at, top, upper]) {
        expect(point.y).toBeGreaterThan(0);
        expect(point.y).toBeLessThan(box.height);
        const hit = await page.evaluate(
          ({ x, y }) => document.elementFromPoint(x, y)?.className ?? '',
          { x: box.x + point.x, y: box.y + point.y },
        );
        expect(hit).toBe('map-canvas');
      }
    });

    await test.step('hovering the globe says "Shake me", not The Factory\'s tag', async () => {
      const box = await boxOf(canvas);
      await page.mouse.move(box.x + at.x, box.y + at.y);
      const tag = page.locator('.map-tag');
      await expect(tag).toHaveAttribute('data-spot', 'globe');
      await expect(tag).toHaveText('Shake me');
      await expect(tag).toBeVisible();
    });

    await test.step('a click on the globe shakes it, and stays on the map', async () => {
      await canvas.click({ position: upper });
      await expect(canvas).toHaveAttribute('data-globe', 'wound-1');
      await expect(page).toHaveURL(/#\/\?attraction=the-factory$/);
    });

    await test.step('five quick clicks on its upper part burst it, without leaving the map', async () => {
      for (let n = 0; n < 4; n++) await canvas.click({ position: upper, delay: 10 });
      await expect(canvas).toHaveAttribute('data-globe', 'burst');
      await expect(page).toHaveURL(/#\/\?attraction=the-factory$/);
    });

    await test.step('a click on the tower below the globe still opens The Factory', async () => {
      const below = await onPage(page, { x: globe.x, y: globe.y + globe.r + 60 });
      await canvas.click({ position: below });
      await expect(page).toHaveURL(/#\/(attraction|level)\/the-factory$/);
    });
    expect(problems).toEqual([]);
  });

  test(`the sound switch is off on a first visit, and toggles (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('#/');
    const sound = page.locator('.hud-sound');
    await expect(sound).toHaveText('Sound: off');
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveText('Sound: on');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate((key) => localStorage.getItem(key), SOUND_KEY)).toBe('on');
    await sound.click();
    await expect(sound).toHaveText('Sound: off');
  });
}
