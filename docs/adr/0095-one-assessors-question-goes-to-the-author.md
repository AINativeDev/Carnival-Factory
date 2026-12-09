# 0095. One assessor's question goes to the author

- Status: Accepted
- Date: 2026-12-09
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

Two assessors vote on each request, and the workflow applied a decision only
when their verdicts were the same; any difference went to a maintainer
([ADR 0082](0082-assessed-by-consensus.md)). Two assessors exist to stop
content that doesn't belong on the map, and so that one model alone can
never get a request built.

In practice most differences were one assessor ready to build and the other
with a question or a softer version of one part. Those requests were held
with `needs-human`. The author never saw the question, and had no way to
answer it or to unblock the request: only a maintainer could.

## Decision

When no assessor declines and one or more ask, the workflow asks the author:
it adds `needs-info` and posts the question or proposal of the first listed
assessor that asks, exactly as when both ask. The author answers, and both
assessors read the answer and vote again.

It asks this way once. If the assessors still differ after the author has
answered, the request goes to a maintainer.

A maintainer still decides when one assessor declines and another doesn't,
when the assessors read different kinds of request, and when a vote never
comes. The held reply tells the author they need do nothing.

An assessor prefers a proposal to a question: a version the author can say
yes to is easier to answer than a choice (the assessment skill says so).

Building is unchanged: a request is built only when every assessor accepts.

## Alternatives turned down

- **Let the author answer a held request.** What is left for a maintainer is
  a decline or a missing vote, which an author's answer shouldn't override.
- **Build on one accept and one question.** One model alone would then get a
  request built, which is what two assessors prevent.
- **A new field for the kind of doubt.** The vote already says it: a verdict
  of `accept`, `needs-info` or `decline`, and for `needs-info` an `ask` of
  `proposal`, `question` or `booth-first`. The workflow routes on those two
  fields and never on an assessor's free text.

## Consequences

- An author sees a question whenever either assessor has one, so more
  requests get a question than before, and fewer wait for a maintainer.
- One assessor alone can put up to 860 characters on an issue (the part it
  names, 160, and its proposal, 700), as plain text through `safeInline`. A question builds nothing, and its answer is judged
  by both assessors.
- A request can wait on its author for as long as they take to answer.
