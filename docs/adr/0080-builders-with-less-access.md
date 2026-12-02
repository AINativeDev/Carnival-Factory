# 0080. The agents that build get less access

- Status: Accepted
- Date: 2026-12-02
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

Every agent but the merge-conflict sweep ran in one Tessl environment with
full write access to GitHub. Full write includes changing workflow files and
writing checks, which no builder needs to turn a request into a pull request.
An agent reads text anyone may have written, so what its access allows
matters more than what it is told.

Tessl's access levels are `none`, `read`, `pull-requests` and `write`.
`pull-requests` can push branches and open, comment on, label and merge pull
requests, but can't write issues, statuses, checks, Actions or workflow files.
Only `write` can label or comment on an issue.

## Decision

- `tessl.json`'s default environment is `carnival-factory-builders`, at
  `pull-requests`. The builders (`implement-booth`, `implement-level`),
  `shepherd` and `assess-booth-risk` run in it, and so does any action added
  later, unless it says otherwise.
- Four actions name `carnival-factory-env`, at `write`: `assess-booth-request`,
  `welcome-feedback` and `follow-ticket-changes`, which label and comment on
  issues, and `implement`, which only a maintainer or our own workflows start
  and which may need to change a workflow.
- The comments a builder used to leave on the request now come from a
  workflow, `request-progress.yml`: one comment, in fixed words, updated as
  the request moves from being built to built. The gate still says when a
  booth is on the map.

## Consequences

- An agent building from a participant's request can't change a workflow or
  write a check, whatever the request says.
- A requester sees one progress comment from GitHub Actions' bot, not two
  from the factory, with nothing a participant wrote repeated in it (#273).
- `shepherd` can't run a failed check again, only push a fix, and can't fix a
  pull request that changes a workflow: it says so on the pull request, for a
  maintainer.
- A builder that can't build a request can no longer say so on the issue. It
  is told to open a pull request with only a note in the request's README, so
  a maintainer sees it; a run that stops before even that shows as failed in
  Tessl, and the request stays "being built" on the map.
- The three actions that read a stranger's issue first still have full write
  access, because Tessl has no level that writes issues only. That is the
  next thing to lower, when one exists.
- A branch on `main` left open still lets `pull-requests` access merge; what
  may merge is for the ruleset to say, not this.
