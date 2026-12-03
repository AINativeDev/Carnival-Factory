# 0083. Five workflows may run on pull_request_target, by a recorded policy

- Status: Accepted
- Date: 2026-12-03
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)

## Context

On 2 December 2026 GitHub began blocking the `pull_request_target` event on
public repositories that have no Actions policy of their own. A blocked
workflow fails before it starts, with "GitHub restricts `pull_request_target`
on public repositories by default".

Five workflows here start on that event, all for one reason: they must run
`main`'s own code on a pull request, never the pull request's, and some need a
token that can write. `booth-ownership.yml` is the required `ownership` check,
so from that evening no pull request could merge, the factory's included.
`request-progress.yml`, `auto-merge-booths.yml`, `outside-pull-requests.yml`
and `pages.yml` are the other four.

GitHub restricts the event because a workflow on it that checks out and runs a
pull request's code hands that code the repository's token. None of the five
does: each checks out the default branch, or nothing, and reads the pull
request through the API as data.

## Decision

- The repository has one Actions policy, "Workflows that may run on
  pull_request_target". It names those five workflow files, no patterns, and
  lists the events they may start on, `pull_request_target` among them.
- `.github/actions-policy.json` is the record of that policy, and what a
  maintainer sends to GitHub to create or change it. The setting itself lives
  on GitHub: changing the file changes nothing until a maintainer applies it.
- `scripts/actions-policy.test.ts` holds the workflows to the record: exactly
  the workflows that start on `pull_request_target` are named, every event one
  of them starts on is listed, and none of them checks out anything but the
  default branch or leaves its token in a checkout.

## Consequences

- A sixth workflow on `pull_request_target`, or a new event on one of the
  five, fails the unit tests on its pull request, where before it would have
  failed to start on the live repository after merging. It needs the record
  changed in the same pull request, and a maintainer to apply the policy
  before merging.
- A pull request can't change the policy: only a repository administrator
  can, on GitHub.
- GitHub's documentation does not say how a repository's policy combines with
  its default. What is known is what was seen: with this policy the five
  start again. Whether a workflow outside the list is still blocked has not
  been tried, since trying needs such a workflow on `main`.
- A copy of this repository that is public needs the same policy before its
  ownership check will run.
- Moving these workflows off `pull_request_target` would keep GitHub's
  default, but on `pull_request` a pull request brings its own copy of the
  workflow, ownership check included. That is a redesign for another day.
