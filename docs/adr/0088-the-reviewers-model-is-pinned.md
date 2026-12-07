# 0088. The reviewer's model is pinned

- Status: Accepted
- Date: 2026-12-07
- Spec: [auto-merge-gate.md](../specs/auto-merge-gate.md)

## Context

A booth change can merge with nobody looking, and one of the gate's checks is
Tessl Code Review's approval. The builders and the shepherd run on models
named in `tessl.json`. The reviewer's model was named nowhere: it ran on
Tessl's default for code review, `gpt-6.1-sol` on 7 December 2026, read from
the organisation's model policy. A default can change without a change here,
and could one day be the same model that wrote the code.

## Decision

The general rule: a review is done by another agent than the one that did
the work, ideally on a model from another family.

`.tessl-code-review.yml` names the reviewer's models: `model` for the lenses
and `supervisorModel` for the supervisor that combines them, both
`gpt-6.1-sol`, what the reviews already ran on.

- The reviewer's model comes from a different maker than the models of the
  actions that write code (`implement-booth`, `implement-level`, `implement`,
  `shepherd`), as the two assessors' do
  ([ADR 0082](0082-assessed-by-consensus.md)).
- The risk and taste check on a booth's pull request, `assess-booth-risk`,
  judges what `implement-booth` wrote, and ran on the same model. It moves to
  Codex on `gpt-6.2-sol`. A trial on 7 December 2026 ran both models on three
  past booth pull requests with no writes: they gave the same verdicts, two
  `low-risk` and one `needs-human`, and both could look at the screenshot.
- `scripts/review-model.test.ts` fails when either key is missing, or when a
  reviewer's model and a builder's come from the same maker: the code
  reviewer's, and each action listed there as reviewing a builder's work.

## Consequences

- The reviewer changes model only in a pull request a maintainer merges.
- Three pull requests is a small trial. A different model may judge a
  borderline booth differently; any doubt still sends it to a maintainer.
- A new default from Tessl is not picked up on its own: a maintainer moves
  the pin.
- The organisation's model policy still applies: a review that names a model
  the policy doesn't allow is refused, and the gate then waits for a
  maintainer.
