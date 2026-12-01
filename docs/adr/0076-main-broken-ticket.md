# 0076. A red main files a ticket for the factory

- Status: Accepted
- Date: 2026-12-01
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)

## Context

A booth that merges on its own runs only its folder's check
([ADR 0053](0053-square-only-check.md)). On 1 December one did, and broke
`main` for everyone: a coverage drop and a smoke test that thought its spot
was still free. Nothing noticed until two unrelated pull requests failed. The
merge gate now asks CI to check `main` after it merges a booth (#339), so a
red `main` shows within one round; but a red `main` still waits for a person
to notice it.

## Decision

`.github/workflows/main-guard.yml` runs when CI finishes on `main`. When it
fails, it files one "Main is broken" issue, labelled `main-broken`, through the
shared handoff ([ADR 0074](0074-ticket-handoff.md)), and the implement loop
fixes it (`implement-main-broken` in `tessl.json`). When CI passes on `main`
again, it closes the issue.

- It acts only on a run of the commit `main` points at now, so a run that
  finishes late for an older commit says nothing, and never on a pull
  request's run, even from a fork's branch called `main`.
- The body is built from our own workflow's failed job and step names and the
  run's link (`scripts/main-broken.ts`), never from a commit message, a pull
  request's title or a log line, since a participant shapes those.
- The factory is told to fix the cause with the test that would have caught
  it, and never to rewrite a participant's booth: when a booth is at fault it
  says so on the issue and stops, for a maintainer to decide.
- Its pull request never merges on its own.

## Consequences

- A booth that breaks `main` is fixed by the factory within the hour, usually
  before anyone else's pull request fails.
- The same steps failing again is the same work, so the factory isn't
  restarted on every push while it works on the fix.
- A flaky failure on `main` files a ticket too; the factory's answer, or a
  green run closing it, says whether it was real.
