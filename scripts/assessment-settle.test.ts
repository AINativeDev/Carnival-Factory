import { describe, expect, it } from 'vitest';
import type { RequestIssue } from './assessment-request.ts';
import type { Vote } from './assessment-vote.ts';
import { both, cast, github, minutesAgo, outcome, request } from './test-support/assessment.ts';

describe('settle', () => {
  it('accepts when both agree: older requests close, tessl goes on, then the build is announced', () => {
    const { did, says } = github(request(), both(), [3, 5]);
    expect(says()).toBe('#5: accept');
    expect(did).toEqual([
      'list holly booth-request',
      'comment #3 Superseded by #5: your latest ',
      'close #3',
      'label #5 +tessl -',
      'comment #5 Thanks. This fits your booth, ',
      'started #5',
      'drop #5',
    ]);
  });

  it('never closes a newer request of the author’s when an older one is accepted', () => {
    const { did, says } = github(request(), both(), [4, 5, 6, 7]);
    expect(says()).toBe('#5: accept');
    expect(did.filter((write) => write.startsWith('close'))).toEqual(['close #4']);
    expect(did.filter((write) => write.startsWith('comment'))).toHaveLength(2);
  });

  it('asks again when both want more, and keeps the request open', () => {
    const more: Partial<Vote> = {
      verdict: 'needs-info',
      ask: 'question',
      options: ['A robin', 'A wren'],
    };
    const { did, says } = github(request(), both(more));
    expect(says()).toBe('#5: needs-info');
    expect(did).toEqual([
      'label #5 +needs-info -',
      'comment #5 Thanks, this is a lovely idea.',
      'drop #5',
    ]);
  });

  it('declines and closes when both decline, taking needs-info off an answered request', () => {
    const answered = request({ labels: ['booth-request', 'needs-info'] });
    const no: Partial<Vote> = { verdict: 'decline', reason: 'it mocks a real person' };
    const { did, says } = github(answered, both(no, answered));
    expect(says()).toBe('#5: decline');
    expect(did).toEqual([
      'label #5 +declined -needs-info',
      'comment #5 Thanks for the idea. The facto',
      'close #5',
      'drop #5',
    ]);
    const accepted = github(answered, both({}, answered));
    expect([accepted.says(), accepted.did[1]]).toEqual([
      '#5: accept',
      'label #5 +tessl -needs-info',
    ]);
  });

  it('builds nothing when they differ: a maintainer is asked', () => {
    const votes = [cast('claude'), cast('openai', { verdict: 'decline', reason: 'x' })];
    const { did, says } = github(request(), votes);
    expect(says()).toBe('#5: for a maintainer, the assessments differ');
    expect(did).toEqual([
      'label #5 +needs-human -',
      "comment #5 Thanks for this. The factory's",
      'drop #5',
    ]);
  });

  it('tells the author and the maintainer what each assessor would do when it holds a request', () => {
    const votes = [cast('claude'), cast('openai', { verdict: 'decline', reason: 'x' })];
    const split = github(request(), votes);
    split.says();
    expect(split.said).toHaveLength(1);
    expect(split.said[0]?.split('\n').slice(3)).toEqual([
      '- **claude** would build it as a booth, as written.',
      '- **openai** would turn it down: x.',
    ]);
    const late = github(request(), [cast('claude', { at: minutesAgo(21) })]);
    expect(late.says()).toBe('#5: for a maintainer, no vote from openai');
    expect(late.said[0]?.split('\n').slice(3)).toEqual([
      '- **claude** would build it as a booth, as written.',
      '- **openai** gave no answer in time.',
    ]);
    // An earlier vote of the same assessor's is not what it would do now.
    const changed = github(request(), [
      cast('openai', { verdict: 'needs-info', ask: 'booth-first', at: minutesAgo(3) }),
      cast('openai', { verdict: 'decline', reason: 'x' }),
      cast('claude', { verdict: 'needs-info', ask: 'question', options: ['A', 'B'] }),
    ]);
    changed.says();
    expect(changed.said[0]).toContain('- **openai** would turn it down: x.');
    expect(changed.said[0]).not.toContain('once you have a booth');
  });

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
    const answered = request({ labels: ['booth-request', 'needs-info'] });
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

  it('counts each assessor’s latest vote, whatever order they were handed in', () => {
    const earlier = cast('openai', {
      verdict: 'decline',
      reason: 'x',
      at: '2026-12-03T11:55:00.000Z',
    });
    expect(outcome(request(), [cast('openai'), cast('claude'), earlier])).toBe('#5: accept');
  });

  it('never counts a vote on another issue, or one signed by another assessor’s key', () => {
    const waiting = '#5: waiting for openai';
    expect(outcome(request(), [cast('claude'), cast('openai', { issue: 6 })])).toBe(waiting);
    const forged = cast('openai', {}, request(), 'claude');
    expect(outcome(request(), [cast('claude'), forged])).toBe(waiting);
  });

  it('never counts a vote on the request as it read before an edit or a reply', () => {
    const waiting = '#5: waiting for openai';
    const before = request({ body: 'Something else entirely.' });
    expect(outcome(request(), [cast('claude'), cast('openai', {}, before)])).toBe(waiting);
    const replied = request({ thread: [{ id: 1, by: 'author', body: 'The wren, please.' }] });
    expect(outcome(replied, [cast('claude', {}, replied), cast('openai')])).toBe(waiting);
    expect(outcome(replied, both({}, replied))).toBe('#5: accept');
  });

  it('takes an assessor’s vote on the request as it reads now over a later one on how it read', () => {
    const before = request({ body: 'Something else entirely.' });
    const slow = cast('openai', { verdict: 'decline', reason: 'x' }, before);
    const fresh = cast('openai', { at: '2026-12-03T11:58:00.000Z' });
    expect(outcome(request(), [cast('claude'), fresh, slow])).toBe('#5: accept');
  });

  it('asks a maintainer when the agreed vote is for the other kind of request, or has no words', () => {
    const none = '#5: for a maintainer, the agreed vote has no reply to give';
    expect(outcome(request(), both({ kind: 'level' }))).toBe(none);
    expect(outcome(request(), both({ verdict: 'decline' }))).toBe(none);
  });

  it.each<[string, Partial<RequestIssue>]>([
    ['a pull request', { isPull: true }],
    ['closed', { state: 'closed' }],
    ['not a request', { labels: ['feedback'] }],
    ['both kinds of request', { labels: ['booth-request', 'level-request'] }],
    ['already with the factory', { labels: ['booth-request', 'tessl'] }],
    ['already declined', { labels: ['booth-request', 'declined'] }],
    ['already with a maintainer', { labels: ['booth-request', 'needs-human'] }],
  ])('only clears the votes for an issue that is %s', (_why, change) => {
    const issue = request(change);
    const { did, says } = github(issue, both({}, issue));
    expect(says()).toBe('#5: not an open request waiting for its answer');
    expect(did).toEqual(['drop #5']);
  });

  it('only clears the votes for an issue that isn’t there', () => {
    const { did, says } = github(undefined, both());
    expect(says()).toBe('#5: not an open request waiting for its answer');
    expect(did).toEqual(['drop #5']);
  });

  it('settles a level request the same way, and one with no text', () => {
    const level = request({ labels: ['level-request'], body: null });
    const { did, says } = github(level, both({ kind: 'level' }, level));
    expect(says()).toBe('#5: accept');
    expect(did[0]).toBe('list holly level-request');
    expect(did).toContain('comment #5 Thanks. This fits your level, ');
  });
});
