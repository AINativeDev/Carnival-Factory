import { expect, test } from './coverage';
import { FLAGS } from './support/feature-flags';

/**
 * The unfinished features the live build hides behind feature flags
 * (docs/adr/0046-launch-behind-feature-flags.md) are really gone from the
 * page: each check runs only while its flag is off.
 */

test("no way to ask for a level: no form link on the map or a booth's panel", async ({ page }) => {
  test.skip(FLAGS.levels, "participants' levels are switched on in this build");
  await page.goto('#/booth/jedi4ever');
  await expect(page.locator('.hud.visit')).toBeVisible();
  await expect(page.locator('a[href*="02-your-level"]:visible')).toHaveCount(0);
});

test("the Factory's, the Academy's and the Studio's landmarks open their own rooms, not a new tab", async ({
  page,
  context,
}) => {
  test.skip(FLAGS.levels, 'levels are switched on in this build');
  const canvas = page.locator('.map-canvas');
  let opened = 0;
  context.on('page', () => (opened += 1));
  for (const id of ['the-factory', 'the-academy', 'the-studio']) {
    await page.goto(`#/?attraction=${id}`);
    await expect(canvas).toHaveAttribute('data-selected', `attraction:${id}`);
    await canvas.focus();
    await page.keyboard.press('e');
    await expect(page).toHaveURL(new RegExp(`#/attraction/${id}$`));
    await expect(page.locator('.map-frame')).toHaveAttribute('data-visiting', `attraction:${id}`);
  }
  expect(opened).toBe(0);
});
