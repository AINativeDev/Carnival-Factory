# 0079. The deploy trusts only its own state

- Status: Accepted
- Date: 2026-12-02
- Spec: [previews-and-deploy.md](../specs/previews-and-deploy.md)

## Context

The deploy keeps the published site on the `gh-pages` branch between runs: the
live map at the root, a preview per pull request, and a week of older assets.
Every run rebuilds the root from `main`, updates the previews, and publishes
the branch as a whole. Two things were taken on trust:

- Whatever else was on `gh-pages`. A run kept any folder under `previews/` it
  didn't know, any closed preview already marked closed, and any older asset
  its list named, whatever date the list gave it. The branch is not `main`:
  anyone who may push to the repository may push to it.
- That a pull request's build should be published. A preview appeared on the
  site's own address as soon as its build passed, whatever the pull request
  changed.

## Decision

- `gh-pages` is the deploy's working state and nothing else. Each run asks
  GitHub who last pushed it, which a commit can't claim for itself. Unless
  that was GitHub Actions' bot, by numeric id, with a plain push to the commit
  checked out, the run drops the previews, the older assets and the copied
  history, and makes them again. When GitHub can't be asked, the run stops
  and changes nothing.
- Every run removes anything under `previews/` that isn't a pull request's
  folder, rewrites each closed pull request's redirect instead of keeping what
  is there, and believes only the plain lines of the kept-assets list dated
  today or before.
- A preview is published only for a pull request that passes the ownership
  rule, read by `main`'s own code during the deploy. A factory pull request
  that changes more than its issue allows gets a line saying its preview isn't
  published. The run records, beside each preview, the commit the rule passed
  for, keeps a preview only with that record, and publishes nothing when the
  pull request moved on while the rule was being read.

## Consequences

- A change made to `gh-pages` by hand is undone by the next deploy, with a
  warning on the run.
- After such a change, older assets are gone at once, so a tab opened before
  it may need a reload, and closed previews older than the last 200 pull
  requests stop redirecting.
- A pull request by someone who isn't a maintainer, changing files outside
  their own booth and level, gets no preview, as it already can't merge.
- Each newly published preview costs the deploy a few more API calls.
- This guards the branch against pushes from outside GitHub Actions. Any
  workflow's push is GitHub Actions' bot's, so a push from another workflow
  still counts as the deploy's own; and it doesn't restrict who can push to
  `gh-pages`. Both are for the repository's settings and the access given to
  whoever can add a workflow, not for this.
