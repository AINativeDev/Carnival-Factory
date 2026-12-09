import { describe, expect, it } from 'vitest';
import { DECISION_MARKER } from './assessment-consensus.ts';
import { requestFingerprint } from './assessment-request.ts';
import type { Vote } from './assessment-vote.ts';
import { both, cast, github, request } from './test-support/assessment.ts';

/**
 * One assessor would build a request and the other asks: the author is asked,
 * once (docs/adr/0095-one-assessors-question-goes-to-the-author.md).
 */
describe('settle, when one assessor asks', () => {
  it('puts one assessor’s question to the author when the other would build it', () => {
    const proposal: Partial<Vote> = {
      verdict: 'needs-info',
      ask: 'proposal',
      what: 'a flashing tree',
      proposal: 'A tree that glows.',
    };
    const { did, said, says } = github(request(), [cast('claude'), cast('openai', proposal)]);
    expect(says()).toBe('#5: needs-info');
    expect(did).toEqual([
      'label #5 +needs-info -',
      'comment #5 Thanks, this is a lovely idea.',
      'drop #5',
    ]);
    expect(said[0]).toContain('a flashing tree. Here');
    expect(said[0]).toContain('A tree that glows.');
  });

  it('asks only once: still differing after the author’s answer is for a maintainer', () => {
    const before = request();
    const question = {
      id: 1,
      by: 'factory' as const,
      body: `${DECISION_MARKER}\nWhich is closest?\n<!-- asked:${requestFingerprint(before)} -->`,
    };
    const answered = request({
      labels: ['booth-request', 'needs-info'],
      thread: [question, { id: 2, by: 'author', body: 'The wren.' }],
    });
    const again: Partial<Vote> = { verdict: 'needs-info', ask: 'question', options: ['A', 'B'] };
    const { did, said, says } = github(answered, [
      cast('claude', {}, answered),
      cast('openai', again, answered),
    ]);
    expect(says()).toBe(
      '#5: for a maintainer, the assessments still differ after the author answered',
    );
    expect(did[0]).toBe('label #5 +needs-human -');
    expect(said[0]).toContain('- **openai** would first ask which version you mean.');
    // Both asking again is their agreed answer, and still goes to the author.
    expect(github(answered, both(again, answered)).says()).toBe('#5: needs-info');
  });

  it('asks on the next run when the label went on but the question never did', () => {
    const labelled = request({ labels: ['booth-request', 'needs-info'] });
    const ask: Partial<Vote> = { verdict: 'needs-info', ask: 'question', options: ['A', 'B'] };
    const { did, says } = github(labelled, [
      cast('claude', {}, labelled),
      cast('openai', ask, labelled),
    ]);
    expect(says()).toBe('#5: needs-info');
    expect(did).toEqual([
      'label #5 +needs-info -',
      'comment #5 Thanks, this is a lovely idea.',
      'drop #5',
    ]);
  });
});
