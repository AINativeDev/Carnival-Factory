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
}

/** The review states that say where a reviewer stands; a plain comment leaves it as it was. */
const STANDS = new Set(['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED']);

/**
 * The code owners whose approval counts for `sha`, in CODEOWNERS' order: each
 * one's latest stand is an approval, of that commit and no earlier one, and
 * they did not open the pull request. `reviews` come oldest first, as GitHub
 * lists them.
 */
export function independentApprovers(
  reviews: readonly Review[],
  { owners, author, sha }: { owners: readonly string[]; author: string; sha: string },
): string[] {
  const stands = new Map<string, Review>();
  for (const review of reviews) {
    const login = review.user?.login.toLowerCase();
    if (login !== undefined && STANDS.has(review.state)) stands.set(login, review);
  }
  return owners.filter((owner) => {
    const stand = stands.get(owner);
    return owner !== author.toLowerCase() && stand?.state === 'APPROVED' && stand.commit_id === sha;
  });
}
