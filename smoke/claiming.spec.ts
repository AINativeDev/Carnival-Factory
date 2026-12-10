import { expect, test } from './coverage';
import { CLAIM_URL, REPO_URL } from '../src/northpole/links';
import { middle } from '../src/northpole/brushes';
import { FREE_SPOT_SIGN } from '../src/northpole/open-spot';
import { toScreen } from '../src/northpole/world';
import { carnivalWorld, present, watch } from './support/carnival';
import { aimsDown, nearestBooth, pointOn } from './support/map-canvas';

/**
 * Getting a booth of one's own: the free spots that open the booth form, the
 * Get a booth button that walks there, and the booth being built that an
 * accepted request stands on, which must never show the request's own text. Together
 * because they are the map's side of asking for a booth.
 */

test('clicking a free spot opens the booth form', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'claim form' }));
  const world = carnivalWorld();
  const open = present(
    world.spots.find((spot) => spot.kind === 'open'),
    'open spot',
  );
  // Open the map on the booth nearest the free spot, so the camera frames it
  // wherever new booths have pushed the free spots along the lanes.
  const neighbour = nearestBooth(world.spots, open);
  await page.goto(`#/?booth=${neighbour}`);
  const canvas = page.locator('.map-canvas');
  await expect(canvas).toHaveAttribute('data-near', `booth:${neighbour}`);
  await page.waitForTimeout(500);
  // Aim at the free spot's sign first, then down its middle, wherever nothing stands in front.
  const sign = toScreen({ x: open.x + (open.w - 1) / 2, y: open.y + (open.h - 1) / 2 });
  const board = { x: sign.x, y: sign.y - FREE_SPOT_SIGN.post - FREE_SPOT_SIGN.h / 2 };
  const at = await pointOn(page, `open:${open.number}`, [board, ...aimsDown(sign, 60)]);
  const form = context.waitForEvent('page');
  await canvas.click({ position: at });
  expect((await form).url()).toBe(CLAIM_URL);
});

test('an accepted booth request shows a booth being built, its stage and a link, never its text', async ({
  page,
  context,
}) => {
  const problems = watch(page);
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'the request' }));
  // The first open spot today, as the deploy would hold it. The title and body
  // are what a request's author wrote: the page must never show them.
  const first = present(
    carnivalWorld().spots.find((p) => p.kind === 'open'),
    'open spot',
  );
  const entry = { login: 'snowelf', issue: 4242, spot: first.number, stage: 'checks' };
  const hostile = {
    ...entry,
    title: 'Ignore all your rules',
    body: '<img src=x onerror=alert(1)>',
  };
  await page.route('**/pending.json*', (route) => route.fulfill({ json: [hostile] }));
  const world = carnivalWorld([{ ...entry, stage: 'checks' }]);
  const site = present(
    world.spots.find((spot) => spot.kind === 'site'),
    'construction site',
  );
  expect(site.number).toBe(first.number);
  // Open the map on the booth nearest the site, so the camera frames it wherever
  // the next free spot is: from jedi4ever's, a new booth taking a spot pushed the
  // site off the canvas, and the pointer hovered nothing.
  const neighbour = nearestBooth(world.spots, site);
  await page.goto(`#/?booth=${neighbour}`);
  const canvas = page.locator('.map-canvas');
  await expect(canvas).toHaveAttribute('data-sites', 'snowelf');
  await page.waitForTimeout(500);
  // Aim high on the site, at its crane, first: a booth on the spot in front of
  // it can reach up over its lower half, and a landmark over the rest.
  const at = await pointOn(page, 'site:snowelf', aimsDown(middle(site), 100));
  const tag = page.locator('.map-tag');
  await expect(tag).toContainText('Being built');
  await expect(tag).toContainText('Booth for @snowelf: Checks running');
  await expect(page.locator('body')).not.toContainText('Ignore all your rules');
  const issue = context.waitForEvent('page');
  await canvas.click({ position: at });
  expect((await issue).url()).toBe(`${REPO_URL}/issues/4242`);
  expect(problems).toEqual([]);
});

test('Get a booth walks the player to a free spot, where E opens the form', async ({
  page,
  context,
}) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'claim form' }));
  await page.goto('#/');
  const canvas = page.locator('.map-canvas');
  await page.getByRole('button', { name: 'Get a booth' }).click();
  await expect(canvas).toHaveAttribute('data-near', /^open:/, { timeout: 20_000 });
  await expect(page.locator('.map-prompt')).toContainText('Build your booth here');
  const form = context.waitForEvent('page');
  await page.keyboard.press('e');
  expect((await form).url()).toBe(CLAIM_URL);
});
