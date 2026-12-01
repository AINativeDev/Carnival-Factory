# 0066. A failing weekly mutation run files a ticket the factory fixes

- Status: Accepted. Its handoff to the implement loop is Superseded by [0073](0073-ticket-handoff.md)
- Date: 2026-11-29
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)
- Builds on [ADR 0061](0061-mutation-testing.md)

## Context

The weekly mutation run checks every file in `src/`, `scripts/` and `lint/`
against its bar. When it fails, someone has to read the report, find the
changes the tests miss and write the tests. The maintainer wants that to
happen on its own: a failure should lead to a pull request that fixes it.

## Decision

- When a part of the weekly run fails on `main`, a last job, `debt`, reads
  every part's report (`scripts/mutation-debt.ts`) and files one issue,
  "Mutation debt: tests that miss changes". It lists each file under its bar,
  its score, and up to eight of the changes its tests miss, by line, with a
  link to the run's full reports. If that issue is already open, a later run
  updates it rather than filing another. A run that failed for another reason,
  with every file at its bar, files nothing.
- The issue says how to fix it: add tests that fail when these changes are
  made, never lower the bar or raise a debt, and mark a change as uncatchable
  only when it is, with the reason beside it.
- The job labels it `mutation-debt`, then `tessl`. A trigger in `tessl.json`
  (`implement-mutation-debt`) starts the implement loop when GitHub Actions'
  own bot, known by its numeric id, adds `tessl` to an issue with
  `mutation-debt`. The pull request goes through CI, mutation testing of the
  files it changes, Code Review and the shepherd, and a maintainer merges it.

## Consequences

A drop in the tests' strength becomes a ticket and a pull request without
anyone reading the report first. The ticket's text comes only from our own
merged code and Stryker's report, never from a participant. One open ticket
at a time keeps the factory from starting parallel fixes for the same debt.
