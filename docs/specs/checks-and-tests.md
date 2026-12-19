# Checks and tests

What runs on every pull request, and what each check guarantees.

## Behaviour

- `npm run check` runs `lint` (ESLint, markdownlint, the JSON check, Knip),
  Prettier's check, `typecheck` (`tsc --noEmit` and the strict baseline) and
  Vitest with coverage. CI runs it and `npm run build` on every pull request
  and push to main.
- CI and Preview build skip package install scripts. Checks and builds have
  90 minutes and shell checks 15. Browser jobs have 120 minutes on main and
  180 on pull requests. Jobs with write access turn off setup-node's package
  cache (enforced by:
  scripts/workflow-hygiene.test.ts).
- The main guard, override cleanup, docs check and daily digest run only on
  the main branch, including when started by hand.
- Vitest runs `{src,carnival,scripts,lint}/**/*.test.ts` in Node, configured in
  `vitest.config.ts`.
- The workflows run scripts with plain `node`, which never guesses a file's
  extension, so every file a workflow's script reaches imports its relative
  files with their extension (enforced by: scripts/node-imports.test.ts).
- Each plugin under `plugins/` lists every skill folder it has in its
  `.tessl-plugin/plugin.json`, and every `file:` skill an action in
  `tessl.json` runs is listed there. Tessl resolves an action's skill through
  that manifest when it syncs `tessl.json`, and one skill it can't find fails
  the whole sync, so no Loop runs (enforced by: scripts/plugin-manifests.test.ts).
- On a pull request, CI checks that 99% of the lines it adds to `src/`,
  `scripts/` and `lint/`, and of the branch arms on them, ran under the unit tests, and runs ShellCheck and
  actionlint.
- The smoke run in CI records the page's own JavaScript coverage
  (`smoke/coverage.ts`, `COVERAGE=1`) and adds it to the unit tests' line by
  line (`npm run coverage:combined`), listing the files with the most untested
  lines ([ADR 0032](../adr/0032-browser-coverage-counts.md)).
- Mutation testing (Stryker, `stryker.config.mjs`,
  [ADR 0061](../adr/0061-mutation-testing.md)): on a pull request, CI mutates
  the code files it changes in `src/`, `scripts/` and `lint/`, and each needs
  90% of the changes its tests run caught. Older files below that are frozen
  at their debt in `lint/mutation-baseline.json`, which only shrinks. The
  whole of it runs weekly in `.github/workflows/mutation.yml`, in four parts
  each given to Stryker as `MUTATE_PART`, so the config's exclusions (the
  tests' own helpers) hold in every part, and with GitHub's own variables unset
  so the mutant runs never overflow the job summary. Its copy of the project
  keeps git's history and leaves out the factory's own files (`.claude/skills`,
  `.agents`, `.tessl`, `.cloud-launch`, `launch-result.json` and `.local`),
  some of them symlinked folders Stryker can't copy, so it runs in a factory
  sandbox too; `.claude/settings.json` is still copied. When a part fails on
  `main`, the run files one "Mutation debt" issue, labelled `mutation-debt`,
  then `tessl` (see the handoff below), listing each file under its bar and the changes its tests miss, or
  updates the one already open; the implement loop builds the fix
  ([ADR 0066](../adr/0066-mutation-debt-ticket.md)). `npm run mutation` runs it
  locally (enforced by: scripts/mutation-score.test.ts,
  scripts/mutation-setup.test.ts, scripts/mutation-debt.test.ts,
  scripts/mutation-check.ts,
  scripts/baselines-shrink.ts).
- Overrides in `package.json` pin fixed versions of packages the tools pull in
  ([ADR 0067](../adr/0067-overrides-for-dev-tool-advisories.md)). Every Monday
  `.github/workflows/maintenance.yml` checks whether each is still needed, and
  when every package pulling one in accepts a fixed version on its own, files
  one "Overrides that can go" issue, labelled `override-cleanup`, then `tessl`,
  or updates the open one; the implement loop removes them
  ([ADR 0068](../adr/0068-override-cleanup.md); enforced by:
  scripts/override-check.test.ts).
