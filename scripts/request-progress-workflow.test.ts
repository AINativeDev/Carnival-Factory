import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The progress comment's wiring (docs/adr/0080-builders-with-less-access.md):
 * it wakes for a request handed to the factory and for the factory's pull
 * request opening, runs main's own code, and takes the event's values through
 * the environment, never into the script's text.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/request-progress.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');

describe('the request progress workflow', () => {
  it('wakes when a request is handed over and when the factory opens a pull request', () => {
    expect(workflow).toMatch(/issues:\n\s+types: \[labeled\]/);
    expect(workflow).toMatch(/pull_request_target:\n\s+types: \[opened\]/);
    expect(workflow).toContain("github.event.label.name == 'tessl'");
    expect(workflow).toContain("startsWith(github.event.pull_request.head.ref, 'tessl/')");
    expect(workflow).toContain(
      'github.event.pull_request.head.repo.full_name == github.repository',
    );
  });

  it('runs main’s own code and keeps the token out of the checkout', () => {
    expect(workflow).toContain('ref: ${{ github.event.repository.default_branch }}');
    expect(workflow).toContain('persist-credentials: false');
    expect(workflow).not.toMatch(/npm (ci|install)/);
  });

  it('passes event values through the environment, never inside a script', () => {
    const scripts = workflow.split(/\n\s+run: /).slice(1);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) expect(script).not.toContain('${{');
  });

  it('may write issues and nothing else', () => {
    const writes = [...workflow.matchAll(/^\s+([a-z-]+): write$/gm)].map(([, scope]) => scope);
    expect(new Set(writes)).toEqual(new Set(['issues']));
  });

  it('writes one request’s comment at a time, whichever event woke it', () => {
    expect(workflow).toMatch(
      /concurrency:\n\s+group: request-progress\n\s+cancel-in-progress: false/,
    );
  });
});
