# 0067. npm overrides for advisories in the development tools

- Status: Accepted
- Date: 2026-11-29
- Builds on [ADR 0060](0060-dependabot.md)

## Context

Dependabot raised four alerts, all in packages only the development tools use,
none of which reach the site:

- `minimatch` (medium), through ESLint, typescript-eslint and Stryker;
- `qs` (two, medium), through Stryker;
- `katex` (low), through markdownlint's math support.

Its security updates failed for each: the packages that use them don't yet
accept the fixed versions, so there was nothing it could bump.

## Decision

`package.json` overrides them to their fixed versions: `minimatch` ^11.0.9,
`qs` ^6.17.1 and `katex` ^0.19.1. The full check, the build and Stryker pass
with them, and `npm audit` finds nothing.

An override is removed once every package that pulls it in accepts a fixed
version on its own: Dependabot's weekly updates bring those releases, and the
pull request that takes one drops the override it no longer needs.

## Consequences

The alerts close now, rather than when ESLint, Stryker and markdownlint catch
up. An override forces a version its dependents haven't been tested with, so
a tool that misbehaves after an update is the first place to look.
