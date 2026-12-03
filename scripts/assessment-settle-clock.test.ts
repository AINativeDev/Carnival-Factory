import { describe, expect, it } from 'vitest';
import { DECISION_MARKER } from './assessment-consensus.ts';
import { requestFingerprint } from './assessment-request.ts';
import { cast, github, minutesAgo, outcome, request } from './test-support/assessment.ts';

/**
 * How long settling waits for a vote before a maintainer is asked
 * (docs/adr/0082-assessed-by-consensus.md): twenty minutes from the first vote
 * on the request as it reads now, or, with none, from its last change. A
 * request waiting on its author has no clock.
 */
const NONE = '#5: for a maintainer, no vote from claude and openai';
const WAITING = '#5: waiting for claude and openai';

/** A request the factory asked about, with what the author has said since. */
function asked(since: { reply?: string; body?: string; updatedAt: string }) {
  const before = request();
  const question = {
    id: 1,
    by: 'factory' as const,
    body: `${DECISION_MARKER}\nWhich is closest?\n<!-- asked:${requestFingerprint(before)} -->`,
  };
  return request({
    labels: ['booth-request', 'needs-info'],
    updatedAt: since.updatedAt,
    ...(since.body === undefined ? {} : { body: since.body }),
    thread:
      since.reply === undefined
        ? [question]
        : [question, { id: 2, by: 'author', body: since.reply }],
  });
}

describe('settle, waiting', () => {
  it('waits for the second vote, touching nothing, until the first is over twenty minutes old', () => {
    const waiting = github(request(), [cast('claude', { at: minutesAgo(20) })]);
    expect([waiting.says(), waiting.did]).toEqual(['#5: waiting for openai', []]);
    const { did, says } = github(request(), [cast('claude', { at: minutesAgo(20.1) })]);
    expect(says()).toBe('#5: for a maintainer, no vote from openai');
    expect(did[0]).toBe('label #5 +needs-human -');
  });

  it('asks a maintainer when no vote came within twenty minutes of the request’s last change', () => {
    expect(outcome(request({ updatedAt: minutesAgo(20.1) }), [])).toBe(NONE);
    expect(outcome(request({ updatedAt: minutesAgo(20) }), [])).toBe(WAITING);
  });

  it('never lets a vote on how the request read start the clock for how it reads now', () => {
    const before = request({ body: 'Something else entirely.' });
    const old = cast('claude', { at: minutesAgo(30) }, before);
    expect(outcome(request(), [old])).toBe(WAITING);
    expect(outcome(request({ updatedAt: minutesAgo(21) }), [old])).toBe(NONE);
  });

  it('never lets another issue’s vote start this one’s clock', () => {
    const other = cast('openai', { issue: 6, at: minutesAgo(30) });
    expect(outcome(request(), [cast('claude'), other])).toBe('#5: waiting for openai');
  });

  it('counts no vote dated ahead of its own clock, so one can’t hold a request back for good', () => {
    const ahead = cast('claude', { at: minutesAgo(-6) });
    expect(outcome(request(), [ahead, cast('openai')])).toBe('#5: waiting for claude');
    expect(outcome(request({ updatedAt: minutesAgo(21) }), [ahead])).toBe(NONE);
    // A little ahead is two clocks that differ, and counts.
    expect(outcome(request(), [cast('claude', { at: minutesAgo(-5) }), cast('openai')])).toBe(
      '#5: accept',
    );
    // Nor does a vote from the future outrank the same assessor's real one.
    const real = cast('claude', { verdict: 'decline', reason: 'x' });
    expect(outcome(request(), [ahead, real, cast('openai')])).toBe(
      '#5: for a maintainer, the assessments differ',
    );
  });

  it('waits on the author for as long as they take to answer', () => {
    expect(outcome(asked({ updatedAt: minutesAgo(500) }), [])).toBe(WAITING);
  });

  it('asks a maintainer when the author answered and no vote came, by a reply or by an edit', () => {
    expect(outcome(asked({ reply: 'The wren.', updatedAt: minutesAgo(21) }), [])).toBe(NONE);
    expect(outcome(asked({ body: 'A wren.', updatedAt: minutesAgo(21) }), [])).toBe(NONE);
    expect(outcome(asked({ reply: 'The wren.', updatedAt: minutesAgo(5) }), [])).toBe(WAITING);
  });

  it('waits for the second vote on an answer like on any request', () => {
    const answer = asked({ reply: 'The wren.', updatedAt: minutesAgo(30) });
    expect(outcome(answer, [cast('claude', { at: minutesAgo(5) }, answer)])).toBe(
      '#5: waiting for openai',
    );
    expect(outcome(answer, [cast('claude', { at: minutesAgo(21) }, answer)])).toBe(
      '#5: for a maintainer, no vote from openai',
    );
  });
});
