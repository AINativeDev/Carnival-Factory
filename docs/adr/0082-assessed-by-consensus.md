# 0082. A request is assessed by two models, and a workflow applies what they agree on

- Status: Accepted. Its rule that only agreed votes put an assessor's words on an issue is Superseded by [0093](0093-a-held-request-says-why.md) for a held request. Its rule that any difference goes to a maintainer is Superseded by [0095](0095-one-assessors-question-goes-to-the-author.md) where one assessor asks and none declines.
- Date: 2026-12-03
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

The assessment is the first agent to read a stranger's request, and its
decision starts a build. It ran as one model with full write access to GitHub,
because Tessl has no access level that writes issues only
([ADR 0080](0080-builders-with-less-access.md)). So one model, reading text
anyone may write, both made the decision and held far more access than the
decision needs.

Two things can be separated here: who judges a request, and who writes the
answer on the issue. Judging needs a model and no access. Writing the answer
needs access to issues and no model.

## Decision

- **Two assessors.** Every request is read by two models from different
  makers, under the same skill and rules: `assess-booth-request` on Claude and
  `assess-booth-request-openai` on GPT. The same events start both.
- **Assessors vote, and write nothing else.** Each runs in an environment of
  its own, `carnival-assessor-claude` and `carnival-assessor-openai`, at
  `pull-requests` access: it can't label, comment on or close an issue. It
  reads the request with `scripts/assessment-read.ts` and hands in its
  decision with `scripts/assessment-cast.ts`, which pushes a small vote on a
  branch of its own, `assess/<issue>/<assessor>-<time>`.
- **A vote is signed.** Every agent acts on GitHub as the same bot, so a
  branch alone doesn't say whose vote it is. Each assessor's environment holds
  an ed25519 private key no other run has; the public keys are in
  `scripts/assessors.json`. A vote names its issue, its assessor, the
  fingerprint of the request it read, and the time, all under the signature.
- **A vote is for the request as its assessor read it.** The fingerprint
  covers the title, the body and the request's thread: the factory's own
  replies and what the author has said since the first of them, and nobody
  else's. Before the factory has asked anything, the request is its title
  and body, which is also when a comment starts no new assessment. The read command prints
  it and the assessor hands it back, so a request that changes while it is
  being read gets no vote on what nobody assessed. Every reply the factory
  posts changes the fingerprint, so a vote counts for one round and can't be
  handed in again for a later one.
- **A workflow applies the decision.** `.github/workflows/assessment.yml`
  runs `scripts/assessment-apply.ts` from `main`'s own checkout, with GitHub
  Actions' token. It checks each vote's signature and soundness, takes each
  assessor's latest vote on the request as it reads now, and:
  - when every assessor gives the same verdict, applies it: the labels, the
    closing of older requests, and a reply in the factory's own fixed words.
    The few words an assessor supplies (what can't be done, a proposal,
    options, a reason) are length-capped and made plain text first;
  - when the verdicts differ, when a vote is still missing twenty minutes
    after the first (or, with none, after the request last changed), or when
    the agreed vote lacks the words its reply needs, adds `needs-human` and
    says a maintainer will look. Nothing is built. A request waiting on its
    author has no clock: a question the factory asks records the fingerprint
    it was asked about, which is how a later run tells an answer from
    silence.
- **The build starts on the workflow's label.** `implement-booth` and
  `implement-level` start when GitHub Actions' own bot, by numeric id, adds
  `tessl`. The Tessl App adding it no longer starts anything, so no agent can
  start a build. A maintainer adding `tessl` to a booth request still does.
- **Any edit of an open request is read again.** A vote counts only for the
  text it fingerprinted, so an edit before the answer needs fresh votes.
- **Latest request wins, as before.** Accepting a request closes the author's
  older open requests of that kind, never a newer one.

## Consequences

- No agent that reads a request can write to an issue or start a build. To
  get a request built by talking a model into it, both models must be talked
  into the same verdict, each on its own.
- An accepted request's reply holds nothing an agent wrote. A question or a
  decline holds a few plain words from the first listed assessor, on the
  requester's own issue.
- When the author says yes to a proposal, both assessors judge the
  proposal's text again as if it were the request: it was one assessor's
  words.
- A request costs two short runs, not one, and waits for the slower of the
  two and the workflow: about two minutes in trials.
- More requests reach a maintainer: every disagreement, and every run that
  fails to vote. That is the intended direction of failure.
- The workflow file of a pushed commit is the one a push runs, so
  `assessment.yml` stays a thin shim that checks out `main` and runs `main`'s
  script: an old copy of it can do nothing else.
- A vote already cast can be pushed again by anything that may push a
  branch. It counts only while the request reads exactly as it did, thread
  included, and a request that has its answer is skipped. Anything that may
  push a branch may also delete one or push many, which only sends a request
  to a maintainer: the workflow reads at most ten of a request's vote
  branches.
- A write that fails halfway (the label on, the reply not) fails the
  workflow's run, which is the signal: the next run sees the label and does
  not finish the job. A failed read of an issue, or of a vote's branch,
  settles nothing and keeps the votes for the next run: only a branch GitHub
  says holds no vote is skipped.
- A vote's time must be a real moment, and one dated more than five minutes
  ahead of the workflow's clock is not counted, so no vote can outrank later
  ones or hold back the clock that sends a stuck request to a maintainer.
- Rotating a key means a new pair: the private half into the assessor's
  Tessl environment, the public half into `scripts/assessors.json`.
- `welcome-feedback`, `follow-ticket-changes` and `implement` still run with
  full write access. They don't start builds from a stranger's request, but
  they are the next to lower when Tessl has a level that writes issues only.
- This replaces the part of [ADR 0080](0080-builders-with-less-access.md)
  that left `assess-booth-request` in `carnival-factory-env`.
