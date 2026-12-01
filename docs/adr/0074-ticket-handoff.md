# 0074. Ticket-filing workflows hand work over through one script that survives retries

- Status: Accepted
- Date: 2026-12-01
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md)
- Supersedes the handoff in [ADR 0066](0066-mutation-debt-ticket.md),
  [ADR 0068](0068-override-cleanup.md) and [ADR 0069](0069-follow-tessl-docs.md)

## Context

`mutation.yml`, `maintenance.yml` and `tessl-docs.yml` each file one issue for
the implement loop, which starts only when GitHub Actions' own bot adds `tessl`
with the kind label already on the issue. Each did it as three calls: create
the issue, add the kind label, add `tessl`. A run that stopped between them
left a problem no later run fixed: with no kind label, the next run filed a
second issue; with the kind label but no `tessl`, every later run only edited
the body, and the factory never started. And once the factory had finished,
a body updated with new work changed nothing, since only a new `labeled`
event starts the loop. Code Review flagged it on #313, #315, #317 and #318.

## Decision

- All three call `node scripts/ticket-handoff.ts <kind> <title> < body.md`,
  and no workflow adds `tessl` itself (`scripts/ticket-workflows.test.ts`).
  The body comes on standard input, not as a file path, so the script opens
  no path a caller gives it (Snyk Code flagged one as path traversal), and an
  empty body is refused.
- A new issue is created with its kind label in the same call, so a run that
  stops right after leaves an issue the next run finds. `tessl` is added in
  its own call after that, so its `labeled` event always finds the kind label
  there. This doesn't depend on how GitHub orders the events of an issue
  created with both labels at once.
- An open issue without `tessl` gets it, unless a person took the label off:
  then the run only updates the body and leaves the issue with them. A label
  this job took off itself, by GitHub Actions' numeric id, is put back.
- New work on an issue that has `tessl` is handed over again by taking the
  label off and adding it back, a fresh `labeled` event. A label removed by a
  bot doesn't cancel the factory's runs (`follow-ticket-changes-issue-unlabelled`
  answers only people). The label comes off before the new body goes in: a run
  that stopped after writing the body under the old label would leave work
  every later run reads as already handed over.
- Whether `tessl` is on comes from the label's own events, its latest
  `labeled` or `unlabeled`, never from the issue's label list. The step and
  the baseline the run checks against then come from one read: with the list
  read first, a person's removal between the two reads would be in the
  baseline, unseen, and the run would put the label back over it.
- A person's removal wins even while a run is editing: the run reads the
  label's events again before each call, and stops when anyone but GitHub
  Actions' bot changed `tessl` since its first read, so it doesn't add the
  label back over a person who just took it off. One window remains: a
  removal in the moment between the last re-read and the `gh issue edit` call
  after it. GitHub's labels API has no compare-and-set, so no script can
  close it.
- One handoff at a time per kind: each workflow's handoff job is in the
  concurrency group `ticket-handoff-<kind>`, so a manual run beside a scheduled
  one reads the issue only after the other has relabelled it, and finds the
  work already handed over.
- Never a second fix at once: while a run may be working, the script leaves
  the issue as it is, so the next scheduled run still sees new work. A run
  counts as working for six hours after the latest handoff, unless the factory
  has posted anything since but its "Tessl is working on this" comment. The
  cap is there because a run that only updates a pull request it already
  linked posts nothing.
- New work is a body that differs other than in the Actions run it links: the
  mutation debt names its run, and the same debt found again isn't new work.

## Alternatives turned down

- Creating the issue with `--label <kind> --label tessl` in one call: one call
  fewer to fail, but it relies on GitHub sending `tessl`'s `labeled` event with
  the kind label already in its payload, which nothing here can check.
- Relying on the implement action's concurrency limit to stop a second fix:
  what Tessl does with a run over the limit isn't documented, and a dropped
  run would lose the new work.

## Consequences

A run that stops at any step is repaired by the next one, and new work reaches
the factory within a day or a week of a run finishing. A run that hangs past
six hours with nothing posted can have a second one start beside it. A
person who takes `tessl` off in the instant before one of the run's edits can
have it added back; taking it off again then holds.
