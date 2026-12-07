# 0087. Node's types follow the Node we run

- Status: Accepted
- Date: 2026-12-07
- Spec: [booths.md](../specs/booths.md)

## Context

Dependabot offered `@types/node` 26, and later 25, while everything here runs
Node 24: `.nvmrc`, which CI reads, and the factory's cloud sandbox, where the
agents run the same checks. Types from a newer Node describe functions the
running Node may not have, so code could pass the type check and fail when it
runs. Each offer had to be closed by hand.

## Decision

`@types/node` stays on the same major version as the Node in `.nvmrc`.

- `.github/dependabot.yml` ignores major updates of `@types/node`. Its minor
  and patch updates still come with the grouped pull request.
- Moving to a new Node is one pull request by a maintainer, once the factory's
  sandbox runs that version: `.nvmrc` and `@types/node` together.
- `scripts/node-types.test.ts` fails when the two differ, or when the ignore
  rule is gone.

## Consequences

- No pull request offers Node's types ahead of the Node that runs them.
- Nobody is told when a new Node could be adopted: a maintainer checks the
  sandbox's version and moves both.
- Changing only one of `.nvmrc` and `@types/node` fails `npm run check`.
