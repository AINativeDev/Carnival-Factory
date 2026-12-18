# 0101. Previews of shared code wait for a code owner

- Status: Proposed
- Date: 2026-12-17
- Spec: [previews-and-deploy.md](../specs/previews-and-deploy.md)

## Context

Every open pull request from this repository gets a playable preview at
`previews/pr-<number>/`, on the live site's own address, once it passes the
ownership rule. For a booth that is safe by construction: the booth's code
runs in the sandboxed frame, as it does on the live map.

A pull request that changes shared code is different. It can change the page,
or the sandbox itself, and the preview serves that build on the live origin
before anyone has reviewed it. Such a pull request already needs a code
owner's approval to merge
([ADR 0099](0099-github-enforces-the-merge-decision.md)); its preview needed
nothing. The Actions review of December 2026 (INC-526) asked for the two to
match, while the participant's journey stays automatic end to end.

## Decision

- A pull request that changes only files under `carnival/booths/` gets its
  preview as before, with nobody approving. That is the folder `CODEOWNERS`
  gives no owner, so the rule for a preview is the rule for a merge.
- Any other pull request gets its preview only once a code owner on the
  default line of `main`'s `CODEOWNERS`, other than its author, approved the
  commit the preview shows. It is the approval the merge policy counts, read
  by the same code: one given before the branch was force-pushed, or before
  a `needs-human` hold, doesn't count.
- A preview without the deploy's record that this rule let its commit
  through is removed before anything is looked up, so one placed before the
  rule is gone even when a lookup then fails.
- Until then the preview's address says it waits for a code owner. A review
  starts the deploy again, so the approval publishes it.
- The deploy decides, from `main`'s own code, never the pull request's.

## Alternatives considered

- **No playable previews, screenshots instead.** Rejected: a booth moves and
  reacts, a participant should see theirs before it merges, and a booth's
  preview runs nothing outside the sandbox.
- **Serve previews from another origin.** It would let every preview publish
  unreviewed, and is a bigger change: a second Pages site and new addresses
  for every link. Worth another look if waiting for approval gets in the way.

## Consequences

- A maintainer's own pull request to shared code has no playable preview
  until a code owner approves it. The reviewer reads the diff, and the smoke
  test's screenshots, before seeing it run; `npm run dev` shows it locally.
- An approval of an earlier commit doesn't carry over: a new push needs a new
  approval before its preview replaces the old one, as it does to merge.
- A level's pull request waits too, since levels have code owners.
- The rule reads `CODEOWNERS` as one default line and one unowned folder. If
  that file grows more rules, this has to follow.
