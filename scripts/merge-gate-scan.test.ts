/**
 * The security scan fact the merge gate gathers: Snyk's code scan on the head
 * commit, from its own account's latest report and nobody else's
 * (docs/adr/0081-the-gate-waits-for-the-security-scan.md).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { gatherFacts, SCAN } from './merge-gate-facts.ts';
import type { Issue } from './merge-gate-github.ts';
import { boothPull, mergeableBooth, SHA } from './merge-gate-world.ts';

async function gather(change: (routes: Routes) => void) {
  const routes = mergeableBooth();
  change(routes);
  const github = scriptedGitHub(routes);
  const { facts } = await gatherFacts(github.client, boothPull(), routes['GET issues/5'] as Issue);
  return { facts };
}

describe('the security scan', () => {
  const STATUSES = `GET commits/${SHA}/statuses`;
  const scan = (state: string, minutes: number, change: object = {}) => ({
    context: SCAN.context,
    state,
    created_at: new Date(Date.UTC(2026, 11, 1, 11, minutes)).toISOString(),
    creator: { id: SCAN.by },
    ...change,
  });
  const read = async (statuses: object[]) =>
    (await gather((routes) => (routes[STATUSES] = statuses))).facts.scan;

  it.each([
    ['success', 'success'],
    ['pending', 'pending'],
    ['failure', 'failure'],
    ['error', 'error'],
  ] as const)('reads Snyk’s %s as %s', async (state, expected) => {
    expect(await read([scan(state, 5)])).toBe(expected);
  });

  it('takes the latest of Snyk’s reports on the commit, whatever order they come in', async () => {
    expect(await read([scan('pending', 1), scan('success', 2)])).toBe('success');
    expect(await read([scan('failure', 3), scan('pending', 1)])).toBe('failure');
  });

  it('is missing when Snyk hasn’t reported, or only another status has', async () => {
    expect(await read([])).toBe('missing');
    expect(await read([scan('success', 5, { context: 'license/snyk (Tessl)' })])).toBe('missing');
  });

  it('never takes a report of that name from anyone but Snyk’s own account', async () => {
    expect(await read([scan('success', 5, { creator: { id: 1 } })])).toBe('missing');
    expect(await read([scan('success', 5, { creator: null })])).toBe('missing');
    expect(await read([scan('failure', 4), scan('success', 5, { creator: { id: 1 } })])).toBe(
      'failure',
    );
  });
});

describe('the gate workflow and the scan', () => {
  const workflow = readFileSync(
    join(import.meta.dirname, '..', '.github/workflows/auto-merge-booths.yml'),
    'utf8',
  );

  it('may read commit statuses, which a private copy of the repository does not give by default', () => {
    expect(workflow).toMatch(/^ {6}statuses: read$/m);
  });

  it('wakes when Snyk’s code scan reports its result, and for no other status', () => {
    expect(workflow).toMatch(/^ {2}status:$/m);
    expect(workflow).toContain(`github.event.context == '${SCAN.context}'`);
    expect(workflow).toContain("github.event.state != 'pending'");
  });
});
