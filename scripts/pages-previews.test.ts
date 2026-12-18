import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Runs the deploy's own step that reconciles the previews
 * (.github/workflows/pages.yml), as the runner's shell would, against a
 * scripted `gh` and `node`: which previews are still on the site once it
 * ends, whatever the lookups on the way answered
 * (docs/adr/0101-previews-of-shared-code-wait-for-a-code-owner.md).
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/pages.yml'),
  'utf8',
);
const from = workflow.indexOf('run: |\n', workflow.indexOf('name: Reconcile the previews'));
const step = workflow
  .slice(from + 'run: |\n'.length, workflow.indexOf('\n      - name: Commit and push gh-pages'))
  .split('\n')
  .map((line) => line.slice(10))
  .join('\n');

const HEAD = 'a'.repeat(40);
const EARLIER = 'b'.repeat(40);

/** `gh` as the step calls it: pull request #7 is open at HEAD, and the rest is scripted. */
const GH = `#!/bin/bash
case "$1 $2" in
  "pr list") [[ "$*" == *"--state open"* ]] && echo "7 ${HEAD}" ;;
  "run list") echo "$BUILD" ;;
  "pr view") [ "$LOOKUP" = fails ] && exit 1; echo "${HEAD}" ;;
  "run download") [[ "$DOWNLOAD" != fails && "$*" == *"--name preview"* ]] || exit 1; mkdir -p "$7"; echo built > "$7/index.html" ;;
esac
`;
/** `node` as the step calls it: the ownership rule passes, and the approval rule says $APPROVAL. */
const NODE = `#!/bin/bash
case "$1" in
  *preview-approval.ts) echo "$APPROVAL" ;;
esac
`;

interface Scripted {
  /** The preview on the site before the run: the commit it shows and the records it has. */
  preview?: { shows: string; records: string[] };
  build?: boolean;
  lookup?: 'answers' | 'fails';
  approval?: string;
  /** Whether the build's files can still be downloaded: GitHub keeps them for 7 days. */
  download?: 'answers' | 'fails';
}

describe('the deploy’s previews step', () => {
  const folders: string[] = [];
  afterEach(() => {
    for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
  });

  /** Runs the step in a folder of its own, and returns what pull request #7's preview is after. */
  function run(scripted: Scripted) {
    const { preview, build = true, lookup = 'answers', approval = 'publish' } = scripted;
    const root = mkdtempSync(join(tmpdir(), 'previews-'));
    folders.push(root);
    const dir = join(root, 'site/previews/pr-7');
    mkdirSync(join(root, 'bin'), { recursive: true });
    for (const [name, script] of [
      ['gh', GH],
      ['node', NODE],
    ] as const) {
      writeFileSync(join(root, 'bin', name), script);
      chmodSync(join(root, 'bin', name), 0o755);
    }
    // The live site's history is there to copy beside each preview, or beside none.
    mkdirSync(join(root, 'site'));
    writeFileSync(join(root, 'site/square-history.json'), '{}');
    if (preview) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'index.html'), 'before');
      for (const record of preview.records) writeFileSync(join(dir, record), `${preview.shows}\n`);
    }
    execFileSync('bash', ['-eo', 'pipefail', '-c', step], {
      cwd: root,
      env: {
        PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}`,
        HOME: root,
        GITHUB_OUTPUT: join(root, 'output'),
        BUILD: build ? '99' : '',
        LOOKUP: lookup,
        APPROVAL: approval,
        DOWNLOAD: scripted.download ?? 'answers',
      },
    });
    const page = join(dir, 'index.html');
    return {
      page: existsSync(page) ? readFileSync(page, 'utf8').trim() : undefined,
      cleared: existsSync(join(dir, '.preview-cleared')),
    };
  }

  const ALL = ['.preview-sha', '.preview-owned', '.preview-cleared'];
  /** A preview placed before the approval rule: it has no record that the rule let it through. */
  const LEGACY = ['.preview-sha', '.preview-owned'];

  it('removes a preview with no approval record even when a lookup then fails', () => {
    const legacy = { shows: HEAD, records: LEGACY };
    expect(run({ preview: legacy, lookup: 'fails' }).page).toBeUndefined();
    // Whichever record is missing, or of another commit.
    for (const records of [['.preview-sha', '.preview-cleared'], ['.preview-cleared'], []])
      expect(
        run({ preview: { shows: HEAD, records }, lookup: 'fails' }).page,
        records.join(' '),
      ).toBe(undefined);
  });

  it('removes it too when its head has no build yet, or moved on', () => {
    expect(run({ preview: { shows: HEAD, records: LEGACY }, build: false }).page).toBeUndefined();
    const earlier = { shows: EARLIER, records: LEGACY };
    expect(run({ preview: earlier, build: false }).page).toBeUndefined();
    expect(run({ preview: earlier, lookup: 'fails' }).page).toBeUndefined();
  });

  it('keeps a preview both rules passed for, of the head or of an earlier commit, when nothing new is known', () => {
    const current = { shows: HEAD, records: ALL };
    expect(run({ preview: current, lookup: 'fails', build: false }).page).toBe('before');
    const earlier = { shows: EARLIER, records: ALL };
    expect(run({ preview: earlier, build: false }).page).toBe('before');
    expect(run({ preview: earlier, lookup: 'fails' }).page).toBe('before');
  });

  it('publishes the head’s build with its records once the approval rule lets it through', () => {
    expect(run({})).toEqual({ page: 'built', cleared: true });
    const legacy = { shows: HEAD, records: LEGACY };
    expect(run({ preview: legacy })).toEqual({ page: 'built', cleared: true });
  });

  it('carries on, changing nothing, when the head’s build can no longer be downloaded', () => {
    const earlier = { shows: EARLIER, records: ALL };
    expect(run({ preview: earlier, download: 'fails' })).toEqual({ page: 'before', cleared: true });
    expect(run({ download: 'fails' }).page).toBeUndefined();
  });

  it('puts a notice in its place, with no record, while it waits for a code owner', () => {
    const waiting = run({ preview: { shows: EARLIER, records: ALL }, approval: 'wait' });
    expect(waiting.page).toContain('a code owner has to approve it first');
    expect(waiting.cleared).toBe(false);
  });

  it('changes nothing on an answer it doesn’t know', () => {
    const earlier = { shows: EARLIER, records: ALL };
    expect(run({ preview: earlier, approval: 'maybe' }).page).toBe('before');
    expect(run({ approval: 'maybe' }).page).toBeUndefined();
  });
});
