# 0075. Dependabot looks every day

- Status: Accepted
- Date: 2026-12-01
- Spec: [booths.md](../specs/booths.md)

## Context

[ADR 0060](0060-dependabot.md) set Dependabot to look for updates once a
week. A fix for a known issue in a package could then wait up to a week
before a pull request offered it, and the maintainer asked for it to run
daily.

## Decision

`.github/dependabot.yml` looks for updates every day, for the npm packages
and for the workflows' actions. Everything else in ADR 0060 stands: minor and
patch updates come grouped in one pull request, at most five npm pull requests
are open at once, and none merges on its own.

## Consequences

- An update, or a fix for a known issue, is offered within a day of its
  release.
- A grouped pull request already open is updated in place when more releases
  arrive, so the daily look adds no extra pull requests, only fresher ones.
- The maintainer may see Dependabot's pull requests change more often.
