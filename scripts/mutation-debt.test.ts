import { describe, expect, it } from 'vitest';
import {
  codeSpan,
  DEBT_TITLE,
  debtIssue,
  mergeReports,
  MOST_SHOWN,
  type Mutant,
} from './mutation-debt';

const mutant = (status: string, line: number, replacement?: string): Mutant => ({
  mutatorName: 'StringLiteral',
  status,
  location: { start: { line } },
  ...(replacement === undefined ? {} : { replacement }),
});
const RUN = 'https://github.com/o/r/actions/runs/1';

describe('a change shown as code', () => {
  it('is one line of inline code, capped, that no backtick can break out of', () => {
    expect(codeSpan('a  +\n b')).toBe('`a + b`');
    expect(codeSpan('say `hi`')).toBe("`say 'hi'`");
    expect(codeSpan('x'.repeat(100), 10)).toBe(`\`${'x'.repeat(9)}…\``);
    expect(codeSpan('   ')).toBe('` `');
    expect(codeSpan('  x  ')).toBe('`x`');
    expect(codeSpan('x'.repeat(10), 10)).toBe(`\`${'x'.repeat(10)}\``);
  });
});

describe('the reports of the weekly parts', () => {
  it('come together, each part having mutated its own files', () => {
    const a = { files: { 'src/a.ts': { mutants: [mutant('Killed', 1)] } } };
    const b = { files: { 'scripts/b.ts': { mutants: [] } } };
    expect(Object.keys(mergeReports([a, b]).files)).toEqual(['src/a.ts', 'scripts/b.ts']);
  });
});

describe('the mutation debt issue', () => {
  it('is nothing when every file is at its bar or its frozen debt', () => {
    const report = {
      files: {
        'src/a.ts': { mutants: [mutant('Killed', 1), mutant('Survived', 2)] },
        'src/b.ts': {
          mutants: Array.from({ length: 10 }, (_, n) => mutant(n ? 'Killed' : 'Survived', n)),
        },
      },
    };
    expect(debtIssue(report, { 'src/a.ts': 50 }, RUN)).toBeUndefined();
  });

  it('lists each file under its bar, its score, and the changes the tests miss, by line', () => {
    const report = {
      files: {
        'src/z.ts': {
          mutants: [mutant('Survived', 9, "''"), mutant('Survived', 3), mutant('Killed', 1)],
        },
        'src/a.ts': { mutants: [mutant('Survived', 4, 'false'), mutant('NoCoverage', 5)] },
        'src/fine.ts': { mutants: [mutant('Killed', 1)] },
      },
    };
    const issue = debtIssue(report, {}, RUN) ?? '';
    expect(issue).toMatch(/^The weekly mutation run found 2 files whose tests miss/);
    expect(issue).toContain('Never lower the bar or raise a debt in the baseline');
    expect(issue.indexOf('### `src/a.ts`')).toBeLessThan(issue.indexOf('### `src/z.ts`'));
    expect(issue).toContain('the tests catch 0% of its mutants; it needs 90%');
    expect(issue).toContain('the tests catch 33.3% of its mutants; it needs 90%');
    expect(issue).toContain("- line 3: StringLiteral\n- line 9: StringLiteral → `''`");
    expect(issue).toContain('- line 4: StringLiteral → `false`');
    expect(issue).not.toContain('line 5');
    expect(issue).not.toContain('src/fine.ts');
    expect(issue.endsWith(`The full reports, file by file: ${RUN}`)).toBe(true);
  });

  it('says one file, and lists only the first few changes, pointing to the report for the rest', () => {
    const survivors = Array.from({ length: MOST_SHOWN + 3 }, (_, n) => mutant('Survived', n + 1));
    const issue = debtIssue({ files: { 'src/a.ts': { mutants: survivors } } }, {}, RUN) ?? '';
    expect(issue).toMatch(/^The weekly mutation run found 1 file whose/);
    expect(issue.match(/^- line /gm)).toHaveLength(MOST_SHOWN);
    expect(issue).toContain('- and 3 more in the report');
  });

  it('reads exactly so, for one file with one change missed', () => {
    const report = { files: { 'src/a.ts': { mutants: [mutant('Survived', 7, 'x')] } } };
    expect(debtIssue(report, {}, RUN)).toBe(
      [
        "The weekly mutation run found 1 file whose tests miss too many small changes to the code. Each needs 90% of its changes caught, or the debt it's frozen at in `lint/mutation-baseline.json`.",
        '',
        'Add tests that fail when these changes are made. Never lower the bar or raise a debt in the baseline, and mark a change as one no test can catch only when that is true, with the reason beside it (`// Stryker disable next-line <mutator>: <why>`). That line turns off every change the mutator makes on the line below it (each comparison or array on it, both halves of a `ConditionalExpression`), so the reason must hold for all of them; otherwise move the part no test can catch to its own line, or add a test.',
        '',
        '### `src/a.ts`',
        '',
        'the tests catch 0% of its mutants; it needs 90%',
        '',
        '- line 7: StringLiteral → `x`',
        '',
        `The full reports, file by file: ${RUN}`,
      ].join('\n'),
    );
  });

  it('says nothing more when it lists every change missed', () => {
    const survivors = Array.from({ length: MOST_SHOWN }, (_, n) => mutant('Survived', n + 1));
    const issue = debtIssue({ files: { 'src/a.ts': { mutants: survivors } } }, {}, RUN) ?? '';
    expect(issue).not.toContain('more in the report');
    expect(issue).toContain(`- line ${String(MOST_SHOWN)}: StringLiteral\n\nThe full reports`);
  });

  it('holds an older file to its frozen debt, not the bar', () => {
    const report = {
      files: {
        'src/old.ts': {
          mutants: [mutant('Killed', 1), mutant('Survived', 2), mutant('Survived', 3)],
        },
      },
    };
    expect(debtIssue(report, { 'src/old.ts': 70 }, RUN)).toBeUndefined();
    expect(debtIssue(report, { 'src/old.ts': 60 }, RUN)).toContain('it needs 40%');
  });

  it('keeps one title, so a later run finds the same issue', () => {
    expect(DEBT_TITLE).toBe('Mutation debt: tests that miss changes');
  });
});
