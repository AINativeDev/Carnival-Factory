import { describe, expect, it } from 'vitest';
import { DECISION_MARKER } from './assessment-consensus.ts';
import { briefing } from './assessment-read.ts';
import { requestFingerprint } from './assessment-request.ts';
import { request } from './test-support/assessment.ts';

describe('briefing', () => {
  it('shows an assessor the request and the fingerprint of exactly that', () => {
    const issue = request({ author: 'Holly', thread: [{ id: 1, by: 'author', body: 'A wren.' }] });
    expect(briefing(5, issue)).toEqual({
      request: requestFingerprint(issue),
      number: 5,
      kind: 'booth',
      state: 'open',
      labels: ['booth-request'],
      author: 'holly',
      title: 'My booth: a robin',
      body: 'A robin that hops along.',
      thread: [{ by: 'author', body: 'A wren.' }],
      waitingForAuthor: false,
    });
  });

  it('says a level is one, an issue that is no request is none, and an empty body is no text', () => {
    expect(briefing(5, request({ labels: ['level-request'] })).kind).toBe('level');
    const other = briefing(5, request({ labels: ['feedback'], body: null }));
    expect([other.kind, other.body]).toEqual(['not a booth or level request', '']);
  });

  it('says when the factory asked and the author has changed nothing since', () => {
    const question = {
      id: 1,
      by: 'factory' as const,
      body: `${DECISION_MARKER}\nWhich?\n<!-- asked:${requestFingerprint(request())} -->`,
    };
    const labels = ['booth-request', 'needs-info'];
    expect(briefing(5, request({ labels, thread: [question] })).waitingForAuthor).toBe(true);
    const reply = { id: 2, by: 'author' as const, body: 'The wren.' };
    expect(briefing(5, request({ labels, thread: [question, reply] })).waitingForAuthor).toBe(
      false,
    );
    // Without needs-info nobody is waiting on the author, whatever the thread says.
    expect(briefing(5, request({ thread: [question] })).waitingForAuthor).toBe(false);
  });
});
