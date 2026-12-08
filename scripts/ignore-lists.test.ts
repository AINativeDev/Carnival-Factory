import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFileInfo } from 'prettier';
import { describe, expect, it } from 'vitest';

// Tessl Launch writes its own files into .cloud-launch/ and .local/ in every
// factory sandbox, and GitHub Actions has neither. If markdownlint or Prettier
// read them, a check fails in the sandbox on what the run wrote, not on the
// agent's change, and nothing in CI would notice the entry had dropped out.
const root = join(import.meta.dirname, '..');
const launchFolders = ['.cloud-launch', '.local'];

/** The markdownlint config's ignores, read past its comments and trailing commas. */
function markdownIgnores(): unknown {
  const text = readFileSync(join(root, '.markdownlint-cli2.jsonc'), 'utf8');
  const json = text.replace(/\/\/.*$/gm, '').replace(/,(\s*[\]}])/g, '$1');
  return (JSON.parse(json) as { ignores: unknown }).ignores;
}

describe("the run's own Launch files", () => {
  it('are left out of markdownlint', () => {
    expect(markdownIgnores()).toEqual(expect.arrayContaining(launchFolders));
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
