import { describe, expect, it } from 'vitest';
import { keptAssets, passedFullCi, trustedState, type CiRun, type Push } from './pages-state.ts';

const HEAD = 'a'.repeat(40);
const push = (change: Partial<Push> = {}): Push => ({
  activity_type: 'push',
  after: HEAD,
  actor: { id: 41898282 },
  ...change,
});

describe('trustedState', () => {
  it('trusts gh-pages when its last push was this workflow’s own, to the commit checked out', () => {
    expect(trustedState(push(), HEAD)).toBe(true);
    expect(trustedState(push({ activity_type: 'branch_creation' }), HEAD)).toBe(true);
  });

  it('trusts a branch that isn’t there yet: nothing on it can be wrong', () => {
    expect(trustedState(undefined, '')).toBe(true);
  });

  it.each([
    ['someone else pushed last', push({ actor: { id: 70908 } })],
    ['the pusher is unknown', push({ actor: null })],
    ['the last push was forced', push({ activity_type: 'force_push' })],
    ['the last push was to another commit', push({ after: 'b'.repeat(40) })],
  ])('distrusts it when %s', (_why, latest) => {
    expect(trustedState(latest, HEAD)).toBe(false);
  });

  it('distrusts a branch with files but no record of who pushed them', () => {
    expect(trustedState(undefined, HEAD)).toBe(false);
  });
});

describe('keptAssets', () => {
  const today = '2026-12-02';

  it('keeps the list’s well-formed lines dated today or before', () => {
    const list = '2026-12-02 index-Ab3_x.js\n2026-11-28 map-9f.css\n';
    expect(keptAssets(list, today)).toBe(list);
  });

  it('drops a line dated in the future, which would keep its file for ever', () => {
    expect(keptAssets('9999-01-01 planted.js\n2026-12-01 real.js\n', today)).toBe(
      '2026-12-01 real.js\n',
    );
    expect(keptAssets('2026-12-03 tomorrow.js\n', today)).toBe('');
  });

  it('drops anything that isn’t a date and one plain file name', () => {
    const odd = [
      '2026-12-01 ../index.html',
      '2026-12-01 a b.js',
      'yesterday x.js',
      'x 2026-12-01 lead.js',
      '2026-12-01',
      '',
    ];
    expect(keptAssets(odd.join('\n'), today)).toBe('');
  });
});

describe('passedFullCi', () => {
  const run = (change: Partial<CiRun> = {}): CiRun => ({
    id: 10,
    head_sha: HEAD,
    head_branch: 'main',
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    ...change,
  });

  it('passes main’s commit once its push’s or a dispatch’s CI run succeeded', () => {
    expect(passedFullCi([run()], HEAD)).toBe(true);
    expect(passedFullCi([run({ event: 'workflow_dispatch' })], HEAD)).toBe(true);
  });

  it('waits when no full run has checked the commit', () => {
    expect(passedFullCi([], HEAD)).toBe(false);
    for (const other of [
      // A pull request's run may check one booth's folder only, even from a branch called main.
      run({ event: 'pull_request' }),
      run({ head_branch: 'fix-docs' }),
      run({ head_branch: null }),
      run({ head_sha: 'b'.repeat(40) }),
    ])
      expect(passedFullCi([other], HEAD)).toBe(false);
  });

  it.each([
    ['still running', run({ status: 'in_progress', conclusion: null })],
    ['failed', run({ conclusion: 'failure' })],
    ['cancelled', run({ conclusion: 'cancelled' })],
    ['marked a success before it completed', run({ status: 'queued' })],
  ])('waits when the run %s', (_why, latest) => {
    expect(passedFullCi([latest], HEAD)).toBe(false);
  });

  it('goes by the newest full run, in whatever order GitHub lists them', () => {
    const failedLater = run({ id: 12, conclusion: 'failure' });
    expect(passedFullCi([run(), failedLater], HEAD)).toBe(false);
    expect(passedFullCi([failedLater, run()], HEAD)).toBe(false);
    const passedLater = run({ id: 12 });
    const failed = run({ conclusion: 'failure' });
    expect(passedFullCi([failed, passedLater], HEAD)).toBe(true);
    expect(passedFullCi([passedLater, failed], HEAD)).toBe(true);
    // A newer run that isn't a full check of main says nothing about it.
    const pull = run({ id: 15, event: 'pull_request', conclusion: 'failure' });
    expect(passedFullCi([run(), pull], HEAD)).toBe(true);
  });
});
