import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The main guard's wiring (docs/adr/0076-main-broken-ticket.md): what wakes
 * it, that it decides through `main-broken.ts decide`, and that only that
 * decision files or closes the ticket. guardStep's own tests cover the
 * decision; these keep the workflow from drifting away from it.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/main-guard.yml'),
  'utf8',
);
/** The workflow without its comments: what it runs, not what it says. */
const code = workflow
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');

describe('the main guard workflow', () => {
  it('wakes after CI on main, every two hours, and by hand', () => {
    expect(workflow).toMatch(
      /workflow_run:\n\s+workflows: \[CI\]\n\s+types: \[completed\]\n\s+branches: \[main\]/,
    );
    expect(workflow).toMatch(/schedule:\n\s+- cron: '17 \*\/2 \* \* \*'/);
    expect(workflow).toContain('workflow_dispatch:');
  });

  it('never installs the packages, so a main whose packages are broken still gets its ticket', () => {
    expect(code).not.toMatch(/npm (ci|install)/);
  });

  it('decides from main afresh, never from the event that woke it', () => {
    expect(workflow).toContain('node scripts/main-broken.ts decide >> "$GITHUB_ENV"');
    expect(code).not.toMatch(/github\.event\.workflow_run\.(conclusion|head_sha)/);
  });

  it('files only on the decision to file, and closes only on the decision to close', () => {
    const steps = workflow.split(/\n {6}- /);
    const filing = steps.find((step) => step.includes('ticket-handoff.ts main-broken'));
    const closing = steps.find((step) => step.includes('gh issue close'));
    expect(filing).toContain("if: env.GUARD_STEP == 'file'");
    expect(closing).toContain("if: env.GUARD_STEP == 'close'");
  });
});
