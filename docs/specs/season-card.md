# Season card

A participant takes their season home on a card that sums it up.

## Behaviour

Season card, `#/season/<login>`:

- A 1200 by 630 card: the booth as it is now, who it belongs to, and the
  numbers that apply (requests made, requests shipped, review findings fixed),
  or a welcome when there are none. Numbers that are zero are left out.
- Download saves it as a PNG made in the page. Copy link copies the booth's
  map link. The share text can be edited first.
- A login without a booth says "No season yet".

## Rules

- Season numbers come from the `booth-request` issues: a request is shipped
  when a merged pull request closed it, and findings fixed are resolved review
  threads by `tessl-reviewer` on those pull requests, each pull request once
  per person (enforced by: scripts/season.test.ts, src/season.test.ts).
- Security: seasons are baked in at build time, so the page never asks the
  network (enforced by: the request check in smoke/support/carnival.ts).
  Every name is set as text (not enforced yet).

## Where it lives

`src/season.ts`, `src/season-card.ts`, `src/season-card-drawing.ts`,
`src/season-share.ts`, `scripts/season.ts`, `scripts/season-data.ts`.

## Tested by

`src/season.test.ts`, `src/season-card.test.ts`, `src/season-card-drawing.test.ts`,
`src/season-share.test.ts`, `scripts/season.test.ts`, `smoke/sharing.spec.ts` (the
season card downloads and copies its link).
