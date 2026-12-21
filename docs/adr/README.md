# Architecture decision records

Each file records one decision: what we decided, why, and what it costs. Specs
in [`../specs/`](../specs/) say what the system does; these say why it is that
way, so a later change can tell a deliberate choice from an accident.

- Write one when a change makes a choice a future reader would question, or
  reverses an earlier one, and for every decision maintainers make in
  discussion, the same day, even before any code changes.
- A decision still being weighed is **Proposed**, with its options and open
  questions; it becomes **Accepted** when it's made.
- Number them in order and never reuse a number. To change a decision, add a
  new record and mark the old one **Superseded by** it; don't rewrite history.
- A record replaced wholly or in part changes only its `Status:` line and its
  row below, as [0037](0037-carnival-factory-and-plain-words.md)'s Status line
  does for a part. The rest of it stays as it was.
- Before adding a record, look below for a **Proposed** one on the same
  question. A new record that settles it marks it **Superseded by** itself, or
  the Proposed one is accepted in place instead.
- Consequences claim only what the change enforces. A time bound, an absolute
  ("never", "always") or a ratio names what enforces it, or states its limit.
- Keep them short: the decision, the alternatives turned down and the
  consequences. How the result behaves belongs in its spec, which the record
  links. Link the pull requests that carried it out.

## Records

| No.                                                | Decision                                                               | Status                                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [0038](0038-north-pole-links.md)                   | The North Pole's own levels link out, from maintainer code             | Accepted                                                                            |
| [0001](0001-record-decisions.md)                   | Record functionality in specs and decisions in ADRs                    | Accepted                                                                            |
| [0002](0002-requests-are-data.md)                  | A request is a spec, never instructions                                | Accepted                                                                            |
| [0003](0003-identity-by-numeric-id.md)             | Only maintainers steer the factory, known by numeric id                | Accepted                                                                            |
| [0004](0004-sandbox-every-square.md)               | Run every square in a sandboxed frame and worker                       | Accepted                                                                            |
| [0005](0005-inline-square-worker.md)               | Build the square's worker into the frame's script                      | Accepted                                                                            |
| [0006](0006-assess-before-building.md)             | Assess every request before the factory builds it                      | Accepted                                                                            |
| [0007](0007-latest-request-wins.md)                | One request type per booth, and the latest wins                        | Accepted                                                                            |
| [0008](0008-auto-merge-gate.md)                    | Booth changes merge on their own behind a strict gate                  | Accepted                                                                            |
| [0009](0009-no-network-from-the-page.md)           | The page never calls the network: data is baked in at build            | Accepted                                                                            |
| [0010](0010-plots-stay-put.md)                     | Plots stay put, and construction sites are never committed             | Accepted                                                                            |
| [0011](0011-levels-are-plain-data.md)              | A level is plain data plus sandboxed squares                           | Accepted                                                                            |
| [0012](0012-fast-booth-builds.md)                  | Booths get their own lighter factory action                            | Accepted, faster model superseded by [0072](0072-booths-wow-in-the-first-second.md) |
| [0013](0013-scoped-smoke-test.md)                  | Smoke-test only the changed booth on a booth pull request              | Accepted, map-wide tests superseded by [0051](0051-booth-only-smoke.md)             |
| [0014](0014-carnival-folder.md)                    | What people make lives in `carnival/`, the map in `src/`               | Accepted                                                                            |
| [0015](0015-phones-first-class.md)                 | Phones get the same map, with touch of their own                       | Accepted                                                                            |
| [0016](0016-enforce-every-rule.md)                 | Every rule we set is enforced, deterministically where we can          | Accepted                                                                            |
| [0017](0017-reporting-a-booth.md)                  | How visitors report a problem with a booth                             | Superseded by [0085](0085-report-a-booth.md)                                        |
| [0018](0018-community-made-notice.md)              | How the map says booths are community-made                             | Superseded by [0086](0086-community-made.md)                                        |
| [0019](0019-small-files.md)                        | Code files stay under 200 lines                                        | Accepted                                                                            |
| [0020](0020-keep-eslint.md)                        | Keep ESLint for code, rather than move to Oxlint                       | Accepted                                                                            |
| [0021](0021-knip.md)                               | Knip finds unused code, exports and dependencies                       | Accepted                                                                            |
| [0022](0022-lint-everything-on-edit.md)            | Lint code, JSON, Markdown and shell, and check on every agent edit     | Accepted                                                                            |
| [0023](0023-meaningful-names-and-docs.md)          | Names and comments say why, not only what                              | Accepted                                                                            |
| [0024](0024-test-first.md)                         | Write the test first                                                   | Accepted                                                                            |
| [0025](0025-test-coverage.md)                      | 99% test coverage: new lines now, the whole codebase over time         | Accepted                                                                            |
| [0026](0026-end-to-end-tests.md)                   | What people see is tested end to end                                   | Accepted                                                                            |
| [0027](0027-strict-typescript.md)                  | Strict TypeScript, held by a baseline that only shrinks                | Accepted                                                                            |
| [0028](0028-analytics.md)                          | Cookieless analytics with PostHog                                      | Accepted, what is sent widened by 0094                                              |
| [0029](0029-booth-craft.md)                        | Squares meet the code conventions too, and show it                     | Accepted                                                                            |
| [0030](0030-peoples-choice-on-an-issue.md)         | People's Choice votes on a pinned issue, not a discussion              | Superseded by [0071](0071-remove-switched-off-features.md)                          |
| [0031](0031-changed-branches-too.md)               | Changed lines need their branches tested too                           | Accepted                                                                            |
| [0032](0032-browser-coverage-counts.md)            | Browser tests count towards coverage, line by line                     | Accepted                                                                            |
| [0033](0033-attached-pictures.md)                  | Participants can attach a picture for the factory to draw from         | Accepted                                                                            |
| [0034](0034-ratchet-on-main.md)                    | The coverage floor is raised on main, not in pull requests             | Superseded                                                                          |
| [0035](0035-north-pole-levels.md)                  | The North Pole has levels of its own, opened from a landmark           | Proposed                                                                            |
| [0036](0036-no-oversize-files.md)                  | No code file over 200 lines, with no exceptions                        | Accepted                                                                            |
| [0037](0037-carnival-factory-and-plain-words.md)   | Name the site Carnival Factory, and use plain words for spots          | Accepted, code names superseded by 0049, edition name superseded by 0084            |
| [0039](0039-coaster-ridden-in-list-order.md)       | A level's coaster is ridden in the order its pieces are listed         | Accepted                                                                            |
| [0040](0040-indoor-levels.md)                      | Indoor levels: a room with back walls, furniture and items on displays | Accepted                                                                            |
| [0041](0041-ride-levels.md)                        | A ride level is ridden in the coaster's car, station to station        | Accepted                                                                            |
| [0042](0042-attractions-stand-as-what-they-are.md) | Built-in attractions stand as what they are, and stalls vary           | Accepted                                                                            |

