import { createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { publicKeyOf, readVote } from './assessment-vote.ts';

/**
 * What makes a signed text a sound vote. Every text here is signed by the
 * assessor's own key, so only its content decides: an assessor that was
 * talked into something still can't hand in more than a vote.
 */
const SECRET = generateKeyPairSync('ed25519')
  .privateKey.export({ type: 'pkcs8', format: 'der' })
  .toString('base64');
const LISTED = [{ name: 'claude', key: publicKeyOf(SECRET) }];
const KEY = createPrivateKey({ key: Buffer.from(SECRET, 'base64'), format: 'der', type: 'pkcs8' });

/** What `text` reads as when the listed assessor itself signed it. */
const read = (text: string) =>
  readVote(text, sign(null, Buffer.from(text), KEY).toString('base64'), LISTED);
const HEX = 'f'.repeat(64);
const accept = {
  issue: 5,
  assessor: 'claude',
  request: HEX,
  kind: 'booth',
  at: '2026-12-03T12:00:00.000Z',
  verdict: 'accept',
};
const reads = (change: Record<string, unknown>) => read(JSON.stringify({ ...accept, ...change }));

describe('a sound vote', () => {
  it('is read as it was written', () => {
    expect(reads({})).toEqual(accept);
    expect(reads({ kind: 'level', verdict: 'decline' })).toMatchObject({ kind: 'level' });
  });

  it.each([
    ['what', 160],
    ['proposal', 700],
    ['reason', 300],
    ['instead', 300],
  ])('may carry %s of up to %i characters, and no more', (part, most) => {
    expect(reads({ [part]: 'x'.repeat(most) })).toMatchObject({ [part]: 'x'.repeat(most) });
    expect(reads({ [part]: 'x'.repeat(most + 1) })).toBeUndefined();
    expect(reads({ [part]: 5 })).toBeUndefined();
    expect(reads({ [part]: ['x'] })).toBeUndefined();
  });

  it('may carry up to three options of up to 200 characters each', () => {
    const three = ['a', 'b', 'x'.repeat(200)];
    expect(reads({ options: three })).toMatchObject({ options: three });
    expect(reads({ options: [] })).toMatchObject({ options: [] });
    expect(reads({ options: ['a', 'b', 'c', 'd'] })).toBeUndefined();
    expect(reads({ options: ['a', 'x'.repeat(201)] })).toBeUndefined();
    expect(reads({ options: ['a', 5] })).toBeUndefined();
    expect(reads({ options: [5, 'a'] })).toBeUndefined();
    expect(reads({ options: [['a']] })).toBeUndefined();
    expect(reads({ options: 'ab' })).toBeUndefined();
    expect(reads({ options: { length: 1 } })).toBeUndefined();
    expect(reads({ options: null })).toBeUndefined();
  });

  it.each(['proposal', 'question', 'booth-first'])('may ask with %j', (ask) => {
    expect(reads({ verdict: 'needs-info', ask })).toMatchObject({ ask });
  });
});

describe('a signed text that is no vote', () => {
  it.each([
    ['not JSON', 'accept'],
    ['nothing', 'null'],
    ['a list', '[]'],
    ['a list of one vote', JSON.stringify([accept])],
    ['a word', '"accept"'],
    ['a number', '5'],
    ['empty', '{}'],
  ])('is %s', (_what, text) => {
    expect(read(text)).toBeUndefined();
  });

  it.each<[string, Record<string, unknown>]>([
    ['a field nobody asked for', { label: 'tessl' }],
    ['an issue written as text', { issue: '5' }],
    ['half an issue', { issue: 5.5 }],
    ['no issue', { issue: undefined }],
    ['an assessor that is no name', { assessor: 5 }],
    ['an assessor nobody listed', { assessor: 'mallory' }],
    ['a request that is no text', { request: [HEX] }],
    ['a request too short for a fingerprint', { request: 'f'.repeat(63) }],
    ['a request with more after its fingerprint', { request: `${HEX}0` }],
    ['a request with more before its fingerprint', { request: `0${HEX}` }],
    ['a request in capitals', { request: 'F'.repeat(64) }],
    ['an unknown kind', { kind: 'attraction' }],
    ['no kind', { kind: undefined }],
    ['a time that is no text', { at: ['2026-12-03T12:00:00.000Z'] }],
    // JSON can write an object that cannot be read as text at all, and it must not stop settling.
    ['a time that cannot be read as text', { at: { toString: null } }],
    ['a list of times that cannot be read as text', { at: [{ toString: null }] }],
    ['a time written another way', { at: '2026-12-03 12:00' }],
    ['a time with more after it', { at: '2026-12-03T12:00:00.000Z!' }],
    ['a time with more before it', { at: ' 2026-12-03T12:00:00.000Z' }],
    ['a time in a month there isn’t', { at: '2026-99-03T12:00:00.000Z' }],
    ['a time on a day there isn’t', { at: '2026-02-30T12:00:00.000Z' }],
    ['a time at an hour there isn’t', { at: '2026-12-03T25:00:00.000Z' }],
    ['a time without its thousandths', { at: '2026-12-03T12:00:00Z' }],
    ['a time in another zone', { at: '2026-12-03T13:00:00.000+01:00' }],
    ['a time before year nought', { at: '-000001-12-03T12:00:00.000Z' }],
    ['a time in a year of six digits', { at: '+010000-12-03T12:00:00.000Z' }],
    ['no time', { at: undefined }],
    ['an unknown verdict', { verdict: 'approve' }],
    ['no verdict', { verdict: undefined }],
    ['an unknown way of asking', { ask: 'demand' }],
  ])('has %s', (_what, change) => {
    expect(reads(change)).toBeUndefined();
  });
});

describe('the rules a vote is read by', () => {
  it('are set up as the module loads, and know every verdict, way of asking and field', async () => {
    // Loaded afresh, so its lists of verdicts, asks and fields are made inside this test.
    vi.resetModules();
    const fresh = await import('./assessment-vote.ts');
    const signed = (vote: Record<string, unknown>) => {
      const text = JSON.stringify({ ...accept, ...vote });
      const signature = sign(null, Buffer.from(text), KEY).toString('base64');
      return fresh.readVote(text, signature, LISTED);
    };
    const full = {
      verdict: 'needs-info',
      ask: 'proposal',
      what: 'a robin',
      proposal: 'A robin that hops.',
      options: ['a robin', 'a wren'],
      reason: 'It hops.',
      instead: 'A wren.',
    };
    expect(signed(full)).toEqual({ ...accept, ...full });
    for (const verdict of ['accept', 'needs-info', 'decline'])
      expect(signed({ verdict })).toMatchObject({ verdict });
    for (const ask of ['proposal', 'question', 'booth-first'])
      expect(signed({ verdict: 'needs-info', ask })).toMatchObject({ ask });
    expect(signed({ '': 1 })).toBeUndefined();
    expect(signed({ verdict: '' })).toBeUndefined();
    expect(signed({ ask: '' })).toBeUndefined();
  });
});
