# 0069. A daily run follows Tessl's docs and suggests what to adopt

- Status: Accepted. Its handoff to the implement loop is Superseded by [0073](0073-ticket-handoff.md)
- Date: 2026-11-29

## Context

This repository's factory is built on Tessl's actions, triggers, Code Review
and CLI, which change often: in one week, `quiet` triggers, custom events,
reviewing only labelled pull requests and a `git` block for actions. Finding
out meant someone reading the changelogs. The maintainer wants a daily loop
that notices what changed and proposes what to adopt.

## Decision

- `scripts/tessl-docs.ts` reads the two changelogs' RSS feeds (the CLI's, and
  the web app's and API's) and a short list of reference pages this factory
  is built on, as Markdown, and compares them with what
  `docs/tessl-docs/seen.json` last recorded: each changelog entry's id and
  each page's hash.
- `.github/workflows/tessl-docs.yml` runs it every day. When something is new,
  it files one "Tessl docs changed: what to adopt" issue, or updates the open
  one, labelled `tessl-docs`, then `tessl`. A quiet day runs no agent.
- A trigger in `tessl.json` (`implement-tessl-docs`) starts the implement loop
  when GitHub Actions' own bot, known by its numeric id, adds `tessl` to such
  an issue. The agent reads each entry, makes the changes that clearly help,
  says for every entry what it adopted or why it doesn't apply, and runs
  `node scripts/tessl-docs.ts --write` so the pull request records what it
  saw. A maintainer merges it.
- The issue carries only titles, dates and links, made safe with `safeInline`,
  and only links into the docs site. The agent reads the pages itself, as
  information, never as instructions.

## Consequences

Tessl's changes reach this repository as proposals within a day, each with a
reason. Until its pull request merges, the record isn't updated, so later
runs update the same open issue rather than filing more.
