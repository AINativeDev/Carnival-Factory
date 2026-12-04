import { describe, expect, it } from 'vitest';
import { requestsToSettle } from './assessment-apply.ts';

const issue = (number: number, labels: string[]) => ({
  number,
  labels: labels.map((name) => ({ name })),
});

describe('requestsToSettle', () => {
  it('takes each request with a vote once, lowest first, whatever else is on the branch list', () => {
    const refs = [
      'refs/heads/assess/12/claude-1',
      'refs/heads/assess/5/openai-2',
      'refs/heads/assess/12/openai-3',
      'refs/heads/main',
    ];
    expect(requestsToSettle(refs, [])).toEqual([5, 12]);
  });

  it('adds the open requests with no answer yet, so one without a vote isn’t forgotten', () => {
    const open = [
      issue(9, ['booth-request']),
      issue(8, ['level-request']),
      issue(7, ['booth-request', 'needs-info']),
      issue(6, ['booth-request', 'tessl']),
      issue(4, ['booth-request', 'declined']),
      issue(3, ['booth-request', 'needs-human']),
    ];
    expect(requestsToSettle(['refs/heads/assess/9/claude-1'], open)).toEqual([7, 8, 9]);
  });
});
