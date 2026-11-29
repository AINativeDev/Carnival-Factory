# 0070. Every loop in tessl.json is described and grouped

- Status: Accepted
- Date: 2026-11-29
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

`tessl.json` holds 12 actions and 29 triggers. It said what each loop does
only through its name and conditions, so reading it meant working each one
out, and every action carried the same tag. JSON has no comments, but Tessl's
schema has a `description` field on actions and triggers, documentation only
and up to 4096 characters, and `tags`, which only group an action's loop. A
field Tessl doesn't know, such as `comment`, makes the service refuse the file.

## Decision

- Every action and trigger has a `description`: what wakes it, who may wake
  it, and what it does, from 20 to 4096 characters.
- Every action has exactly one group tag: `booth-requests`, `levels`,
  `pull-request-care`, `platform-and-maintenance` or `community`. Actions in
  the request-to-pull-request flow keep `Ticket to PR`; the community actions,
  which never build anything, don't.
- The file lists its actions group by group, and each trigger beside the
  others for the same work.
- `scripts/tessl-json.test.ts`, in `npm run check`, fails a change that adds an
  action or trigger without a description, or an action without a group.
  `.github/workflows/validate-tessl.yml` runs `tessl loop validate` on every
  pull request that changes the file, so one Tessl would refuse never merges.

## Consequences

The file explains itself, and a new loop can't arrive unexplained. Loops set
up in Tessl's web app, such as Learn from past work, don't live in this file,
so this doesn't cover them.
