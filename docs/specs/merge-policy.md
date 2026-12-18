# Merge policy

One commit status, **carnival/merge-policy**, says whether a pull request's head
commit may merge. GitHub can require a status before it merges anything, so
the decision is one a direct merge can't skip.

It is reported but not required yet: the **Protect main** ruleset still asks
only for `check` and `ownership`. [ADR 0099](../adr/0099-github-enforces-the-merge-decision.md)
says why it exists and what has to be seen before it is required.

## Behaviour

- **Merge policy** runs when CI, Preview build or Booth ownership finishes;
  when a pull request opens or changes, or a label goes on or off it; when a
  review changes; when an issue or a comment on one changes; when the Tessl
  Reviewer's check or Snyk's scan finishes; every 10 minutes; and by hand. A
  review starts **Merge policy wake**, which does nothing, and the reporter
  starts when that finishes (enforced by: scripts/merge-policy-workflow.test.ts).
- Each run looks at every open pull request, forks' included, and posts the
  status on its head commit when its state or its words changed. A commit
  keeps every status it was given, so one that says the same is not posted
  again. That holds only while the reporter's own status is the latest of
  that name: when another account has posted one since, the reporter posts
  its own again (enforced by: scripts/merge-policy-round.ts,
  scripts/merge-policy-round.test.ts).
- A status belongs to a commit, not to a pull request. When several open pull
  requests share a head commit, the commit gets one status, the strictest of
  theirs (error, then failure, then pending, then success), which names the
  pull request it speaks for. So the commit passes only when every one of
  them does (enforced by: scripts/merge-policy.ts,
  scripts/merge-policy-shared.test.ts).
- The reporter writes nothing but that status: no label, no comment, no merge
  and no deploy. The merge gate still does those
  ([auto-merge gate](auto-merge-gate.md)).

## Rules

The status, in order (enforced by: scripts/merge-policy.ts,
scripts/merge-policy.test.ts):

1. **Success** when a code owner approved the head commit. A code owner is a
   person on the default line of `.github/CODEOWNERS` as `main` has it, other
   than the pull request's author. Their latest review that takes a stand
   (approve, request changes, or a dismissal) must be an approval of exactly
   the head commit. A team on that line counts for nobody. This holds for any
   pull request, a held booth included: the code owner is the person a hold
   waits for. On a pull request that carries `needs-human`, only an approval
   given after the label last went on counts, so a hold put on an approved
   pull request holds it until a code owner approves again or the label comes
   off; a hold with no record of when it went on outlasts every approval.
   After a branch is force-pushed, a rebase included, only an approval given
   after the push counts: GitHub moves earlier reviews onto the new head
   commit, so the commit a review names no longer says what its reviewer saw.
   The time of the push is GitHub's own record of it, not the commit's date
   (enforced by: scripts/merge-policy-facts.ts,
   scripts/merge-policy-others.test.ts, scripts/merge-policy-approval.ts,
   scripts/merge-policy-approval.test.ts).
2. **Pending**, waiting for a code owner, for any other pull request that is
   not the factory's for a booth request: one by `tessl-app[bot]` from a
   `tessl/` branch of this repository, whose linked issue is a `booth-request`
   written by a person (enforced by: scripts/merge-gate-requests.ts,
   scripts/merge-policy-others.test.ts).
3. For the factory's pull request for a booth request, the merge gate's own
   steps decide (`evaluateGate`), with two differences from the gate's
   reading:
   - Each required check comes from the workflow that owns it, by file:
     `check` from `ci.yml`, `ownership` from `booth-ownership.yml`, `build`
     and `smoke` from `preview-build.yml`. It is the job of that name in the
     newest run of that workflow for a pull request on the head commit, at
     the run's latest attempt, and in no older run. A job that run skipped or
     never had counts as not passed yet: it inherits no earlier run's pass.
     A job of that name anywhere else says nothing (enforced by:
     scripts/merge-policy-checks.ts, scripts/merge-policy-checks.test.ts).
   - The request must have been accepted as it reads now, going by whoever
     last added `tessl`, by numeric id. A maintainer's own label accepts it.
     GitHub Actions' bot adds it for the Assessment workflow, and that counts
     only while the request still reads as both assessors accepted it: the
     accept reply ends with the fingerprint of the request it accepted, and
     an edit to the title or body, or anything the author says after it,
     breaks the match (enforced by: scripts/merge-policy-facts.ts,
     scripts/assessment-request.ts, scripts/assessment-request.test.ts,
     scripts/merge-policy-round.test.ts).
4. **Failure**, held for a maintainer, when a hard step of the gate failed,
   `needs-human` among them, or when nobody accepted the request as it reads
   now.
5. **Failure** when a soft step failed: a check, or the code review.
6. **Pending** while any step is still running.
7. **Pending** when every step passed but the branch lacks commits its base
   has: its checks ran on a merge nobody would make now. Updating the branch
   brings a new head commit, and the steps run again on it.
8. **Success** otherwise.

- The status's words are this repository's own: the names of the gate's
  steps and a code owner's login from `CODEOWNERS`. Nothing a participant
  wrote goes into it, and it is cut to GitHub's 140 characters (enforced by:
  scripts/merge-policy.test.ts).
- Security: the reporter's job may write a commit status and read the rest,
  runs only from `main` and only `main`'s own code, never checks out or runs a
  pull request's code, and keeps its token out of `.git/config`. The wake
  workflow has no permissions and no token (enforced by:
  .github/workflows/merge-policy.yml, .github/workflows/merge-policy-wake.yml,
  scripts/merge-policy-workflow.test.ts, scripts/actions-policy.test.ts,
  scripts/workflow-hygiene.test.ts).
- A pull request the reporter can't read gets **error**, so a success posted
  before doesn't stand for a decision nobody could check again. The failure
  is logged, the round reports on the others, then exits non-zero. When the
  status itself can't be read or posted, that is logged too, and the round
  goes on. Each commit's status is posted before the next commit is read, so
  a read that hangs until the job's time limit holds back only the commits
  after it, and the next run takes them up (enforced by: scripts/merge-policy-round.ts,
  scripts/merge-policy-shared.test.ts).
- Nothing updates a branch that has fallen behind: the reporter can't write
  to one, and the merge gate's own token starts no checks when it pushes (not
  enforced yet).

## Where it lives

`scripts/merge-policy.ts` decides. `scripts/report-merge-policy.ts` is the
runner the workflow starts: it reads its settings and `main`'s `CODEOWNERS`,
and runs one round, `scripts/merge-policy-round.ts`. The round gathers the
facts (`scripts/merge-policy-facts.ts`, with `scripts/merge-policy-approval.ts`
and `scripts/merge-policy-approvers.ts`
for the code owners, `scripts/merge-policy-checks.ts` for the required checks,
and the merge gate's `scripts/merge-gate-facts.ts` and `scripts/booth-gate.ts`)
and posts the status. `.github/workflows/merge-policy.yml` and
`.github/workflows/merge-policy-wake.yml` start it.

## Tested by

`scripts/merge-policy.test.ts` (the decision), `scripts/merge-policy-approval.test.ts`
(the code owners), `scripts/merge-policy-checks.test.ts` (the required checks),
`scripts/merge-policy-round.test.ts`, `scripts/merge-policy-others.test.ts`
and `scripts/merge-policy-shared.test.ts` (a round, end to end against the
scripted GitHub of
`scripts/test-support/merge-policy-world.ts`), `scripts/report-merge-policy.test.ts` (the
runner) and `scripts/merge-policy-workflow.test.ts` (the workflows).
