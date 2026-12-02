import { describe, expect, it } from 'vitest';
import { ownershipVerdict } from './check-booth-ownership';

const ana = { login: 'Ana', id: 1, type: 'User' };
const maintainer = { login: 'jedi4ever', id: 70908, type: 'User' };
const factory = { login: 'tessl-app[bot]', id: 2, type: 'Bot' };
// A bot that took Dependabot's login, but not its id.
const otherBot = { login: 'dependabot[bot]', id: 3, type: 'Bot' };
const dependabot = { login: 'dependabot[bot]', id: 49699333, type: 'Bot' };
const actions = { login: 'github-actions[bot]', id: 41898282, type: 'Bot' };
/** An issue as the API gives it: open and handed to the factory, unless a test says otherwise. */
const handedOver = (user: object, change: object = {}) => ({
  user,
  state: 'open',
  labels: [{ name: 'tessl' }],
  ...change,
});

/** The repository's API as a table of answers; anything else is an error, as `need` makes it. */
function api(answers: Record<string, unknown>) {
  return <T>(path: string): Promise<T> =>
    path in answers
      ? Promise.resolve(answers[path] as T)
      : Promise.reject(new Error(`GET ${path} answered HTTP 404`));
}

/** Pull request 7 by `user`, with this body, changing these files on one page. */
const pullRequest = (user: object, files: object[], body: string | null = null) => ({
  'pulls/7': { user, body, changed_files: files.length },
  'pulls/7/files?per_page=100&page=1': files,
});