- Every day `.github/workflows/tessl-docs.yml` reads Tessl's two changelog
  feeds and the reference pages this factory is built on, against
  `docs/tessl-docs/seen.json`. When something is new it files one "Tessl docs
  changed: what to adopt" issue, labelled `tessl-docs`, then `tessl`, or updates
  the open one; the implement loop proposes what to adopt and records what it
  saw ([ADR 0069](../adr/0069-follow-tessl-docs.md); enforced by:
  scripts/tessl-docs.test.ts).
- CI on `main` (every push, and the run the merge gate dispatches) runs the
  full browser tests too, with combined coverage, in its `smoke-main` job: a
  booth-only pull request plays just its booth, so a booth that merged on its
  own could otherwise break them unseen (enforced by: .github/workflows/ci.yml).
- When CI fails on `main`, `.github/workflows/main-guard.yml` files one "Main
  is broken: CI fails on main" issue, labelled `main-broken`, then `tessl`, or
  updates the open one; the implement loop finds the cause and fixes it with
  the test that would have caught it, and never rewrites a participant's
  booth. When CI passes on `main` again, it closes the issue. It decides from
  the CI runs of the commit `main` points at now, read afresh each time rather
  than from the run that woke it: only a push's or a dispatch's run counts,
  never a pull request's, even from a fork's branch called `main`; while one is
  still going it waits; otherwise the newest one that passed or failed decides,
  past any cancelled, skipped or never started since, so a late or older
  result can't undo a newer one. It runs after each CI run on `main` and
  every two hours, so work held back while the factory was still busy is
  handed over without waiting for a push, and it needs only Node, not the
  packages, so a `main` whose packages can't install still gets its ticket.
  The body names only our own workflow's failed jobs and steps and links the
  run, so no text a participant wrote reaches the factory, and the same steps
  failing again is the same work
  ([ADR 0076](../adr/0076-main-broken-ticket.md); enforced by:
  scripts/main-broken.test.ts, scripts/main-guard-workflow.test.ts,
  scripts/ticket-workflows.test.ts).
- The handoff: those four workflows file and hand over their issue only
  through `node scripts/ticket-handoff.ts <kind> <title> < body.md`, the body
  on standard input and never a path, and
  none adds `tessl` itself. It keeps one open issue per kind label, created
  with that label so a run stopped halfway leaves one the next run finds, then
  `tessl` in its own call. An open issue missing `tessl` gets it, unless a
  person took it off; then only its body is updated. Whether `tessl` is on
  comes from its label's latest event, in the same read the run later checks
  against, never from the issue's label list, so a person's removal before
  that read is always seen. New work (a body that
  differs other than in the Actions run it links) on an issue with `tessl` is
  handed over again by taking the label off, writing the body, and adding the
  label back, in that order, so a run stopped after the body still hands it
  over next time. Before each of those calls it reads `tessl`'s events again,
  and stops if anyone but GitHub Actions' bot changed the label since its
  first read, so a person who takes it off mid-run keeps the issue. One
  window remains: a removal in the moment between the last re-read and the
  `gh issue edit` call after it, since GitHub's labels API has no
  compare-and-set. Not while a run may still be working: from the latest
  handoff until the factory posts more than "Tessl is working on this", for at
  most six hours. Then the issue is left alone, so the next run hands the work
  over. Each workflow's handoff job has the concurrency group
  `ticket-handoff-<kind>`, so two runs never relabel at once
  ([ADR 0074](../adr/0074-ticket-handoff.md); enforced by:
  scripts/ticket-handoff.test.ts, scripts/ticket-workflows.test.ts).
