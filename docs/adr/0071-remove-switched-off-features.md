# 0071. Remove the Elf Engineer badge, the advent calendar, Remix, the Gift Shop, the Year in Review and People's Choice

- Status: Accepted
- Date: 2026-11-30
- Spec: [checks-and-tests.md](../specs/checks-and-tests.md),
  [attractions.md](../specs/attractions.md), [season-card.md](../specs/season-card.md)
- Supersedes: [ADR 0030](0030-peoples-choice-on-an-issue.md),
  [ADR 0047](0047-year-in-review-answers.md),
  [ADR 0056](0056-peoples-choice-behind-a-flag.md), the four features of
  [ADR 0046](0046-launch-behind-feature-flags.md) and the Year in Review part
  of [ADR 0055](0055-levels-and-year-in-review-behind-flags.md)

## Context

Six parts of the site waited behind feature flags, off on the live site:
**Remix this booth**, the **Elf Engineer** badge, the **Gift Shop**, the
**advent calendar** ([ADR 0046](0046-launch-behind-feature-flags.md)), the
**Year in Review** ([ADR 0055](0055-levels-and-year-in-review-behind-flags.md))
and **People's Choice** ([ADR 0056](0056-peoples-choice-behind-a-flag.md)).
ADR 0046 kept their code so they could come back. Each still cost a gate
tested both ways, deploy steps that read the GitHub API on every run, issue
forms, assessment skills and loops in `tessl.json`, and specs to keep true.
The maintainer decided none of them will launch.

## Decision

Remove all six completely, with their flags:

- **The flags.** `remix`, `elfEngineer`, `giftShop`, `advent`, `yearInReview`
  and `peoplesChoice` are gone from `src/feature-flag-names.ts`, with every
  gate and test that switched them. `levels` is the one flag left, so the
  flag mechanism stays. With no attraction held back, `attractionShown` goes
  too.
- **Remix.** The "Remix this booth" link and `remixUrl`. A request that starts
  from someone's booth is an ordinary booth request, assessed like any other.
- **The Elf Engineer badge.** Its holders baked into the page, the elf-hat pin
  on stalls, "See @login's own factory", the badge images and
  `badges/index.html`, its form, its rules and checks, the
  `assess-badge-request` skill and its loop.
- **The advent calendar.** `#/advent`, its challenges, the decorations on
  stalls, the season card's count, its form, the `assess-advent-challenge`
  skill and its loop.
- **The Gift Shop.** The attraction, its `shopfront` landmark and the gift
  shelf plugin it showed.
- **The Year in Review.** The attraction, its level, its `gallery` landmark and
  gallery props, the answers baked in at build, its form, the
  `welcome-year-in-review` skill and its loop.
- **People's Choice.** The list below the map, the ballot link on a booth's
  panel, the stalls' trophies and the deploy step that commented on the ballot
  and counted its votes. With it the deploy no longer writes to issues.

The Gift Shop's and the Year in Review's pinned spots, 8 and 12, stay empty:
a spot's number always means the same place, so no other attraction moves.

A superseded record keeps naming what it decided about, so the check that
docs name only files that exist (`scripts/docs-paths.test.ts`) skips a record
whose status is superseded.

## Alternatives considered

- **Keep them behind their flags.** Rejected: the maintainer has no plan to
  switch them on, and every gate, deploy step and loop still had to be kept
  working.
- **Remove only the code and keep the specs and skills.** Rejected: a spec or
  a skill for something that isn't there would mislead the next reader and the
  factory.

## Consequences

The site, the deploy and `tessl.json` are smaller, and the deploy asks the
GitHub API for less. Bringing any of these back means building it again from
git history, against the code as it is then, with a new record.
