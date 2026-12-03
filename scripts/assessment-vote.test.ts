import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  castVote,
  fingerprint,
  publicKeyOf,
  readVote,
  type Assessor,
  type Vote,
} from './assessment-vote.ts';

/** A fresh assessor: its private key as an environment holds it, and its entry as the repository lists it. */
function assessor(name: string): { secret: string; listed: Assessor } {
  const { privateKey } = generateKeyPairSync('ed25519');
  const secret = privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64');
  return { secret, listed: { name, key: publicKeyOf(secret) } };
}
const claude = assessor('claude');
const openai = assessor('openai');
const REQUEST = fingerprint('My booth: a robin', 'A robin that hops along.');
const accept: Vote = {
  issue: 5,
  assessor: 'claude',
  request: REQUEST,
  kind: 'booth',
  at: '2026-12-03T12:00:00.000Z',
  verdict: 'accept',
};

describe('fingerprint', () => {
  it('is the same for the same title and body, and changes with either', () => {
    expect(fingerprint('a', 'b')).toBe(fingerprint('a', 'b'));
    expect(fingerprint('a', 'b')).toMatch(/^[0-9a-f]{64}$/);
    expect(fingerprint('a', 'c')).not.toBe(fingerprint('a', 'b'));
    expect(fingerprint('ab', '')).not.toBe(fingerprint('a', 'b'));
  });
});

describe('a cast vote', () => {
  it('reads back as the vote, for the assessor whose key signed it', () => {
    const cast = castVote(accept, claude.secret);
    expect(readVote(cast.vote, cast.signature, [claude.listed, openai.listed])).toEqual(accept);
  });

  it('keeps the words that vary, each within its limit', () => {
    const decline: Vote = {
      ...accept,
      verdict: 'decline',
      reason: 'it asks for a real person’s likeness',
      instead: 'An original character in the same spirit would work.',
    };
    const cast = castVote(decline, claude.secret);
    expect(readVote(cast.vote, cast.signature, [claude.listed])).toEqual(decline);
  });

  it.each([
    ['another assessor’s key signed it', () => castVote(accept, openai.secret)],
    [
      'its text changed after signing',
      () => {
        const cast = castVote(accept, claude.secret);
        return { ...cast, vote: cast.vote.replace('"accept"', '"decline"') };
      },
    ],
    ['its signature is not one', () => ({ ...castVote(accept, claude.secret), signature: 'nope' })],
    [
      'its assessor is not listed',
      () => castVote({ ...accept, assessor: 'mallory' }, claude.secret),
    ],
  ])('is no vote when %s', (_why, make) => {
    const cast = make();
    expect(readVote(cast.vote, cast.signature, [claude.listed, openai.listed])).toBeUndefined();
  });

  it.each([
    ['not JSON', 'accept'],
    ['a list', '[]'],
    ['an unknown verdict', JSON.stringify({ ...accept, verdict: 'approve' })],
    ['an unknown kind', JSON.stringify({ ...accept, kind: 'attraction' })],
    ['an issue that is no number', JSON.stringify({ ...accept, issue: '5' })],
    ['a request that is no fingerprint', JSON.stringify({ ...accept, request: 'abc' })],
    ['a field nobody asked for', JSON.stringify({ ...accept, label: 'tessl' })],
    ['a reason too long to be a sentence', JSON.stringify({ ...accept, reason: 'x'.repeat(301) })],
    ['options that are not short strings', JSON.stringify({ ...accept, options: ['a', 5] })],
    ['too many options', JSON.stringify({ ...accept, options: ['a', 'b', 'c', 'd'] })],
  ])('is no vote when its text is %s, however it is signed', (_why, text) => {
    const { signature } = castVote(accept, claude.secret);
    expect(readVote(text, signature, [claude.listed])).toBeUndefined();
  });
});
