import { describe, expect, it } from 'vitest';
import { BROKEN_TITLE, brokenBody, type Job } from './main-broken.ts';
import { sameWork } from './ticket-handoff.ts';

const RUN = 'https://github.com/AINativeDev/Carnival-Factory/actions/runs/101';
const job = (name: string, conclusion: string, steps: [string, string][] = []): Job => ({
  name,
  conclusion,
  steps: steps.map(([step, done]) => ({ name: step, conclusion: done })),
});

describe('brokenBody', () => {
  it('names each failed job and its failed steps, and links the run', () => {
    const body = brokenBody(RUN, [
      job('check', 'failure', [
        ['Set up job', 'success'],
        ['Check', 'failure'],
      ]),
      job('smoke', 'failure', [['Run npm run smoke', 'failure']]),
      job('shell', 'success', [['Lint the shell scripts', 'success']]),
    ]);
    expect(body).toContain('- `check`: `Check`\n- `smoke`: `Run npm run smoke`\n');
    expect(body).not.toContain('shell');
    expect(body).toContain(`**The run:** ${RUN}`);
  });

  it('names a job that failed without a failed step, such as one cancelled for its time', () => {
    const body = brokenBody(RUN, [job('smoke', 'timed_out', [['Run npm run smoke', 'cancelled']])]);
    expect(body).toContain('- `smoke` (timed_out)\n');
  });

  it('names a job GitHub lists with no steps and no conclusion yet, such as one that never started', () => {
    expect(brokenBody(RUN, [{ name: 'smoke', conclusion: null }])).toContain(
      '- `smoke` (unfinished)\n',
    );
  });

  it('leaves out a job that was skipped, as the pull-request-only ones are on main', () => {
    const body = brokenBody(RUN, [
      job('preview', 'skipped'),
      job('check', 'failure', [['Check', 'failure']]),
    ]);
    expect(body).not.toContain('preview');
  });

  it('still files a ticket when GitHub lists no failed job', () => {
    expect(brokenBody(RUN, [])).toContain('- see the run\n');
  });

  it('tells the factory not to rewrite a participant’s booth', () => {
    expect(brokenBody(RUN, [])).toMatch(/never rewrite it/);
  });

  it('asks for the same work when the same steps fail in a later run', () => {
    const jobs = [job('check', 'failure', [['Check', 'failure']])];
    const later = RUN.replace('101', '202');
    expect(sameWork(brokenBody(RUN, jobs), brokenBody(later, jobs))).toBe(true);
    expect(
      sameWork(
        brokenBody(RUN, jobs),
        brokenBody(later, [job('smoke', 'failure', [['Smoke', 'failure']])]),
      ),
    ).toBe(false);
  });

  it('keeps one title, so a later run finds the same issue', () => {
    expect(BROKEN_TITLE).toBe('Main is broken: CI fails on main');
  });
});
