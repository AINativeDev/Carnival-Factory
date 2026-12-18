import { describe, expect, it } from 'vitest';
import { scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { needsCodeOwner, previewVerdict } from './preview-approval.ts';

const SHA = 'a'.repeat(40);
const OWNERS = ['jedi4ever', 'joe'];
const review = (
  login: string,
  state = 'APPROVED',
  commit_id = SHA,
  submitted_at = '2026-12-01T11:30:00Z',
) => ({ user: { login }, state, commit_id, submitted_at });
const file = (filename: string, previous_filename?: string) => ({ filename, previous_filename });
/** Pull request #7 by `login`, changing `files`. */
const world = (files: object[], reviews: object[] = [], login = 'jedi4ever'): Routes => ({
  'GET pulls/7': { user: { login }, changed_files: files.length, labels: [] },
  'GET pulls/7/files': files,
  'GET pulls/7/reviews': reviews,
  'GET issues/7/events': [],
});
const verdict = async (routes: Routes) => {
  const github = scriptedGitHub(routes);
  const said = await previewVerdict(github.client, { number: 7, sha: SHA, owners: OWNERS });
  return { said, asked: github.requests.map(({ path }) => path.split('?')[0]) };
};
const SHARED = [file('carnival/booths/holly/booth.ts'), file('src/northpole/sandbox.ts')];

describe('needsCodeOwner', () => {
  it('lets a change to booths alone through: CODEOWNERS gives them no owner', () => {
    expect(
      needsCodeOwner(['carnival/booths/holly/booth.ts', 'carnival/booths/ivy/README.md']),
    ).toBe(false);
  });

  it('asks for one on anything else, a level and a look-alike folder included', () => {
    for (const path of [
      'src/northpole/sandbox.ts',
      'carnival/levels/holly/level.ts',
      'carnival/attractions/ferris-wheel/attraction.ts',
      'carnival/booths.ts',
      'docs/carnival/booths/holly/booth.ts',
      '.github/workflows/pages.yml',
    ])
      expect(needsCodeOwner(['carnival/booths/holly/booth.ts', path]), path).toBe(true);
  });
});

describe('previewVerdict', () => {
  it('publishes a booth’s preview with nobody approving, and reads no reviews for it', async () => {
    const { said, asked } = await verdict(world([file('carnival/booths/holly/booth.ts')]));
    expect(said).toBe('publish');
    expect(asked).toEqual(['pulls/7', 'pulls/7/files']);
  });

  it('holds the preview of a change to shared code until a code owner approves its head commit', async () => {
    expect((await verdict(world(SHARED))).said).toBe('wait');
    expect((await verdict(world(SHARED, [review('Joe')]))).said).toBe('publish');
  });

  it('counts no approval by the author, of an earlier commit, or by someone who owns nothing', async () => {
    for (const reviews of [
      [review('jedi4ever')],
      [review('joe', 'APPROVED', 'b'.repeat(40))],
      [review('holly')],
      [review('joe'), review('joe', 'CHANGES_REQUESTED')],
    ])
      expect((await verdict(world(SHARED, reviews))).said).toBe('wait');
    expect((await verdict(world(SHARED, [review('joe')], 'Joe'))).said).toBe('wait');
  });

  it('counts no approval from before the branch was force-pushed, whatever commit GitHub says it is of', async () => {
    // GitHub moves a review onto the new head when a force-push leaves the old commit behind.
    const pushed = (reviewedAt: string) => ({
      ...world(SHARED, [review('joe', 'APPROVED', SHA, reviewedAt)]),
      'GET issues/7/events': [
        { event: 'head_ref_force_pushed', created_at: '2026-12-01T12:00:00Z' },
      ],
    });
    expect((await verdict(pushed('2026-12-01T11:59:59Z'))).said).toBe('wait');
    expect((await verdict(pushed('2026-12-01T12:00:01Z'))).said).toBe('publish');
  });

  it('counts, on a held pull request, only an approval given after the hold', async () => {
    const held = (reviewedAt: string, labels = [{ name: 'needs-human' }]) => ({
      ...world(SHARED, [review('joe', 'APPROVED', SHA, reviewedAt)]),
      'GET pulls/7': { user: { login: 'jedi4ever' }, changed_files: SHARED.length, labels },
      'GET issues/7/events': [
        { event: 'labeled', label: { name: 'needs-human' }, created_at: '2026-12-01T12:00:00Z' },
      ],
    });
    expect((await verdict(held('2026-12-01T11:59:59Z'))).said).toBe('wait');
    expect((await verdict(held('2026-12-01T12:00:01Z'))).said).toBe('publish');
    // The hold came off again: the earlier approval stands.
    expect((await verdict(held('2026-12-01T11:59:59Z', []))).said).toBe('publish');
  });

  it('reads a file moved out of a booth at both its paths', async () => {
    const moved = [file('carnival/booths/holly/sandbox.ts', 'src/northpole/sandbox.ts')];
    expect((await verdict(world(moved))).said).toBe('wait');
    const within = [file('carnival/booths/holly/b.ts', 'carnival/booths/holly/a.ts')];
    expect((await verdict(world(within))).said).toBe('publish');
  });

  it('holds a pull request whose files GitHub didn’t all list', async () => {
    const routes = world([file('carnival/booths/holly/booth.ts')]);
    routes['GET pulls/7'] = { user: { login: 'jedi4ever' }, changed_files: 3001, labels: [] };
    expect((await verdict(routes)).said).toBe('wait');
    routes['GET pulls/7'] = { user: { login: 'jedi4ever' }, changed_files: 1, labels: [] };
    expect((await verdict(routes)).said).toBe('publish');
  });

  it('fails, deciding nothing, when GitHub can’t be read', async () => {
    const routes = world(SHARED);
    delete routes['GET pulls/7/reviews'];
    await expect(verdict(routes)).rejects.toThrow('pulls/7/reviews');
  });
});
