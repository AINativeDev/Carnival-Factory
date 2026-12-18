import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  approvalsCountFrom,
  defaultOwners,
  independentApprovers,
  type Review,
} from './merge-policy-approval.ts';

const SHA = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const OWNERS = ['patrick', 'joe', 'stuart'];
const review = (login: string | null, state: string, commit_id = SHA): Review => ({
  user: login === null ? null : { login },
  state,
  commit_id,
});
const approvers = (reviews: Review[], author = 'patrick') =>
  independentApprovers(reviews, { owners: OWNERS, author, sha: SHA, notBefore: undefined });

describe('defaultOwners', () => {
  it('reads the people on the line for everything, in lower case and in order', () => {
    const file = '# Who reviews.\n*  @Patrick @joe-h\t@stuart_c\n\n/carnival/booths/\n';
    expect(defaultOwners(file)).toEqual(['patrick', 'joe-h', 'stuart_c']);
  });

  it('leaves out a team, an email and anything that isn’t a login of its own', () => {
    expect(defaultOwners('* @elves/reviewers joe@example.com @joe')).toEqual(['joe']);
  });

  it('reads no other pattern’s owners, and none when there is no default line', () => {
    expect(defaultOwners('/docs/ @joe\n*.ts @stuart\n# * @patrick')).toEqual([]);
    expect(defaultOwners('')).toEqual([]);
    expect(defaultOwners('*')).toEqual([]);
  });

  it('finds more than one owner in this repository’s own file', () => {
    const file = readFileSync(join(import.meta.dirname, '..', '.github/CODEOWNERS'), 'utf8');
    expect(defaultOwners(file)).toContain('jedi4ever');
    expect(defaultOwners(file).length).toBeGreaterThan(1);
  });
});

describe('independentApprovers', () => {
  it('counts a code owner’s approval of the head commit, whatever the login’s case', () => {
    expect(approvers([review('Joe', 'APPROVED')])).toEqual(['joe']);
  });

  it('lists every approving owner in CODEOWNERS’ order', () => {
    expect(approvers([review('stuart', 'APPROVED'), review('joe', 'APPROVED')])).toEqual([
      'joe',
      'stuart',
    ]);
  });

  it('never counts the author’s own approval', () => {
    expect(approvers([review('Patrick', 'APPROVED')])).toEqual([]);
    expect(approvers([review('joe', 'APPROVED')], 'JOE')).toEqual([]);
  });

  it('counts nobody who isn’t a code owner, and no review without a reviewer', () => {
    expect(approvers([review('holly', 'APPROVED'), review(null, 'APPROVED')])).toEqual([]);
  });

  it('counts no approval of an earlier commit', () => {
    expect(approvers([review('joe', 'APPROVED', OLD)])).toEqual([]);
  });

  it('goes by each owner’s latest stand: a later request for changes or dismissal undoes it', () => {
    expect(approvers([review('joe', 'APPROVED'), review('joe', 'CHANGES_REQUESTED')])).toEqual([]);
    expect(approvers([review('joe', 'APPROVED'), review('joe', 'DISMISSED')])).toEqual([]);
    expect(approvers([review('joe', 'CHANGES_REQUESTED'), review('joe', 'APPROVED')])).toEqual([
      'joe',
    ]);
  });

  it('keeps an approval through the owner’s later plain comment', () => {
    expect(approvers([review('joe', 'APPROVED'), review('joe', 'COMMENTED')])).toEqual(['joe']);
    expect(approvers([review('joe', 'COMMENTED')])).toEqual([]);
  });

  it('counts only an approval given after the time it is told, when it is told one', () => {
    const at = (submitted_at?: string): Review[] => [
      { ...review('joe', 'APPROVED'), submitted_at },
    ];
    const from = (reviews: Review[], notBefore?: string) =>
      independentApprovers(reviews, { owners: OWNERS, author: 'patrick', sha: SHA, notBefore });
    const hold = '2026-12-01T12:00:00Z';
    expect(from(at('2026-12-01T12:00:01Z'), hold)).toEqual(['joe']);
    expect(from(at('2026-12-01T11:59:59Z'), hold)).toEqual([]);
    expect(from(at(hold), hold)).toEqual([]);
    expect(from(at(), hold)).toEqual([]);
    // Told none: when it was approved doesn't matter.
    expect(from(at('2026-12-01T11:59:59Z'))).toEqual(['joe']);
    expect(from(at())).toEqual(['joe']);
  });
});

describe('approvalsCountFrom', () => {
  const forced = (created_at: string) => ({ event: 'head_ref_force_pushed', created_at });
  const held = (created_at: string, event = 'labeled', name = 'needs-human') => ({
    event,
    label: { name },
    created_at,
  });

  it('is nothing for a pull request never force-pushed and not held', () => {
    expect(approvalsCountFrom([], false)).toBeUndefined();
    // A hold that came off again, and another label, bound nothing.
    const past = [held('2026-12-01T10:00:00Z'), held('2026-12-01T10:05:00Z', 'unlabeled')];
    expect(approvalsCountFrom(past, false)).toBeUndefined();
    expect(approvalsCountFrom([held('2026-12-01T10:00:00Z', 'labeled', 'tessl')], false)).toBe(
      undefined,
    );
  });

  it('is the last time its branch was force-pushed', () => {
    const events = [forced('2026-12-01T10:00:00Z'), forced('2026-12-01T11:00:00Z')];
    expect(approvalsCountFrom(events, false)).toBe('2026-12-01T11:00:00Z');
  });

  it('is the last time needs-human went on, while it is held', () => {
    const events = [held('2026-12-01T10:00:00Z'), held('2026-12-01T11:00:00Z')];
    expect(approvalsCountFrom(events, true)).toBe('2026-12-01T11:00:00Z');
    const others = [held('2026-12-01T10:00:00Z', 'labeled', 'tessl')];
    // Held with no record of when: later than any review.
    expect(approvalsCountFrom(others, true)).toBe('9999');
    expect(approvalsCountFrom([forced('2026-12-01T10:00:00Z')], true)).toBe('9999');
  });

  it('is the later of the two', () => {
    const early = '2026-12-01T10:00:00Z';
    const late = '2026-12-01T11:00:00Z';
    expect(approvalsCountFrom([forced(early), held(late)], true)).toBe(late);
    expect(approvalsCountFrom([held(early), forced(late)], true)).toBe(late);
  });
});
