import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Node's types follow the Node we run (docs/adr/0087-node-types-follow-node.md):
 * types from a newer Node would let code pass the type check and fail when
 * CI or the factory's sandbox runs it.
 */
const read = (file: string): string => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const major = (version: string): string | undefined => /\d+/.exec(version)?.[0];

describe("Node's types", () => {
  it('are for the major version of Node in .nvmrc', () => {
    const packages = JSON.parse(read('package.json')) as {
      devDependencies: Partial<Record<string, string>>;
    };
    const types = packages.devDependencies['@types/node'] ?? '';
    expect(major(types)).toBeDefined();
    expect(major(types)).toBe(major(read('.nvmrc')));
  });

  it('never get a major update from Dependabot', () => {
    expect(read('.github/dependabot.yml')).toMatch(
      /ignore:\n\s+- dependency-name: '@types\/node'\n\s+update-types: \['version-update:semver-major'\]/,
    );
  });
});
