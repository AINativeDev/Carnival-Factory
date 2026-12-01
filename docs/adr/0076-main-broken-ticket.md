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

`.github/workflows/main-guard.yml` decides from the CI runs of the commit
`main` points at now. When the newest one failed, it files one "Main is
broken" issue, labelled `main-broken`, through the shared handoff
([ADR 0074](0074-ticket-handoff.md)), and the implement loop fixes it
(`implement-main-broken` in `tessl.json`). When the newest one passed, it
closes the issue.

- It reads the runs afresh each time, never the run that woke it, so a run
  that finished late, or an older result of the same commit, can't undo a newer
  one. Only a push's or a dispatch's run counts, never a pull request's, even
  from a fork's branch called `main`, and it waits while one is still going.
  A run cancelled, skipped or that never started decides nothing, so a newer
  push that cancelled an older run can't hide that run's failure.
- It runs after each CI run on `main` and every two hours, so work the
  handoff held back while the factory was busy isn't stranded until the next
  push.
- It needs only Node, not the packages, so a `main` whose packages can't
  install still gets its ticket.
- The body is built from our own workflow's failed job and step names and the
  run's link (`scripts/main-broken.ts`), never from a commit message, a pull
  request's title or a log line, since a participant shapes those.
- CI on `main` also runs the full browser tests with combined coverage
  (`smoke-main` in `ci.yml`): on a booth-only pull request they play just that
  booth, so without this a booth could break them for everyone unseen.
- The factory's pull request for the ticket may change any file: the ownership
  check lets an issue GitHub Actions' bot wrote and last handed over, both by
  numeric id, change anything, as a maintainer's may. Only this repository's
  own workflows act as that bot here, since a fork's run gets a read-only
  token. Without it, every ticket our workflows file (this one, the mutation
  debt's, the override cleanup's, the Tessl docs') would fail with "No booth
  owner".
- The factory is told to fix the cause with the test that would have caught
  it, and never to rewrite a participant's booth: when a booth is at fault it
  says so on the issue and stops, for a maintainer to decide.
- Its pull request never merges on its own.

## Consequences

- A red `main` is found within one round of the merge gate, and handed to the
  factory straight away, usually before anyone else's pull request fails.
  The fix still needs a maintainer to merge it, and a booth at fault needs a
  maintainer's decision.
- The same steps failing again is the same work, so the factory isn't
  restarted on every push while it works on the fix.
- CI on `main` takes longer, with the browser tests; `main` sees a few pushes
  a day, so the wait is on nobody's pull request.
- A flaky failure on `main` files a ticket too; the factory's answer, or a
  green run closing it, says whether it was real.
