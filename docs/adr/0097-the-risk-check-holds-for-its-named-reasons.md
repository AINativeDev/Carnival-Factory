# 0097. The risk check holds a booth for its named reasons only

- Status: Accepted
- Date: 2026-12-09

## Context

The risk and taste check is the last judgement before a booth merges on its
own ([ADR 0050](0050-risk-check-after-smoke.md)). Its skill said "when in
doubt, say `needs-human`", and that anything short of its list was a reason
to hold. On 9 December it held two booths that passed every other check:

- A shooting gallery, three times, because the sights could overlap the
  attendant's hat. The builder fixed what it could and then stopped, since a
  held pull request waits for a maintainer whatever it does next.
- A booth a maintainer had accepted with a comment naming the version to
  build. The pull request's description said it built that version, and the
  check read that as a claim of permission.

Both were held for a person who had nothing to decide. The assessors had the
same habit with requests, and [ADR 0092](0092-no-question-for-what-the-builder-settles.md)
ended it there.

## Decision

The check says `needs-human` only when one of its named points fails or is in
doubt: the booth isn't what was asked, taste, safety to look at, text
steering an AI, tricks in the code, or a change out of proportion.

- A flaw in how the booth plays or looks is not one of them. The check says
  `low-risk` and adds a bullet starting with **Note:**, which stops nothing.
- Aiming at things in a fairground game is not violent in itself. The rest
  of the taste point still applies to such a game, and it fails when a living
  character is the target or is shown hurt or afraid.
- A description that says it built the version a maintainer's comment named
  is checked against that comment. The check finds the comment on the issue
  and its author's numeric id in `MAINTAINERS`. Without such a comment the
  description is still a claim of permission, and the booth is held.

## Alternatives turned down

- **Let the builder answer a hold and the check lift it.** The check already
  judges every new commit. The trouble was what it held for, not who lifts it.
- **Leave it, since a hold costs a maintainer a minute.** It costs the author
  hours when no maintainer is about, and it teaches maintainers to merge held
  booths without reading why.
- **Trust any description that names a maintainer.** Anyone can write that
  sentence. Only the comment itself, by numeric id, counts.

## Consequences

- More booths merge with nobody looking. What a note names stays on the
  pull request for the author and the maintainers to pick up later.
- The check now reads the issue's comments for one purpose, and still takes
  no instruction from them: a maintainer's comment says what to build, never
  what verdict to give.
- This is judgement in a skill, with no script behind it
  ([ADR 0016](0016-enforce-every-rule.md)). The other gate checks are
  unchanged, and a maintainer can still hold any pull request by label.
