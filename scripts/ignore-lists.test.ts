import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFileInfo } from 'prettier';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// Tessl Launch writes its own files into .cloud-launch/ and .local/ in every
// factory sandbox, and GitHub Actions has neither. If markdownlint or Prettier
// read them, a check fails in the sandbox on what the run wrote, not on the
// agent's change, and nothing in CI would notice the entry had dropped out.
const root = join(import.meta.dirname, '..');
const launchFolders = ['.cloud-launch', '.local'];

/** The markdownlint config's ignores, read with TypeScript's JSONC parser. */
function markdownIgnores(text: string): unknown {
  const parsed: { config?: { ignores?: unknown } } = ts.parseConfigFileTextToJson(
    '.markdownlint-cli2.jsonc',
    text,
  );
  return parsed.config?.ignores;
}

describe("the run's own Launch files", () => {
  it('are left out of markdownlint', () => {
    const text = readFileSync(join(root, '.markdownlint-cli2.jsonc'), 'utf8');
    expect(markdownIgnores(text)).toEqual(expect.arrayContaining(launchFolders));
  });

  // Any JSONC markdownlint reads must not fail the check, block comments too.
  it('reads every comment markdownlint allows', () => {
    const text = '{ /* the sandbox */ "ignores": [".local", // run\n] }';
    expect(markdownIgnores(text)).toEqual(['.local']);
  });

  it.each(launchFolders)('are left out of Prettier: %s', async (folder) => {
    const info = await getFileInfo(join(root, folder, 'notes.md'), {
      ignorePath: join(root, '.prettierignore'),
    });
    expect(info.ignored).toBe(true);
  });

  it('leave Prettier checking the docs', async () => {
    const info = await getFileInfo(join(root, 'docs/glossary.md'), {
      ignorePath: join(root, '.prettierignore'),
    });
    expect(info.ignored).toBe(false);
  });
});
