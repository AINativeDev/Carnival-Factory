# 0093. A request held for a maintainer says what each assessor would do

- Status: Accepted
- Date: 2026-12-08

## Context

When a request's assessors differ, or one never answers, the workflow holds
the request for a maintainer ([ADR 0082](0082-assessed-by-consensus.md)). Its
reply said only that the assessments didn't agree. The author couldn't tell
what was in doubt, and the maintainer had to find each vote on a deleted
branch's commit to learn that one assessor would build it and the other
wanted one part softened.

## Decision

The held reply lists each assessor and what it would do: build it, turn it
down with its reason, ask a question, or propose another way to do the part
it names; or that it gave no answer in time. The sentences are the
workflow's own (`scripts/assessment-held.ts`). The assessor's part or reason
goes through `safeInline` first, capped at 160 and 300 characters.

## Alternatives turned down

- **The whole proposal in the reply.** Up to 700 characters that only one
  assessor wrote, on a request the other did not ask to change. The part it
  names is enough to decide from.
- **The votes in the workflow's log only.** A maintainer would see them, the
  author would not.

## Consequences

- One assessor's words now reach an issue without the other agreeing to
  them, which ADR 0082 kept for agreed votes. They are short, plain text
  with @mentions and Markdown defused, and a held request builds nothing.
- The reply names the assessors as `scripts/assessors.json` does.
- An accepted request's reply is unchanged: it still has nothing an agent
  wrote.
