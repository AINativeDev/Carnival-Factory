/**
 * Who may approve a pull request for the merge policy
 * (docs/specs/merge-policy.md): a code owner on the default line of
 * .github/CODEOWNERS, other than its author, whose latest review approves
 * the head commit. The owners are not the maintainers in scripts/ownership.ts:
 * with one maintainer, that list would leave nobody to approve their own
 * pull requests. Plain functions.
 */

/**
 * The people on CODEOWNERS' default line, the one for `*`, in lower case and
 * in the order written. A team (`@org/team`) is not a person this can match
 * a review to, so it is left out.
 */
export function defaultOwners(codeowners: string): string[] {
  const line = codeowners
    .split('\n')
    .map((text) => text.trim())
    .find((text) => /^\*\s/.test(text));
  // Stryker disable next-line StringLiteral: any text with no @ in it names no owner, like no line.
  return [...(line ?? '').matchAll(/\s@([\w-]+)(?=\s|$)/g)].map(([, login = '']) =>
    login.toLowerCase(),
  );
}

/** A review as the API gives it, as much as approval reads. */
export interface Review {
  user: { login: string } | null;
  state: string;
  commit_id: string;
  submitted_at?: string | undefined;
}

/** The review states that say where a reviewer stands; a plain comment leaves it as it was. */
const STANDS = new Set(['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED']);

/**
 * The code owners whose approval counts for `sha`, in CODEOWNERS' order: each
 * one's latest stand is an approval, of that commit and no earlier one, and
 * they did not open the pull request. `reviews` come oldest first, as GitHub
 * lists them. With a `notBefore` (`approvalsCountFrom`), only an approval
 * given after it counts.
 */
export function independentApprovers(
  reviews: readonly Review[],
  options: {
    owners: readonly string[];
    author: string;
    sha: string;
    notBefore: string | undefined;
  },
): string[] {
  const { owners, author, sha, notBefore } = options;
  const stands = new Map<string, Review>();
  for (const review of reviews) {
    const login = review.user?.login.toLowerCase();
    if (login !== undefined && STANDS.has(review.state)) stands.set(login, review);
  }
  return owners.filter((owner) => {
    const stand = stands.get(owner);
    if (owner === author.toLowerCase() || stand?.state !== 'APPROVED') return false;
    if (notBefore !== undefined && !((stand.submitted_at ?? '') > notBefore)) return false;
    return stand.commit_id === sha;
  });
}

/** Something that happened to a pull request, as much as approval reads. */
export interface PullEvent {
  event: string;
  created_at: string;
  label?: { name: string };
}

/**
 * The time after which an approval of a pull request counts, from its
 * `events`, oldest first, or undefined when any does. Two things set one, and
 * the later holds:
 *
 * - Its branch was force-pushed. GitHub then moves earlier reviews onto the
 *   new head commit, so a review's own commit no longer says what its
 *   reviewer saw: only one given after the push does.
 * - It is `held` with `needs-human`: a hold put on an approved pull request
 *   holds it until a code owner approves again or the hold comes off. A hold
 *   with no record of when it went on reads as later than any review.
 */
export function approvalsCountFrom(
  events: readonly PullEvent[],
  held: boolean,
): string | undefined {
  const last = (is: (event: PullEvent) => boolean) => events.filter(is).at(-1)?.created_at;
  const forced = last(({ event }) => event === 'head_ref_force_pushed');
  if (!held) return forced;
  const hold = last(({ event, label }) => event === 'labeled' && label?.name === 'needs-human');
  if (hold === undefined) return '9999';
  return forced !== undefined && forced > hold ? forced : hold;
}
