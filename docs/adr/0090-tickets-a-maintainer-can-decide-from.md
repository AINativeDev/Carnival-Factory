# 0090. The findings loop writes tickets a maintainer can decide from

- Status: Accepted
- Date: 2026-12-08
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

Every week the "Turn findings into tickets" loop files what the factory
learned as issues for a maintainer. On 8 December 2026 it filed three. Each
opened with file-level detail, and one held four unrelated fixes, so the
maintainer could not tell what was being asked or accept a part of it. The
loop runs Tessl's own `findings-triage` skill, which combines findings when
one owner fits them all and gives nobody more than three tickets in a run:
with one maintainer, everything is squeezed into three.

The loop lived in Tessl's web app, where its instructions could not be
changed. It moved into `tessl.json` the same day.

## Decision

The loop's `instructions` in `tessl.json` say how a ticket is written here.
The skill puts a loop's instructions before its own rules.

- A ticket leads with five parts: the problem in one plain line, what it
  looks like in one real example, the fix and its size, the risk, and what
  the maintainer must decide. The detailed sections follow as before.
- A ticket holds one problem. Findings that share a theme get a short parent
  issue and a sub-issue for each problem a maintainer could accept or decline
  alone, whichever files it touches. Only the parts of one idea, which make
  no sense apart, stay together. The factory never builds a parent issue.
- A person may get up to 12 tickets in a run, so the limit of three no longer
  forces the bundling.

## Alternatives turned down

- **A doc in the repository on writing tickets.** The skill reads one before
  anything else, but only the loop's instructions can change the ticket limit.
- **Splitting the tickets by hand each week.** It worked once and taught the
  loop nothing: the next dry run wrote the old format again.

## Consequences

- `scripts/findings-loop.test.ts` fails when the instructions lose one of the
  five parts, the one-problem rule or a limit above three. It checks the
  words, not what the loop then writes: that still takes a person's read of
  the tickets.
- More, smaller issues arrive each week, each needing its own `tessl` label
  to be built.
- The three loops that collect the findings stay in Tessl's web app.
