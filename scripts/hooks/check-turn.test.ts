/**
 * The Stop hook's feedback word for word: what it runs, in what order, and
 * what it tells the agent when a project check or a square's craft fails.
 */
import { describe, expect, it } from 'vitest';
import { changesTheProject, touchedSquares, turnFeedback } from './check-turn';
import type { Ran } from './checks-for-file';

const ok: Ran = { status: 0, stdout: '', stderr: '' };
const codeChanged: Ran = { status: 0, stdout: ' M src/main.ts\n', stderr: '' };

/** A runner answering each command from `answers`, recording what it ran; git sees a code change unless told otherwise. */
function runner(answers: Record<string, Ran>) {
  const ran: string[] = [];
  const run = (command: string, args: string[]): Ran => {
    const line = [command, ...args].join(' ');
    ran.push(line);
    return answers[line] ?? (command === 'git' ? codeChanged : ok);
  };
  return { ran, run };
}

/** What git status says when only the run's own files changed. */
const runFilesOnly: Ran = {
  status: 0,
  stdout: '?? .cloud-launch/\n?? launch-result.json\n?? .local/\n M .local/notes.md\n',
  stderr: '',
};

describe('turnFeedback', () => {
  it('asks git what changed, then runs each project check, and nothing more', () => {
    const { ran, run } = runner({});
    expect(turnFeedback(false, run)).toBeUndefined();
    expect(ran).toEqual([
      'git status --porcelain --untracked-files=all',
      'npx tsc --noEmit',
      'npx knip',
      'npx vitest run',
    ]);
  });

  it('lets a turn that changed nothing end, without the install check or the project checks', () => {
    for (const changes of [ok, runFilesOnly]) {
      const { ran, run } = runner({ 'git status --porcelain --untracked-files=all': changes });
      expect(turnFeedback(false, run, 'Run npm install')).toBeUndefined();
      expect(ran).toEqual(['git status --porcelain --untracked-files=all']);
    }
  });

  it('still asks for the install when a turn changed a file, tracked or untracked', () => {
    for (const stdout of [' M src/main.ts', '?? notes.md', 'D  docs/glossary.md']) {
      const { ran, run } = runner({
        'git status --porcelain --untracked-files=all': { status: 0, stdout, stderr: '' },
      });
      expect(turnFeedback(false, run, 'Run npm install')).toBe('Run npm install');
      expect(ran).toEqual(['git status --porcelain --untracked-files=all']);
    }
  });

  it('runs every project check when a turn changed a file beside the run’s own', () => {
    const { ran, run } = runner({
      'git status --porcelain --untracked-files=all': {
        ...runFilesOnly,
        stdout: `${runFilesOnly.stdout}?? notes.md`,
      },
    });
    expect(turnFeedback(false, run)).toBeUndefined();
    expect(ran).toEqual([
      'git status --porcelain --untracked-files=all',
      'npx tsc --noEmit',
      'npx knip',
      'npx vitest run',
    ]);
  });

  it('gives each failing check’s name and its output, trimmed', () => {
    const { run } = runner({
      'npx tsc --noEmit': { status: 2, stdout: '  a.ts: bad\n', stderr: 'b.ts: worse \n' },
      'npx vitest run': { status: 1, stdout: '', stderr: '1 failed' },
    });
    expect(turnFeedback(false, run)).toBe(
      'Not done yet: these project checks fail.\n\nTypes:\na.ts: bad\nb.ts: worse\n\nTests:\n1 failed',
    );
  });

  it('keeps the last 4000 characters of a long output', () => {
    const output = `${'x'.repeat(10)}${'y'.repeat(4000)}`;
    const { run } = runner({ 'npx knip': { status: 1, stdout: output, stderr: '' } });
    expect(turnFeedback(false, run)).toBe(
      `Not done yet: these project checks fail.\n\nUnused code (Knip):\n${'y'.repeat(4000)}`,
    );
  });

  it('checks the craft of the squares changed, and gives its report trimmed', () => {
    const { ran, run } = runner({
      'git status --porcelain --untracked-files=all': {
        status: 0,
        stdout: ' M carnival/booths/bo/booth.ts\n M carnival/booths/ana/booth.ts',
        stderr: '',
      },
      'node scripts/craft/check-square.ts carnival/booths/ana carnival/booths/bo': {
        status: 1,
        stdout: '\ncarnival/booths/ana: untested\n',
        stderr: 'ignored',
      },
    });
    expect(turnFeedback(false, run)).toBe(
      'Not done yet: these project checks fail.\n\nCraft of the squares you changed:\ncarnival/booths/ana: untested',
    );
    expect(ran.at(-1)).toBe(
      'node scripts/craft/check-square.ts carnival/booths/ana carnival/booths/bo',
    );
  });
});

describe('changesTheProject', () => {
  it('ignores only the run’s own files', () => {
    expect(changesTheProject(ok)).toBe(false);
    expect(changesTheProject(runFilesOnly)).toBe(false);
    expect(changesTheProject({ ...ok, stdout: 'R  .local/a -> .cloud-launch/a\n\n' })).toBe(false);
  });

  it('knows the run’s own files when git quotes them or prints a symlinked folder', () => {
    for (const line of [
      ' M ".local/caf\\303\\251.md"',
      '?? ".cloud-launch/a b.json"',
      'R  ".local/a b" -> ".local/c d"',
      'R  ".local/a -> b" -> .local/c',
      'C  .local/c -> ".local/a -> b"',
      'R  .local/a\u00a0b -> .local/c\u3000d',
      '?? .local/ReadMe.md',
      ' M .local/Copy.md\n   \n',
      '?? .local',
      '?? .cloud-launch',
    ])
      expect(changesTheProject({ status: 0, stdout: line, stderr: '' }), line).toBe(false);
  });

  it('counts anything else, however close its name', () => {
    for (const line of [
      '?? .cloud-launch-x/a.json',
      '?? .cloud-launchy',
      '?? docs/.cloud-launch/a.json',
      '?? launch-result.json.bak',
      '?? scripts/launch-result.json',
      '?? .localrc',
      '?? .locals/a.ts',
      'R  src/main.ts -> .local/main.ts',
      'R  .local/main.ts -> src/main.ts',
      ' C .local/main.ts -> src/main.ts',
      '?? launch-result.json -> .local/a',
      '?? "src/a b.ts"',
      '?? ".localrc x"',
      '?? "x.local/a b"',
      '?? .local"',
      'R  ".local/a -> b" -> src/c',
      'R  ".local/a -> b" -> "src/x -> .local"',
      'R  .local/a',
      'R  .local/a\u00a0b -> src/c',
      '?? launch-result.json""',
      '?? ".local/a"b',
    ])
      expect(changesTheProject({ status: 0, stdout: line, stderr: '' }), line).toBe(true);
  });

  it('counts a git status that failed as a change, so the checks still run', () => {
    expect(changesTheProject({ status: 128, stdout: '', stderr: 'not a git repository' })).toBe(
      true,
    );
    expect(changesTheProject({ status: null, stdout: '', stderr: '' })).toBe(true);
  });
});

describe('touchedSquares', () => {
  it('finds only squares at the top of the tree', () => {
    const porcelain = [
      ' M docs/carnival/booths/ana/booth.ts',
      ' M docs/carnival/levels/bo/squares/hut/square.ts',
    ].join('\n');
    expect(touchedSquares(porcelain)).toEqual([]);
  });
});
