import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The workflow that closes pull requests from outside
 * (.github/workflows/outside-pull-requests.yml) must leave the repository's
 * own robots alone: the factory's tessl/ branches, and Dependabot's updates
 * (ADR 0060), which it once closed the moment they opened.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/outside-pull-requests.yml'),
  'utf8',
);
const condition = workflow.slice(workflow.indexOf('if: >-'), workflow.indexOf('runs-on:'));

describe('closing pull requests from outside', () => {
  it("leaves Dependabot's updates open: its numeric id, on a dependabot/ branch of this repository", () => {
    expect(condition).toContain('github.event.pull_request.user.id == 49699333');
    expect(condition).toContain("startsWith(github.event.pull_request.head.ref, 'dependabot/')");
    // Never by login, which can change hands.
    expect(condition).not.toContain('dependabot[bot]');
  });

  it("leaves the factory's own pull requests open, and only from this repository", () => {
    expect(condition).toContain("startsWith(github.event.pull_request.head.ref, 'tessl/')");
    expect(condition.match(/head\.repo\.full_name == github\.repository/g)).toHaveLength(2);
  });
});