describe('ownershipVerdict', () => {
  it("passes a person's pull request inside their own booth and level, renames included", async () => {
    const read = api(
      pullRequest(ana, [
        { filename: 'carnival/booths/ana/booth.ts' },
        { filename: 'carnival/levels/ana/level.ts', previous_filename: 'carnival/booths/ana/x.ts' },
      ]),
    );
    expect(await ownershipVerdict(read, 'o/r', '7')).toEqual({
      lines: ['Every change is inside the booth or level of @ana, or @ana is a maintainer.'],
      failed: false,
    });
  });

  it('fails each file outside the booth, including the old path of a rename', async () => {
    const read = api(
      pullRequest(ana, [
        { filename: 'carnival/booths/ana/booth.ts', previous_filename: 'src/main.ts' },
        { filename: 'carnival/booths/bob/booth.ts' },
      ]),
    );
    const verdict = await ownershipVerdict(read, 'o/r', '7');
    expect(verdict.failed).toBe(true);
    expect(verdict.lines).toEqual([
      expect.stringMatching(/^::error file=src\/main.ts,title=Outside your booth::.*@ana/),
      expect.stringMatching(/^::error file=carnival\/booths\/bob\/booth.ts,/),
    ]);
  });

  it('reads every page of files, and fails when GitHub listed fewer than changed', async () => {
    const page = Array.from({ length: 100 }, (_, n) => ({
      filename: `carnival/booths/ana/f${n}.ts`,
    }));
    const read = api({
      'pulls/7': { user: ana, body: null, changed_files: 3001 },
      'pulls/7/files?per_page=100&page=1': page,
      'pulls/7/files?per_page=100&page=2': [{ filename: 'carnival/booths/ana/last.ts' }],
    });
    const verdict = await ownershipVerdict(read, 'o/r', '7');
    expect(verdict).toEqual({
      lines: [expect.stringContaining('changes 3001 files and GitHub listed only 101')],
      failed: true,
    });
  });

  it("holds the factory's pull request to the booth of the issue's author", async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(ana),
      'issues/4/events?per_page=100&page=1': [
        { event: 'labeled', label: { name: 'tessl' }, actor: { id: 1 } },
      ],
    });
    const verdict = await ownershipVerdict(read, 'o/r', '7');
    expect(verdict.failed).toBe(true);
    expect(verdict.lines[0]).toContain('This pull request is for @ana');
  });

  it("lets the factory change anything for a participant's issue a maintainer approved", async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(ana),
      'issues/4/events?per_page=100&page=1': [
        { event: 'labeled', label: { name: 'tessl' }, actor: { id: 70908 } },
      ],
    });
    expect(await ownershipVerdict(read, 'o/r', '7')).toEqual({
      lines: ['A maintainer approved #4 for the factory, so it may change any file.'],
      failed: false,
    });
  });

  it('lets the factory change anything for a ticket our own workflow filed and handed over', async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(actions),
      'issues/4/events?per_page=100&page=1': [
        { event: 'labeled', label: { name: 'main-broken' }, actor: { id: 41898282 } },
        { event: 'labeled', label: { name: 'tessl' }, actor: { id: 41898282 } },
      ],
    });
    expect(await ownershipVerdict(read, 'o/r', '7')).toEqual({
      lines: ['Our own workflow filed #4 for the factory, so it may change any file.'],
      failed: false,
    });
  });

  it('holds a ticket our workflow filed but someone else handed over, as any bot issue', async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(actions),
      'issues/4/events?per_page=100&page=1': [
        { event: 'labeled', label: { name: 'tessl' }, actor: { id: 1 } },
      ],
    });
    expect((await ownershipVerdict(read, 'o/r', '7')).lines[0]).toContain('No booth owner');
  });

  it('takes an issue as handed over when tessl is one of several labels', async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(maintainer, {
        labels: [{ name: 'booth-request' }, { name: 'tessl' }],
      }),
    });
    expect((await ownershipVerdict(read, 'o/r', '7')).failed).toBe(false);
  });

  it.each([
    ['is closed', { state: 'closed' }],
    ['was never handed to the factory', { labels: [{ name: 'booth-request' }] }],
  ])("fails the factory's pull request when the issue it names %s", async (_why, change) => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(maintainer, change),
    });
    expect(await ownershipVerdict(read, 'o/r', '7')).toEqual({
      lines: [
        '::error title=Not with the factory::#4 is closed or does not carry the tessl label, so this pull request is for nobody. A factory pull request is for an open issue handed to the factory.',
      ],
      failed: true,
    });
  });

  it("lets the factory change anything for a maintainer's own issue, without reading its events", async () => {
    const read = api({
      ...pullRequest(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
      'issues/4': handedOver(maintainer),
    });
    expect((await ownershipVerdict(read, 'o/r', '7')).failed).toBe(false);
  });

  it('finds no owner for another bot, for a factory pull request without an issue, or one linking a pull request', async () => {
    const noOwner = /^::error title=No booth owner::/;
    const bot = api(pullRequest(otherBot, [{ filename: 'package.json' }]));
    expect((await ownershipVerdict(bot, 'o/r', '7')).lines[0]).toMatch(noOwner);
    const unlinked = api(pullRequest(factory, [{ filename: 'carnival/booths/ana/booth.ts' }]));
    expect((await ownershipVerdict(unlinked, 'o/r', '7')).lines[0]).toMatch(noOwner);
    const toPull = api({
      ...pullRequest(factory, [{ filename: 'carnival/booths/ana/booth.ts' }], 'Closes #5'),
      'issues/5': { user: ana, pull_request: {} },
    });
    const verdict = await ownershipVerdict(toPull, 'o/r', '7');
    expect(verdict).toEqual({ lines: [expect.stringMatching(noOwner)], failed: true });
  });

  it("passes Dependabot's own pull request when it changes only the packages and the workflows", async () => {
    const read = api(
      pullRequest(dependabot, [
        { filename: 'package.json' },
        { filename: 'package-lock.json' },
        { filename: '.github/workflows/ci.yml' },
      ]),
    );
    expect(await ownershipVerdict(read, 'o/r', '7')).toEqual({
      lines: [
        'Dependabot changes only the packages and the workflows, for a maintainer to review.',
      ],
      failed: false,
    });
    const further = api(pullRequest(dependabot, [{ filename: 'src/main.ts' }]));
    expect((await ownershipVerdict(further, 'o/r', '7')).failed).toBe(true);
  });
});
