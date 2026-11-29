/**
 * Which of package.json's overrides can go (docs/adr/0068-override-cleanup.md).
 * An override pins a fixed version of a package the tools pull in, until they
 * accept one on their own (ADR 0067). Once every package that pulls it in
 * allows a version the override allows, npm would pick a fixed one without
 * it, so it only forces what's no longer needed. The weekly maintenance run
 * files a ticket to remove those, which the factory builds.
 *
 *   node scripts/override-check.ts > issue.md
 *
 * prints nothing, and exits 0, when every override is still needed.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { intersects, validRange } from 'semver';

/** The issue's title, the same every week, so a later run finds and updates it. */
export const CLEANUP_TITLE = 'Overrides that can go';

/** One package-lock.json entry: what it declares it needs. */
interface LockEntry {
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Who pulls a package in, and the versions it declares it accepts. */
export interface Dependent {
  path: string;
  range: string;
}

/** Every package in the lock that declares `name`, with the range it accepts. */
export function dependentsOf(
  packages: Readonly<Record<string, LockEntry>>,
  name: string,
): Dependent[] {
  return Object.entries(packages).flatMap(([path, entry]) =>
    [entry.dependencies, entry.optionalDependencies, entry.peerDependencies].flatMap((declared) => {
      const range = declared ? new Map(Object.entries(declared)).get(name) : undefined;
      return range === undefined ? [] : [{ path: path || '(this project)', range }];
    }),
  );
}

/** Whether `range` lets npm pick a version `override` allows. A range semver can't read, such as a git address, never does. */
const accepts = (range: string, override: string) =>
  validRange(range) !== null && intersects(range, override);

/** The overrides every dependent already accepts on its own: each with its dependents, by name. */
export function removable(
  overrides: Readonly<Record<string, unknown>>,
  packages: Readonly<Record<string, LockEntry>>,
): { name: string; override: string; dependents: Dependent[] }[] {
  return Object.entries(overrides)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([name, override]) => {
      const dependents = dependentsOf(packages, name);
      const free =
        dependents.length > 0 && dependents.every(({ range }) => accepts(range, override));
      return free ? [{ name, override, dependents }] : [];
    });
}

/** The issue for the overrides that can go, or undefined when every one is still needed. */
export function cleanupIssue(found: ReturnType<typeof removable>, run: string): string | undefined {
  if (!found.length) return undefined;
  return [
    'The weekly maintenance run found overrides in `package.json` that every package pulling them in now accepts on its own (docs/adr/0067-overrides-for-dev-tool-advisories.md). Remove each from `overrides`, run `npm install`, and check that `npm audit` still finds nothing and `npm run check` and `npm run build` pass.',
    '',
    ...found.flatMap(({ name, override, dependents }) => [
      `### \`${name}\`, overridden to \`${override}\``,
      '',
      ...dependents.map(({ path, range }) => `- \`${path}\` accepts \`${range}\``),
      '',
    ]),
    `The run: ${run}`,
  ].join('\n');
}

/* v8 ignore start -- the command line: the disk and the console */
if (process.argv[1]?.endsWith('override-check.ts')) {
  const root = join(import.meta.dirname, '..');
  const read = (file: string): unknown => JSON.parse(readFileSync(join(root, file), 'utf8'));
  const { overrides = {} } = read('package.json') as { overrides?: Record<string, unknown> };
  const { packages } = read('package-lock.json') as { packages: Record<string, LockEntry> };
  const run = `${process.env.GITHUB_SERVER_URL ?? ''}/${process.env.GITHUB_REPOSITORY ?? ''}/actions/runs/${process.env.GITHUB_RUN_ID ?? ''}`;
  const issue = cleanupIssue(removable(overrides, packages), run);
  if (issue) process.stdout.write(`${issue}\n`);
}
/* v8 ignore stop */