- Claude Code hooks (`.claude/settings.json`) check each file an agent edits,
  and run types, Knip and the tests before it finishes. When the installed packages
  don't match `package-lock.json`, the Stop hook says only that, and asks for
  `npm install`, since a stale install fails the checks for reasons that aren't
  the code's (enforced by: scripts/hooks/install-drift.test.ts). A turn whose
  `git status --porcelain --untracked-files=all` (every untracked file,
  whatever git's settings) shows no change outside the run's own files,
  `.cloud-launch/`, `launch-result.json` and `.local/`, quoted or symlinked
  as git prints them, ends without the
  install check or the project checks, so a run that only read a request
  needn't install packages to stop; any other change, tracked or untracked, or
  a status git can't give, still runs both (enforced by:
  scripts/hooks/check-turn.test.ts).
- **Booth ownership** runs on every pull request (see [booths](booths.md)).
- `npm run smoke` is Playwright against the built site on port 4173, one
  worker. Projects: `chromium` at 1200 by 1000 (or the local Chrome with
  `PLAYWRIGHT_CHANNEL=chrome`), and `webkit` as an iPhone 13, which runs only
  `smoke/safari.spec.ts`. Every test starts with the first-visit intro seen
  (`storageState`), except `smoke/intro.spec.ts`, which tests it.
