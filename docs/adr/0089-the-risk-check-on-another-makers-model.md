# 0089. The booth risk check runs on another maker's model

- Status: Accepted
- Date: 2026-12-07
- Spec: [auto-merge-gate.md](../specs/auto-merge-gate.md)

## Context

[ADR 0088](0088-the-reviewers-model-is-pinned.md) set the rule: a review is
done by another agent than the one that did the work, ideally on a model from
another family. The risk and taste check on a booth's pull request,
`assess-booth-risk`, is a run of its own, but it judged what `implement-booth`
wrote on the same model, `claude-opus-5-5`. Its verdict is one of the checks
that let a booth merge with nobody looking.

## Decision

`assess-booth-risk` runs on Codex with `gpt-6.2-sol`. Its skill, environment,
access and triggers stay as they were.

- A trial on 7 December 2026 ran both models on three past booth pull
  requests, told to write nothing. They gave the same verdicts, two `low-risk`
  and one `needs-human`, and both could look at the booth's screenshot.
- `scripts/review-model.test.ts` lists the actions that review a builder's
  work, and fails when one of them and a builder run on models from the same
  maker. The rule is strict there, not a preference.

## Consequences

- No model both writes a booth and judges whether it may merge unseen.
- Three pull requests is a small trial. A different model may judge a
  borderline booth differently; any doubt still sends it to a maintainer.
- A new action that reviews a builder's work is added to the test's list, or
  the rule doesn't reach it.
