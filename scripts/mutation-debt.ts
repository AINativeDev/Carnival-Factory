/**
 * The ticket the weekly mutation run files when a file falls below its bar
 * (docs/adr/0066-mutation-debt-ticket.md): which files, their scores, and the
 * changes the tests miss in each, read from Stryker's reports. The factory
 * builds the fix from it, as from any maintainer's issue, so the text is the
 * spec for that fix: plain, short, and only from our own merged code.
 *
 *   node scripts/mutation-debt.ts > issue.md
 *
 * reads every part's report from reports/parts/<part>/mutation.json, where the
 * workflow downloads them, and prints nothing when every file is at its bar.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BAR, BASELINE_FILE, mutationProblems, scoresOf } from './mutation-score.ts';

/** One change Stryker made: what it was, where, and what the tests made of it. */
export interface Mutant {
  mutatorName: string;
  replacement?: string;
  status: string;
  location: { start: { line: number } };
}

/** Stryker's report, with each mutant's details. */
export interface DetailedReport {
  files: Record<string, { mutants: readonly Mutant[] }>;
}

/** The most surviving changes listed for one file; the report has the rest. */
export const MOST_SHOWN = 8;

/** The issue's title, the same every week, so a later run finds and updates it. */
export const DEBT_TITLE = 'Mutation debt: tests that miss changes';

/** `text` as one line of inline code, capped, with no backticks to break out of it. */
export function codeSpan(text: string, max = 80): string {
  const line = text.replace(/\s+/g, ' ').trim().replaceAll('`', "'");
  const short = line.length > max ? `${line.slice(0, max - 1)}…` : line;
  return `\`${short || ' '}\``;
}

/** Every report's files together: the weekly run's four parts each mutate their own. */
export function mergeReports(reports: readonly DetailedReport[]): DetailedReport {
  // Own properties only, so no key in a report can reach an object's prototype.
  return { files: Object.fromEntries(reports.flatMap((report) => Object.entries(report.files))) };
}

/** The lines for one file under its bar: its problem, then the changes the tests miss, by line. */
function fileSection(file: string, problem: string, mutants: readonly Mutant[]): string[] {
  const survivors = mutants
    .filter((mutant) => mutant.status === 'Survived')
    .sort((a, b) => a.location.start.line - b.location.start.line);
  const shown = survivors.slice(0, MOST_SHOWN).map((mutant) => {
    const line = String(mutant.location.start.line);
    const change = mutant.replacement === undefined ? '' : ` → ${codeSpan(mutant.replacement)}`;
    return `- line ${line}: ${mutant.mutatorName}${change}`;
  });
  const more = survivors.length - shown.length;
  return [
    `### \`${file}\``,
    '',
    problem.slice(file.length + 2),
    '',
    ...shown,
    ...(more > 0 ? [`- and ${String(more)} more in the report`] : []),
    '',
  ];
}

/**
 * The issue for the files under their bar in `report`, or undefined when
 * there are none. `debts` is each older file's frozen debt; `run` is the
 * address of the run, whose artifacts hold the full reports.
 */
export function debtIssue(
  report: DetailedReport,
  debts: Readonly<Record<string, number>>,
  run: string,
): string | undefined {
  // Each file weighed on its own, in name order, so its problem comes with its own mutants.
  const sections = Object.entries(report.files)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([file, entry]) => {
      const one = { files: Object.fromEntries([[file, entry]]) };
      const [problem] = mutationProblems(scoresOf(one), debts, new Set());
      return problem ? [fileSection(file, problem, entry.mutants)] : [];
    });
  if (!sections.length) return undefined;
  const count = sections.length;
  return [
    `The weekly mutation run found ${String(count)} file${count === 1 ? '' : 's'} whose tests miss too many small changes to the code. Each needs ${String(BAR)}% of its changes caught, or the debt it's frozen at in \`${BASELINE_FILE}\`.`,
    '',
    'Add tests that fail when these changes are made. Never lower the bar or raise a debt in the baseline, and mark a change as one no test can catch only when that is true, with the reason beside it (`// Stryker disable next-line <mutator>: <why>`). That line turns off every change the mutator makes on the line below it (each comparison or array on it, both halves of a `ConditionalExpression`), so the reason must hold for all of them; otherwise move the part no test can catch to its own line, or add a test.',
    '',
    ...sections.flat(),
    `The full reports, file by file: ${run}`,
  ].join('\n');
}

/** Where the weekly run downloads each part's report: a fixed folder, so no path comes from outside. */
const PARTS = 'reports/parts';

/* v8 ignore start -- the command line: the disk and the console */
if (process.argv[1]?.endsWith('mutation-debt.ts')) {
  const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
  const parts = existsSync(PARTS) ? readdirSync(PARTS) : [];
  const reports = parts
    .map((part) => join(PARTS, part, 'mutation.json'))
    .filter((file) => existsSync(file))
    .map((file) => readJson(file) as DetailedReport);
  const debts = existsSync(BASELINE_FILE)
    ? (readJson(BASELINE_FILE) as Record<string, number>)
    : {};
  const run = `${process.env.GITHUB_SERVER_URL ?? ''}/${process.env.GITHUB_REPOSITORY ?? ''}/actions/runs/${process.env.GITHUB_RUN_ID ?? ''}`;
  const issue = debtIssue(mergeReports(reports), debts, run);
  if (issue) process.stdout.write(`${issue}\n`);
}
/* v8 ignore stop */