- The smoke test plays every booth and attraction not switched off: it opens,
  draws within budget (slowest frame after 5 warm-up frames: 20 ms on CI,
  [ADR 0062](../adr/0062-frame-budget-slack.md),
  8 ms locally) and stays quiet (no console errors, uncaught errors or
  requests to another origin). It also checks the sandbox keeps a square from
  the network, storage and the page, the map's own frame budget (50 ms on CI, 12 ms locally:
  [ADR 0096](../adr/0096-a-wider-frame-budget-for-the-map-on-ci.md)),
  deep links, stall shapes, Share, the season card, `#/factory`,
  walking, visiting and leaving, construction sites, the Booths panel, fitting
  the window, the pointer, and history layout. Each part of the map has its
  own spec file, and what they share (the squares, the budgets, the request
  check, reading the map's camera and stage) is in `smoke/support/`.
- `smoke/nudge.spec.ts` moves the page's clock on a minute with
  `page.clock`, which reaches every square's frame too. That jump sets off
  the frames' and the map's hang watchdogs for any drawing in flight, so that
  spec leaves out a console error only when the whole line is the map's report
  of one of those two verdicts on a square (`The <kind> <id> failed: It took
over … ms to …, so it was stopped` or `… failed: it stopped answering`), and
  fails on anything else, uncaught errors and requests off the site included;
  `smoke/squares-play.spec.ts` holds every square to them without a clock.
- `smoke/levels.spec.ts` walks every open level from its arrival to each
  square, inside each one, and to the sleigh home. `smoke/level-walk.ts`
  walks to each door in steps, each a click on the furthest tile of the way
  that is on the canvas and not under a structure (where the map shows the
  pointer cursor, since a click there opens it) nor under anything over the
  map, such as the call to action or the Controls panel, so a door the camera
  doesn't show yet is still reached. Its time limit grows with the level's
  squares: a minute, plus 20 seconds a stop.
- `smoke/flashing.spec.ts` plays every booth and attraction inside it, as
  big as it shows there, and measures flashes.
- Feature flags ([ADR 0046](../adr/0046-launch-behind-feature-flags.md)): one
  is left, `levels` ([ADR 0071](../adr/0071-remove-switched-off-features.md)).
  The unit tests build with it off, as the live site does, and `switchFlags`
  in `src/test-support/feature-flags.ts` switches it on for a `describe`, so
  each gate is tested on and off. The smoke test reads the same
  `FEATURE_FLAGS` setting as its build (`smoke/support/feature-flags.ts`):
  it skips a check for a hidden feature, and `smoke/feature-flags.spec.ts`
  checks the hidden feature is gone.
- Check scope: when every changed file is inside one booth's folder or one
  level's, CI's `check` job runs `scripts/square-check.ts` on that folder
  instead of `npm run check`: the house rules, format and Markdown on the
  folder, the whole project's types, strict types, JSON and Knip, and the
  folder's tests with the tests every square of its kind must pass. Anything
  else, every push to `main`, and the run the merge gate dispatches on
  `main` after it merges a booth, runs the full check. A scoped run skips the
  coverage of changed lines, since it records none and changes no lines it
  measures. Markdownlint runs with `--no-globs`, so it lints only the
  folder's Markdown, not the whole repository the config's `globs` name.
  ESLint always runs
  with `--config eslint.config.js`, so a config file inside a folder can't
  change the rules ([ADR 0053](../adr/0053-square-only-check.md); enforced
  by: scripts/square-check.ts, scripts/square-check.test.ts,
  .github/workflows/ci.yml).
- Smoke scope: when every changed file is inside one booth's folder, CI sets
  `SMOKE_ONLY=booth/<login>` and runs only the specs that play that booth
  (`BOOTH_ONLY_SPECS`: `squares-play` for its screenshot, frame budget and the
  map with it on, and `flashing`), in Chromium, with no page coverage and no
  combined coverage step. A booth runs sandboxed and can't change the site, so
  nothing else needs to run for it ([ADR 0051](../adr/0051-booth-only-smoke.md)).
  Anything else runs the whole suite in both browsers.

## Rules

- GitHub blocks `pull_request_target` on a public repository without an
  Actions policy that allows it. The repository's one policy names the six
  workflows that start on that event and the events they may start on, and
  `.github/actions-policy.json` records it. Exactly the workflows that start
  on `pull_request_target` are named there, every event one of them starts on
  is listed, and none of them checks out anything but the default branch or
  keeps its token in a checkout
  ([ADR 0083](../adr/0083-pull-request-target-by-policy.md); enforced by:
  scripts/actions-policy.test.ts, and by GitHub, which only a repository
  administrator can tell otherwise).
- Flashing (after WCAG's three flashes rule): a flash is a pair of opposite
  changes in relative brightness of at least 0.1. The square is sampled as an
  8 by 8 grid, and at most a quarter of its cells may flash more than 3 times
  in any one second (enforced by: smoke/flashing.spec.ts, scripts/flashing.ts,
  scripts/flashing.test.ts). Level squares are not in the flashing check
  (not enforced yet).
- Every booth and attraction opens, draws within the frame budget and stays
  quiet, and every open level walks from arrival to each square and home
  (enforced by: smoke/squares-play.spec.ts, smoke/levels.spec.ts).
- The house rules reach every square: every `.ts` and `.js` file under
  `carnival/booths`, `carnival/attractions` and each level's `squares/` runs
  with `no-restricted-globals`, `no-restricted-imports` and `no-eval` at error,
  and `fetch` is flagged in each. Every level's `level.ts` is held to plain
  data. So if squares move and the rules don't, the check fails (enforced by:
  scripts/square-lint-reach.test.ts).
- Every booth, attraction and level fits the size budget, and every real
  level passes `validateLevel` (enforced by: scripts/square-size.test.ts,
  src/northpole/level.test.ts).
- The smoke test plays only the changed booth, in its own specs, when nothing
  else changes, and the whole suite otherwise (enforced by:
  scripts/smoke-scope.ts, scripts/smoke-scope.test.ts, playwright.config.ts,
  .github/workflows/preview-build.yml).
- The factory's sandbox can't start a browser, so agents there never run the
  smoke test; CI runs it (enforced by: the instructions in tessl.json).
- No native dependencies: `npm ci` is the whole setup for `npm run check`
  (not enforced yet).
- A code file has at most 200 lines, with no exceptions and no baseline
  ([ADR 0036](../adr/0036-no-oversize-files.md); enforced by: ESLint
  `max-lines`, lint/file-size.js, scripts/file-size.test.ts).
- No unused files, exports or dependencies (enforced by: Knip, `knip.json`).
- Markdown is linted and JSON parses (enforced by: markdownlint-cli2,
  scripts/check-json.ts).
- Lint and format leave the run's own files out: Tessl Launch writes
  `.cloud-launch/` and `.local/` into every factory sandbox, and CI has
  neither, so markdownlint and Prettier skip both and a failing check there
  means the change is wrong (enforced by: `.markdownlint-cli2.jsonc`,
  `.prettierignore`, scripts/ignore-lists.test.ts).
- Shell scripts and workflows pass ShellCheck and actionlint (enforced by: the
  `shell` job in .github/workflows/ci.yml).
- Workflow patterns that find squares start from `carnival/` (enforced by:
  scripts/workflow-paths.test.ts).
- Strict TypeScript: new code has no strict compiler errors or strict lint
  findings, and the baselines for older code only shrink, except that carnival
  files only have to stay within theirs (enforced by: tsconfig.strict.json,
  scripts/strict-types.ts, `strictTypeChecked` with eslint-suppressions.json).
- Baselines only shrink: a pull request may lower a number in a baseline or
  drop an entry, never raise one or add one. A baseline new to its base starts
  as it is, since only maintainers add one to the script's list
  ([ADR 0061](../adr/0061-mutation-testing.md)). CI compares the pull request
  with its own base (`HEAD^1` of the merge commit), so a debt `main` lowered
  since it branched doesn't look raised (enforced by:
  scripts/baselines-shrink.ts, the "Baselines only shrink" step in
  .github/workflows/ci.yml).
