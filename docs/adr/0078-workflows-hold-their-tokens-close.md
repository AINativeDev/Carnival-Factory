# 0078. Workflows hold their tokens close

- Status: Accepted
- Date: 2026-12-02
- Spec: [previews-and-deploy.md](../specs/previews-and-deploy.md)

## Context

Some jobs may write to the repository: the deploy, the merge gate, the jobs
that file tickets. Each also runs code this repository didn't write: the
actions it uses and the packages it installs. Three habits left that code
closer to those tokens than it needs to be:

- Actions were named by a version tag, which its owner can move to other code.
- The deploy put its token in the address it cloned `gh-pages` from. git saves
  that address in `site/.git/config`, and the packages and the build ran after.
- Every job ran the packages' install scripts.

Dependabot also offered each new release the day it appeared
([ADR 0075](0075-dependabot-daily.md)), before anyone could have found one
that shouldn't have shipped.

## Decision

- Every action is pinned to a commit, with its version in a comment beside it,
  which Dependabot keeps up to date.
- No workflow writes a token into a git address. The deploy hands it to git
  through `gh`, for the one command that needs it.
- A job that may write to the repository installs with
  `npm ci --ignore-scripts`. Nothing the site builds or the scripts run needs
  an install script: the only package with one is optional, and for macOS.
- Dependabot waits five days before offering a new release (`cooldown`), for
  the packages and the actions. Dependabot's security updates, for a release
  with a published advisory, don't wait; an ordinary bug fix does.
- `scripts/workflow-hygiene.test.ts` holds all four.

## Consequences

- A release pulled within days of shipping never reaches a pull request here.
- Version updates arrive five days later than they could.
- A new action or workflow must be pinned, or the tests fail.
- If a package is ever added that needs its install script in one of those
  jobs, that job needs a decision, not a quiet exception.
