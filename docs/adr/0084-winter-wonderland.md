# 0084. This edition is Winter Wonderland, and the intro says so in the launch's words

- Status: Accepted
- Date: 2026-12-04
- Spec: [intro.md](../specs/intro.md)

## Context

[ADR 0037](0037-carnival-factory-and-plain-words.md) named the site Carnival
Factory and this edition "Christmas edition". Before going live the edition
was renamed, so the carnival reads as a winter one for everyone, and the
intro's copy was edited to say what the visitor can do and who builds it.

## Decision

- This edition is **Winter Wonderland**: "Carnival Factory – Winter
  Wonderland" in full. It is still one setting, `site.edition` in
  `src/settings.ts`. The place inside the edition stays the North Pole.
- The intro reads:
  - its lead, "Get your spot on the carnival map and bring your ideas to life
    with Tessl.";
  - **Build a booth.** "Describe what you want to build in a GitHub issue.";
  - **The factory builds it.** "Powered by Tessl, the software factory
    builds, tests and reviews your creation.";
  - **It lands on the map.** "Your booth joins the carnival for everyone to
    enjoy.";
  - its two ways on, **Explore the carnival** and **Build a booth**.
- The lead keeps the glossary's words, a spot and never a plot to claim
  ([ADR 0049](0049-spots-in-the-code.md)): the copy as first proposed said
  "Claim your plot".

## Consequences

- ADR 0037's name for the edition is replaced by this one. Its name for the
  site and its plain words stand.
- The intro's button says **Build a booth** where the map's own says **Get a
  booth**. Both open the same form.
- Links out are tagged as the launch's reports read them: `utm_source=carnival_factory`,
  `utm_medium=referral`, `utm_campaign=winter_wonderland`, and `utm_content`
  naming the link: `product_signup`, `event_registration`, `academy`,
  `podcast`, `blog`, and `youtube` and `home` for the two the launch didn't
  name. The medium used to be the place the link sat in; that is no longer
  sent. Signing up goes to `https://tessl.io/signup`.
