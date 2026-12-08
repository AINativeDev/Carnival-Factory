# 0092. The assessors ask no question about what the builder settles on its own

- Status: Accepted
- Date: 2026-12-08

## Context

The assessment skill listed fast flashing among the parts of a request a
booth can't do, so an assessor answered it with a proposal, which waits for
the author's yes ([ADR 0082](0082-assessed-by-consensus.md)). A request for a
tree that "flashes brighter" on a tap got one assessor's accept and the
other's proposal of a tree that slowly brightens. The votes differed, so the
request went to a maintainer, and nothing was built.

The question was not needed. The builder already draws lights as a slow glow
or twinkle (the build-a-booth skill, the flashing rule in `docs/style.md`),
and the smoke test's flashing check fails a booth that flashes
([ADR 0026](0026-end-to-end-tests.md)).

## Decision

A detail the builder settles on its own is no reason to ask, propose or
decline: the assessors accept. Flashing lights are one such detail, and a
scene with more in it than fits is another. A proposal is only for a part a
booth can't do or mustn't show: sound, links, someone else's character, a
real person, a stall shape the map doesn't draw.

## Alternatives turned down

- **Keep the proposal, and tell the two assessors to agree.** They read apart
  by design, and a softer word for "flash" is a matter of taste they will
  keep splitting on.
- **An accept that carries a note for the author.** It needs a new kind of
  vote and reply for a detail the author sees in the preview anyway.

## Consequences

- The author of such a request gets a booth without answering anything, and
  may find a flash drawn as a glow. They can ask for a change with a new
  request.
- Fewer split votes reach a maintainer. Nothing checks that an assessor
  follows the rule but the skill itself; a split vote still goes to a
  maintainer.
- The rule against flashing is unchanged, and still enforced by the build
  skill and the flashing check.
