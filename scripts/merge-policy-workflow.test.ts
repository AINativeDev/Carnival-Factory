import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { triggersOf } from './workflow-triggers.ts';

/**
 * What the merge policy's two workflows may do (docs/specs/merge-policy.md).
 * The status is only worth requiring while the job that posts it can do
 * nothing else, and while no pull request's copy of a workflow can post it.
 */
const read = (name: string) =>
  readFileSync(join(import.meta.dirname, '..', '.github/workflows', name), 'utf8');
const reporter = read('merge-policy.yml');
const wake = read('merge-policy-wake.yml');
/** Every `scope: level` line under a `permissions:` key, wherever it is. */
const grants = (workflow: string) =>
  [...workflow.matchAll(/^ +([a-z-]+): (read|write)$/gm)].map(([, scope, level]) => [scope, level]);

describe('the merge policy’s reporter', () => {
  it('may write a commit status, and read the rest: no merge, label, comment or deploy', () => {
    expect(reporter).toMatch(/^permissions: \{\}$/m);
    expect(grants(reporter)).toEqual([
      ['contents', 'read'],
      ['pull-requests', 'read'],
      ['issues', 'read'],
      ['checks', 'read'],
      ['actions', 'read'],
      ['statuses', 'write'],
    ]);
  });

  it('starts only on events that run main’s own copy of it', () => {
    expect(triggersOf(reporter)).toEqual([
      'workflow_run',
      'pull_request_target',
      'issues',
      'issue_comment',
      'check_run',
      'status',
      'schedule',
      'workflow_dispatch',
    ]);
    expect(reporter).toContain("github.ref == 'refs/heads/main'");
  });

  it('hears of a review, and of each required workflow finishing, through workflow_run', () => {
    expect(reporter).toContain(
      '    workflows: [CI, Preview build, Booth ownership, Merge policy wake]',
    );
    expect(wake).toMatch(/^name: Merge policy wake$/m);
  });

  it('runs the runner once, with the workflow’s own token', () => {
    expect(reporter.match(/^ {6}- run: node .*$/gm)).toEqual([
      '      - run: node scripts/report-merge-policy.ts',
    ]);
    expect(reporter).toContain('          GITHUB_TOKEN: ${{ github.token }}');
  });
});

describe('the wake workflow', () => {
  it('starts on a review, with no permissions, no token and nothing checked out', () => {
    expect(triggersOf(wake)).toEqual(['pull_request_review']);
    expect(wake).toMatch(/^permissions: \{\}$/m);
    expect(grants(wake)).toEqual([]);
    expect(wake).not.toMatch(/uses:|token|secrets\.|\$\{\{/);
  });
});
