# 0068. A weekly run files a ticket when an override can go

- Status: Accepted. Its handoff to the implement loop is Superseded by [0074](0074-ticket-handoff.md)
- Date: 2026-11-29
- Builds on [ADR 0067](0067-overrides-for-dev-tool-advisories.md)

## Context

ADR 0067 overrides the vulnerable `minimatch`, `qs` and `katex` the
development tools pull in, until the tools accept fixed versions on their own.
An override nobody removes keeps forcing a version its dependents were never
tested with, long after they caught up. The maintainer wants that noticed and
acted on without anyone remembering to look.

## Decision

- `scripts/override-check.ts` reads each override in `package.json`, finds
  every package that pulls it in from `package-lock.json`, and says which ones
  every dependent now accepts on its own: their declared ranges all meet the
  override's, so npm would pick a fixed version without it. It compares
  ranges with `semver`, now a development dependency.
- `.github/workflows/maintenance.yml` runs it every Monday. When an override
  can go, it files one "Overrides that can go" issue, or updates the open one,
  labelled `override-cleanup`, then `tessl`.
- A trigger in `tessl.json` (`implement-override-cleanup`) starts the
  implement loop when GitHub Actions' own bot, known by its numeric id, adds
  `tessl` to such an issue. The pull request removes the override and passes
  `npm audit`, the full check and the build; a maintainer merges it.

## Consequences

Overrides come out as soon as they can, through the factory's usual loop. The
ticket names only packages and version ranges from our own lock file.