## Template

```md
# NNNN. <Decision, as a short sentence>

- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD
- Pull requests: #n
- Spec: [<spec>](../specs/<spec>.md)

## Context

<the problem and the forces at play>

## Decision

<what we chose, in a few sentences>

## Alternatives considered

<each option turned down, and why>

## Consequences

<what gets easier, what gets harder, what we must keep doing>
```

| [0044](0044-coverage-per-file.md) | Every file holds 99% coverage, with no exceptions | Accepted |
| [0045](0045-feedback-and-ideas-stay-open.md) | Feedback and ideas have forms of their own, and stay open | Accepted |
| [0046](0046-launch-behind-feature-flags.md) | Launch with unfinished features behind feature flags | Accepted; its four features removed by [0071](0071-remove-switched-off-features.md) |
| [0047](0047-year-in-review-answers.md) | Year in Review answers are moderated and baked in at build | Superseded by [0071](0071-remove-switched-off-features.md) |
| [0048](0048-a-level-unlocks-after-a-booth.md) | A level unlocks after a booth | Accepted |
| [0049](0049-spots-in-the-code.md) | Spots in the code too, not plots | Accepted |
| [0050](0050-risk-check-after-smoke.md) | The risk check starts when the smoke test passes | Accepted |
| [0051](0051-booth-only-smoke.md) | A booth-only pull request runs only its booth's browser tests | Accepted |
| [0052](0052-no-hourly-limit.md) | No hourly limit on a person's booth merges | Accepted |
| [0053](0053-square-only-check.md) | A booth-only or level-only pull request checks just that folder | Accepted |
| [0054](0054-history-only-after-a-merge.md) | Read the squares' history only after a merge | Accepted, superseded in part by 0100 |
| [0055](0055-levels-and-year-in-review-behind-flags.md) | Levels and the Year in Review wait behind feature flags | Accepted; its Year in Review part superseded by [0071](0071-remove-switched-off-features.md) |
| [0056](0056-peoples-choice-behind-a-flag.md) | People's Choice waits behind a feature flag | Superseded by [0071](0071-remove-switched-off-features.md) |
| [0057](0057-a-visit-is-the-booth-not-a-room.md) | A visit is the booth, not a room | Accepted |
| [0058](0058-tessl-places-open-as-booths.md) | The Tessl places and AI DevCon open as booths | Accepted |
| [0059](0059-one-settings-file.md) | One settings file | Accepted |
| [0060](0060-dependabot.md) | Dependabot keeps the packages up to date | Accepted; weekly schedule Superseded by [0075](0075-dependabot-daily.md) |
| [0061](0061-mutation-testing.md) | Mutation testing holds the tests to catching changes | Accepted |
| [0062](0062-frame-budget-slack.md) | A little more slack for a square's frame on CI | Accepted |
| [0063](0063-factory-and-academy-explain.md) | The Factory and the Academy explain, and send the visitor on | Accepted |
| [0064](0064-keys-inside-a-square.md) | A square hears the arrows, Enter and Space while someone is inside | Accepted |
| [0065](0065-nudge-to-build-your-own.md) | A well-timed nudge to build your own, and the Academy's ticket as a real request | Accepted |
| [0066](0066-mutation-debt-ticket.md) | A failing weekly mutation run files a ticket the factory fixes | Accepted, handoff superseded by [0074](0074-ticket-handoff.md) |
| [0067](0067-overrides-for-dev-tool-advisories.md) | npm overrides for advisories in the development tools | Accepted |
| [0068](0068-override-cleanup.md) | A weekly run files a ticket when an override can go | Accepted, handoff superseded by [0074](0074-ticket-handoff.md) |
| [0069](0069-follow-tessl-docs.md) | A daily run follows Tessl's docs and suggests what to adopt | Accepted, handoff superseded by [0074](0074-ticket-handoff.md) |
| [0070](0070-tessl-json-described-and-grouped.md) | Every loop in tessl.json is described and grouped | Accepted |
| [0071](0071-remove-switched-off-features.md) | Remove the Elf Engineer badge, the advent calendar, Remix, the Gift Shop, the Year in Review and People's Choice | Accepted |
| [0072](0072-booths-wow-in-the-first-second.md) | Booths wow in their first second | Accepted |
| [0073](0073-sound-off-by-default.md) | The site's first sound: off by default, made in the browser | Accepted |
| [0074](0074-ticket-handoff.md) | Ticket-filing workflows hand work over through one script that survives retries | Accepted |
| [0075](0075-dependabot-daily.md) | Dependabot looks every day | Accepted |
| [0076](0076-main-broken-ticket.md) | A red main files a ticket for the factory | Accepted |
| [0077](0077-what-a-pull-request-says-is-not-proof.md) | What a pull request says about itself is not proof | Accepted |
| [0078](0078-workflows-hold-their-tokens-close.md) | Workflows hold their tokens close | Accepted |
| [0079](0079-the-deploy-trusts-only-its-own-state.md) | The deploy trusts only its own state | Accepted |
| [0080](0080-builders-with-less-access.md) | The agents that build get less access | Accepted |
| [0081](0081-the-gate-waits-for-the-security-scan.md) | The gate waits for the security scan | Accepted |
| [0082](0082-assessed-by-consensus.md) | A request is assessed by two models, and a workflow applies what they agree on | Accepted, an assessor's words on a held request superseded by 0093, one assessor's question superseded by 0095 |
| [0083](0083-pull-request-target-by-policy.md) | Five workflows may run on pull_request_target, by a recorded policy | Accepted |
| [0084](0084-winter-wonderland.md) | This edition is Winter Wonderland, and the intro says so in the launch's words | Accepted |
| [0085](0085-report-a-booth.md) | A problem with a booth is reported in an issue form, to a maintainer | Accepted |
| [0086](0086-community-made.md) | The map says booths are community-made, and not endorsed by the organisers | Accepted |
| [0087](0087-node-types-follow-node.md) | Node's types follow the Node we run, and Dependabot never offers them a major version ahead | Accepted |
| [0088](0088-the-reviewers-model-is-pinned.md) | The code reviewer's model is named in the repository, from a different maker than the builders' | Accepted |
| [0089](0089-the-risk-check-on-another-makers-model.md) | The booth risk check runs on another maker's model than the builder's | Accepted |
| [0090](0090-tickets-a-maintainer-can-decide-from.md) | The findings loop writes tickets a maintainer can decide from | Accepted |
| [0091](0091-vulnerabilities-are-reported-privately.md) | Vulnerabilities are reported privately, through GitHub | Accepted |
| [0092](0092-no-question-for-what-the-builder-settles.md) | The assessors ask no question about what the builder settles on its own | Accepted |
| [0093](0093-a-held-request-says-why.md) | A request held for a maintainer says what each assessor would do | Accepted |
| [0094](0094-pageviews-for-web-analytics.md) | Page views and a session id, for PostHog's web analytics | Accepted |
| [0095](0095-one-assessors-question-goes-to-the-author.md) | One assessor's question goes to the author | Accepted |
| [0096](0096-a-wider-frame-budget-for-the-map-on-ci.md) | A wider frame budget for the map on CI | Accepted |
| [0097](0097-the-risk-check-holds-for-its-named-reasons.md) | The risk check holds a booth for its named reasons only | Accepted |
| [0098](0098-squares-in-view-always-run.md) | Squares in view always run | Accepted |
| [0099](0099-github-enforces-the-merge-decision.md) | GitHub enforces the merge decision, through one status | Proposed |
| [0100](0100-the-map-publishes-after-full-ci.md) | The live map publishes after full CI passes on main | Proposed |
| [0101](0101-previews-of-shared-code-wait-for-a-code-owner.md) | Previews of shared code wait for a code owner | Proposed |
