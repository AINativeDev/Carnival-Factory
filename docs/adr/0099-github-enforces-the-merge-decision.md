# 0099. GitHub enforces the merge decision, through one status

- Status: Proposed
- Date: 2026-12-17
- Spec: [merge-policy.md](../specs/merge-policy.md)

## Context

The **Protect main** ruleset requires two checks, `check` and `ownership`.
The merge gate asks for much more before it merges a booth: an accepted
request, the code and hidden-text checks, a build and a smoke test, Snyk's
scan, the code review and the risk check
([auto-merge gate](../specs/auto-merge-gate.md)). But the gate is only the
merger's own care. Anyone, or anything, that may merge can merge a pull
request the moment the two required checks pass, and skip the rest. The
factory's builders may: their access level opens, labels and merges pull
requests ([ADR 0080](0080-builders-with-less-access.md)).

Code owner review, switched on with the ruleset on 17 December 2026, closes
this for every file outside `carnival/booths/`. Booths have no code owner, so
that they can still merge with nobody approving, and so nothing closes it for
them.

## Decision

- A separate workflow, **Merge policy**, posts one commit status,
  **carnival/merge-policy**, on every open pull request's head commit. It says
  success only when a code owner other than the author approved that commit,
  or when the pull request is the factory's for a booth and every step of the
  merge gate passed on it.
- The reporter is not the merger. It may write a commit status and nothing
  else, so a mistake in it can hold a merge back but can't make one.
- It reuses the gate's decision, `evaluateGate`, and is stricter in three
  places. Each required check is read from the workflow that owns it, not by
  name. The request must still read as it did when it was accepted, by the
  assessors or by a maintainer's own label. And the branch must hold every
  commit of its base, so its checks ran on what a merge would make.
- A code owner's approval of the head commit passes any pull request, a held
  booth included. Without that, a booth the gate holds could never merge once
  the status is required. The approval has to come after the hold:
  `needs-human` put on an approved pull request holds it again. It has to
  come after the last force-push too: GitHub moves earlier reviews onto the
  new head commit, as a rebase of an approved Dependabot update showed, so
  the reporter goes by when the review was given, not by the commit GitHub
  names for it.
- A required check counts only from the newest run of its workflow on the
  head commit. A job that run skipped inherits no older run's pass.
- A status belongs to a commit, so pull requests that share a head commit
  share one status: the strictest of theirs. Whichever was read last would
  otherwise speak for all of them.
- A pull request the reporter can't read gets an error status. It fails
  closed: an approval may have been dismissed since the last success, and
  the reporter can't tell.
- The code owners are the people on `CODEOWNERS`' default line, not
  `MAINTAINERS` in `scripts/ownership.ts`: with one maintainer, that list
  would leave nobody to approve the maintainer's own pull requests.
- The status is reported first and required later. Before it is required, it
  has to be seen to behave on a Dependabot update, a booth the assessors
  accepted, a booth a maintainer labelled, a held booth, a mixed change and a
  pull request whose base moved, and GitHub has to be seen to refuse a direct
  merge while it fails.

## Consequences

- Once required, a booth pull request can't merge on the two old checks
  alone, whoever tries.
- A request its author edits after it was accepted, or comments on, holds its
  booth for a maintainer: the factory can't tell a thank-you from a new ask.
- Every merge to `main` leaves the other open booth pull requests pending
  until their branches are updated and their checks run again. Nothing
  updates them yet: the reporter can't, and a push by a workflow's own token
  starts no checks. Until something does, a maintainer or the factory has to.
- GitHub can pin a required status to the app that posts it, and every
  workflow here posts as the same app. A workflow given `statuses: write`
  could post this status too, so that permission is itself something to
  review, and the reporter posts its own again on the next round.
- Anyone can open a pull request on a commit another one already has, and
  hold that commit's status at pending until theirs is approved or closed.
  It can hold a merge back, never let one through, and the status names the
  pull request to close.
- Requests accepted before the accept reply carried its fingerprint have none
  to match, so their booths wait for a maintainer's label or a code owner.
- If the reporter breaks once the status is required, nothing can merge,
  its own fix included, until an administrator takes the status off the
  ruleset. [MAINTAINING.md](../../MAINTAINING.md) says how.
- A review reaches the reporter through a workflow that does nothing, since
  GitHub runs a review's workflow from the pull request's own copy. On a
  fork's pull request that workflow waits for approval, and the 10-minute
  schedule picks the review up instead.