- Coverage: 99% of added lines, and of the branch arms on them, in `src/`,
  `scripts/` and `lint/` ([ADR 0031](../adr/0031-changed-branches-too.md)),
  added since the pull request's own base (`HEAD^1`), not a newer `main`, and
  every file there holds 99% of its lines, branches, functions and statements,
  file by file, with no exceptions and no floor to raise; squares in
  `carnival/` count in the combined browser and unit coverage instead
  ([ADR 0044](../adr/0044-coverage-per-file.md)) (enforced by:
  scripts/diff-coverage.ts, the per-file thresholds in vitest.config.ts).
- The docs name only files that exist, except a superseded ADR, which keeps
  naming what it decided about after a later change removed it, and the ADR
  index lists every record (enforced by: scripts/docs-paths.test.ts). Whether the prose is still true,
  names say why, and changes are tested first and end to end (enforced by:
  the review-craft lens; not on carnival pull requests).
- A record that replaces, reverses or narrows part of an earlier one, or
  settles a Proposed one, changes only that record's Status line and its row
  in the ADR index; a record that only adds to an earlier one changes
  neither (enforced by: the review-craft lens; not on carnival pull
  requests).

## Where it lives

`package.json`, `.github/workflows/ci.yml`,
`.github/workflows/preview-build.yml`, `playwright.config.ts`, `smoke/`,
`scripts/smoke-scope.ts`, `scripts/flashing.ts`, `eslint.config.js`,
`lint/`, `knip.json`, `.markdownlint-cli2.jsonc`, `tsconfig.strict.json`,
`vitest.config.ts`, `scripts/diff-coverage.ts`, `scripts/strict-types.ts`,
`scripts/check-json.ts`, `scripts/docs-paths.ts`, `scripts/hooks/`,
`.claude/settings.json`, `plugins/north-pole/skills/review-craft/`,
`.github/actions-policy.json`.

## Tested by

`scripts/smoke-scope.test.ts`, `scripts/flashing.test.ts`,
`scripts/actions-policy.test.ts`,
`scripts/square-lint.test.ts`, `scripts/square-lint-reach.test.ts`,
`scripts/square-size.test.ts`, `src/northpole/level.test.ts`,
`scripts/file-size.test.ts`, `scripts/diff-coverage.test.ts`,
`scripts/strict-types.test.ts`, `scripts/check-json.test.ts`,
`scripts/docs-paths.test.ts`, `scripts/workflow-paths.test.ts`,
`scripts/hooks/hooks.test.ts`, `scripts/hooks/install-drift.test.ts`.
`scripts/e2e-coverage/convert.test.ts`, `scripts/e2e-coverage/floor.test.ts`.
