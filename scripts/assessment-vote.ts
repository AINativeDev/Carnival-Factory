/**
 * One assessor's vote on a booth or level request
 * (docs/adr/0082-assessed-by-consensus.md). Each request is assessed by more
 * than one model, each in its own Tessl environment with a signing key no
 * other run has. An assessor can't write to the issue: it hands in a vote, a
 * small JSON text and its signature, and a workflow applies the decision only
 * when every assessor's vote agrees (scripts/assessment-consensus.ts).
 *
 * The signature is what makes a vote one assessor's: every agent acts on
 * GitHub as the same bot, so nothing else tells whose vote a file is. Only the
 * public keys are in the repository (scripts/assessors.json).
 */
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';

/** An assessor as the repository lists it: its name, and its public key (SPKI DER, base64). */
export interface Assessor {
  name: string;
  key: string;
}

/** What an assessor decided, and the few words of its reply that vary. */
export interface Vote {
  issue: number;
  assessor: string;
  /** The fingerprint of the request as it assessed it, so an edit or a reply since makes the vote stale. */
  request: string;
  kind: 'booth' | 'level';
  /** When it was cast, signed with the rest so a vote can't be made to look newer or older. */
  at: string;
  verdict: 'accept' | 'needs-info' | 'decline';
  /** For needs-info: a proposal, a question, or a level waiting for its author's booth. */
  ask?: 'proposal' | 'question' | 'booth-first';
  what?: string;
  proposal?: string;
  options?: string[];
  reason?: string;
  instead?: string;
}

/** The longest each varying part may be: a few words, a sentence, a short paragraph. */
const LIMITS = { what: 160, proposal: 700, reason: 300, instead: 300, option: 200 } as const;
const VERDICTS = ['accept', 'needs-info', 'decline'];
const ASKS = ['proposal', 'question', 'booth-first'];
/**
 * Whether a value is a moment as `Date.toISOString` writes it: a real one, in
 * the one spelling, in a year of four digits, so times sort as text and
 * settling can count from them.
 */
const isMoment = (value: unknown) => {
  // Read as text with no check that it is one: only a string can equal what toISOString writes.
  const text = String(value);
  return (
    /^\d{4}-/.test(text) &&
    !Number.isNaN(Date.parse(text)) &&
    new Date(text).toISOString() === value
  );
};
const FIELDS = new Set([
  'issue',
  'assessor',
  'request',
  'kind',
  'at',
  'verdict',
  'ask',
  ...Object.keys(LIMITS),
  'options',
]);

/**
 * A comment that is part of what an assessor reads: one of the author's, or
 * one of the factory's own replies. Anyone else's is not part of the request.
 */
export interface ThreadEntry {
  id: number;
  by: 'author' | 'factory';
  body: string;
}

/**
 * A request's fingerprint: its title, its body, and its thread, as GitHub
 * gives them. Every reply the factory posts changes it, so a vote counts for
 * one round of an assessment and never for a later one.
 */
export function fingerprint(title: string, body: string, thread: readonly ThreadEntry[]): string {
  return createHash('sha256')
    .update(JSON.stringify([title, body, thread.map((entry) => [entry.id, entry.by, entry.body])]))
    .digest('hex');
}

const short = (value: unknown, max: number) =>
  value === undefined || (typeof value === 'string' && value.length <= max);

/** What a text says as JSON, or undefined when it isn't JSON. */
function parsed(text: string): unknown {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    // Not JSON, so it stays undefined: a catch that said so would be a change no test could catch.
  }
  return value;
}

/** A vote's text as a vote, when it is exactly one: every field known, of its kind and within its limit. */
function parseVote(text: string): Vote | undefined {
  const value = parsed(text);
  // Anything but an object has none of a vote's fields, so it fails the checks below like any other.
  const vote = Object(value) as Record<string, unknown>;
  const options = vote.options;
  const sound =
    Object.keys(vote).every((key) => FIELDS.has(key)) &&
    Number.isSafeInteger(vote.issue) &&
    typeof vote.request === 'string' &&
    /^[0-9a-f]{64}$/.test(vote.request) &&
    (vote.kind === 'booth' || vote.kind === 'level') &&
    isMoment(vote.at) &&
    VERDICTS.includes(vote.verdict as string) &&
    (vote.ask === undefined || ASKS.includes(vote.ask as string)) &&
    short(vote.what, LIMITS.what) &&
    short(vote.proposal, LIMITS.proposal) &&
    short(vote.reason, LIMITS.reason) &&
    short(vote.instead, LIMITS.instead) &&
    (options === undefined ||
      (Array.isArray(options) &&
        options.length <= 3 &&
        options.every((option) => typeof option === 'string' && option.length <= LIMITS.option)));
  return sound ? (value as Vote) : undefined;
}

/** The public key that goes with an assessor's private key (PKCS8 DER, base64), as the repository lists it. */
export function publicKeyOf(secret: string): string {
  const key = createPrivateKey({
    key: Buffer.from(secret, 'base64'),
    format: 'der',
    type: 'pkcs8',
  });
  return createPublicKey(key).export({ type: 'spki', format: 'der' }).toString('base64');
}

/** A vote as its assessor hands it in: its text, and that text signed with the assessor's own key. */
export function castVote(vote: Vote, secret: string): { vote: string; signature: string } {
  const text = `${JSON.stringify(vote, null, 2)}\n`;
  const key = createPrivateKey({
    key: Buffer.from(secret, 'base64'),
    format: 'der',
    type: 'pkcs8',
  });
  return { vote: text, signature: sign(null, Buffer.from(text), key).toString('base64') };
}

/**
 * The vote a text and its signature are, or undefined: the text must be a
 * sound vote, name a listed assessor, and be signed by that assessor's key.
 */
export function readVote(
  text: string,
  signature: string,
  assessors: readonly Assessor[],
): Vote | undefined {
  const vote = parseVote(text);
  // A listed name is a string, so this is also what checks the vote's assessor is one.
  const listed = assessors.find((assessor) => assessor.name === vote?.assessor);
  if (!vote || !listed) return undefined;
  const key = createPublicKey({
    key: Buffer.from(listed.key, 'base64'),
    format: 'der',
    type: 'spki',
  });
  return verify(null, Buffer.from(text), key, Buffer.from(signature, 'base64')) ? vote : undefined;
}
