import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REPO_URL } from '../settings';

/**
 * The values these modules set as they load: the forms' addresses, the
 * stages' words and the like. Each test loads its module afresh, because
 * mutation testing changes a value set as a module loads only while a test is
 * loading it (docs/adr/0061-mutation-testing.md).
 */
const root = join(import.meta.dirname, '../..');

beforeEach(() => {
  vi.resetModules();
});

describe("the forms' addresses, as they load", () => {
  it('opens each issue form by its own file, waiting or live', async () => {
    const links = await import('./links');
    const forms = {
      '01-your-booth.yml': links.BOOTH_REQUEST_URL,
      '02-your-level.yml': links.LEVEL_REQUEST_URL,
      '05-feedback.yml': links.FEEDBACK_URL,
      '07-report-a-booth.yml': links.REPORT_BOOTH_URL,
    };
    for (const [file, url] of Object.entries(forms)) {
      expect(url).toBe(`${REPO_URL}/issues/new?template=${file}`);
      const live = existsSync(join(root, '.github/ISSUE_TEMPLATE', file));
      expect(live || existsSync(join(root, '.github/issue-templates-later', file)), file).toBe(
        true,
      );
    }
  });

  it('links to how it works and how to run your own, and has no form to keep posted or offer yet', async () => {
    const links = await import('./links');
    expect(links.HOW_IT_WORKS_URL).toBe(`${REPO_URL}/blob/main/docs/how-it-works.md`);
    expect(links.OWN_REPO_URL).toBe(`${REPO_URL}/blob/main/RUN-YOUR-OWN.md`);
    expect(existsSync(join(root, 'docs/how-it-works.md'))).toBe(true);
    expect(existsSync(join(root, 'RUN-YOUR-OWN.md'))).toBe(true);
    expect(links.KEEP_POSTED_URL).toBe('');
    expect(links.keepPostedHref()).toBe('#/keep-posted');
    expect(links.signupOffer()).toBeUndefined();
  });
});

describe('the rest of the map’s rules, as they load', () => {
  it("lists the North Pole's own levels", async () => {
    const { NORTH_POLE_LEVELS } = await import('./north-pole-levels');
    expect(NORTH_POLE_LEVELS).toEqual(['the-factory', 'the-academy', 'the-studio']);
  });

  it('words every stage of a booth being built, and reads each one', async () => {
    const { readPending, STAGE_TEXT } = await import('./construction-sites');
    expect(STAGE_TEXT).toEqual({
      building: 'Being built',
      checks: 'Checks running',
      almost: 'Almost there',
      maintainer: 'Waiting for a maintainer',
    });
    const stages = Object.keys(STAGE_TEXT);
    const entries = stages.map((stage, n) => ({ login: `elf-${n}`, issue: 1, spot: n, stage }));
    expect(readPending(entries).map(({ stage }) => stage)).toEqual(stages);
  });

  it('holds the island to a hundred spots past its booths', async () => {
    const { spotLimit } = await import('./spots');
    expect(spotLimit(3)).toBe(103);
  });
});
