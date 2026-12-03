import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { votedIssue } from './assessment-branches.ts';
import { readVote, type Assessor } from './assessment-vote.ts';

/**
 * The assessment's wiring (docs/adr/0082-assessed-by-consensus.md): the
 * workflow wakes for a vote's branch, runs main's own code and nothing a
 * branch brought, and the repository lists each assessor's public key.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/assessment.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');
const assessors = JSON.parse(
  readFileSync(join(import.meta.dirname, 'assessors.json'), 'utf8'),
) as Assessor[];

describe('the assessment workflow', () => {
  it('wakes for a vote’s branch, and on a schedule for a request nobody voted on', () => {
    expect(workflow).toMatch(/push:\n\s+branches: \['assess\/\*\*'\]/);
    expect(workflow).toMatch(/schedule:\n\s+- cron: /);
    expect(votedIssue('refs/heads/assess/5/claude-1')).toBe(5);
  });

  it('runs main’s own code, installs nothing, and keeps the token out of the checkout', () => {
    expect(workflow).toContain('ref: ${{ github.event.repository.default_branch }}');
    expect(workflow).toContain('persist-credentials: false');
    expect(workflow).not.toMatch(/npm (ci|install)/);
    expect(workflow.match(/\n\s+run: .*/g)).toEqual([
      '\n        run: node scripts/assessment-apply.ts',
    ]);
  });

  it('takes nothing from the event into a script', () => {
    for (const script of workflow.split(/\n\s+run: /).slice(1)) expect(script).not.toContain('${{');
    expect(workflow).not.toContain('github.event.head_commit');
    expect(workflow).not.toContain('github.ref');
  });

  it('may write issues, delete the votes’ branches and start the deploy, and nothing else', () => {
    const writes = [...workflow.matchAll(/^\s+([a-z-]+): write$/gm)].map(([, scope]) => scope);
    expect(new Set(writes)).toEqual(new Set(['issues', 'contents', 'actions']));
  });

  it('settles one push at a time, and never drops one that is waiting', () => {
    expect(workflow).toMatch(/concurrency:\n\s+group: assessment\n\s+cancel-in-progress: false/);
  });
});

describe('the listed assessors', () => {
  it('are two or more, each with a name of its own and an ed25519 public key of its own', () => {
    expect(assessors.length).toBeGreaterThanOrEqual(2);
    expect(new Set(assessors.map(({ name }) => name)).size).toBe(assessors.length);
    expect(new Set(assessors.map(({ key }) => key)).size).toBe(assessors.length);
    for (const { name, key } of assessors) {
      expect(name).toMatch(/^[a-z0-9-]+$/);
      // An ed25519 public key in SPKI DER is 44 bytes: 60 characters of base64.
      expect(key).toMatch(/^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/);
    }
  });

  it('are keys a signature can be checked against', () => {
    expect(readVote('{}', 'AAAA', assessors)).toBeUndefined();
  });
});
