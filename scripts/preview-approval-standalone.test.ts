import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

/**
 * The deploy asks scripts/preview-approval.ts about every preview, also in a
 * run that leaves main unbuilt and so installs no packages
 * (.github/workflows/pages.yml). The script must load with Node alone, or
 * every new preview is silently skipped.
 */
const ROOT = join(import.meta.dirname, '..');

/** Every file `entry` loads when it runs, by following its imports, and the packages it asks for. */
function loaded(entry: string) {
  const files = new Set<string>();
  const packages = new Set<string>();
  const follow = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    const code = readFileSync(file, 'utf8');
    // A type-only import is gone by the time Node runs the file.
    for (const [, specifier = ''] of code.matchAll(
      /^(?:import|export)\s+(?!type\s)[^;]*?\sfrom\s+'([^']+)'/gm,
    )) {
      if (specifier.startsWith('.')) follow(resolve(dirname(file), specifier));
      else if (!specifier.startsWith('node:')) packages.add(specifier);
    }
  };
  follow(entry);
  return { files: [...files], packages: [...packages] };
}

describe('the preview approval script', () => {
  const entry = join(ROOT, 'scripts/preview-approval.ts');
  const copy = mkdtempSync(join(tmpdir(), 'standalone-'));
  afterAll(() => {
    rmSync(copy, { recursive: true, force: true });
  });

  it('imports nothing from a package, through any file it loads', () => {
    expect(loaded(entry).packages).toEqual([]);
  });

  it('runs where no package is installed', () => {
    for (const file of loaded(entry).files) {
      const to = join(copy, relative(ROOT, file));
      mkdirSync(dirname(to), { recursive: true });
      cpSync(file, to);
    }
    const run = spawnSync('node', [join(copy, 'scripts/preview-approval.ts')], {
      cwd: copy,
      env: { PATH: process.env.PATH },
      encoding: 'utf8',
    });
    // It got as far as its own check of the environment: every import resolved.
    expect(run.stderr).toContain('Set GITHUB_TOKEN, GITHUB_REPOSITORY, PR_NUMBER and HEAD_SHA');
    expect(run.stderr).not.toContain('ERR_MODULE_NOT_FOUND');
  });
});
