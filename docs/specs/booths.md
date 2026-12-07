# Booths

A booth is one participant's square on the map: the folder
`carnival/booths/<login>/`, which only its owner's requests change.

## Behaviour

- Every folder in `carnival/booths/` with a `booth.ts` is a booth. The build
  finds it, so a new booth needs no change anywhere else.
- A booth's sign shows `@<login>` and the owner's avatar, or an elf's
  silhouette when the build has none.
- A booth's stall stands in the shape its `stall` names, one of 16
  (`STALL_SHAPES`), with the drawing on its front and the name board over it.
  A booth with no `stall` gets a shape and colours picked from its login, the
  same every time, so the lanes are varied without any request
  (`src/northpole/stall-default.ts`). The factory picks a shape that suits
  each booth unless the request names one.
- Inside a booth, the visit panel offers Ask for a change,
  Share it as yours and the owner's season card (see
  [visit panel](visit-panel-and-history.md)).

## Rules

- `booth.ts` default-exports a `NorthPoleSquare` whose `id` is the folder
  name, a GitHub login in lower case, with a name and a description (enforced
  by: src/northpole/booths.test.ts, src/northpole/square.test.ts).
- Ownership (security): a pull request may only change
  `carnival/booths/<owner>/` and `carnival/levels/<owner>/`. The owner is the
  pull request's author, or, for the factory's pull request
  (`tessl-app[bot]`), the person who wrote the issue it links with a
  `tessl-factory:issue` marker or a single `Closes #n`. That issue must be
  open and carry `tessl`, so with the factory now: the pull request's own text
  names it, and naming a closed issue, or one the factory was never given,
  fails the check. Another open issue the factory has still passes: the check
  can't tell which issue a pull request is really for
  ([ADR 0077](../adr/0077-what-a-pull-request-says-is-not-proof.md)). Dependabot's own
  account, matched by numeric id (`DEPENDABOT`), passes when it changes only
  `package.json`, `package-lock.json` and `.github/workflows/*.yml`, for a
  maintainer to review ([ADR 0060](../adr/0060-dependabot.md),
  `.github/dependabot.yml`). It never offers a new major version of
  `@types/node`: Node's types stay on the major version of Node in `.nvmrc`
  ([ADR 0087](../adr/0087-node-types-follow-node.md); enforced by:
  `scripts/node-types.test.ts`). Any other bot's pull request has no owner and
  fails (enforced by: scripts/check-booth-ownership.ts,
  scripts/ownership.test.ts, .github/workflows/booth-ownership.yml).
- Maintainers, matched by numeric user id in `MAINTAINERS`, may change any
  file. So may a factory pull request for an issue where the latest `tessl`
  label was added by a maintainer, and so may one for an issue GitHub Actions'
  bot wrote and last added `tessl` to, both by numeric id: only this
  repository's own workflows act as that bot here, so it's a ticket they filed,
  such as the main guard's or the mutation debt's
  ([ADR 0076](../adr/0076-main-broken-ticket.md); enforced by:
  scripts/ownership.ts, scripts/ownership.test.ts,
  scripts/check-booth-ownership.test.ts).
- The ownership check runs on `pull_request_target` from the default
  branch's code, only reads the changed files from the API, fails a pull
  request whose files GitHub could not list in full, and counts a rename's
  old path too (enforced by: .github/workflows/booth-ownership.yml,
  scripts/check-booth-ownership.ts).
- House rules: imports only from `src/northpole/` and its own folder; no
  network, storage, other windows, page address, Node, `eval`,
  `new Function`, `.constructor`, `import()` or string timers (enforced by:
  ESLint house rules in eslint.config.js, scripts/square-lint.test.ts,
  scripts/square-code.ts, Tessl Code Review, review-house-rules lens).
- Colours and fonts come from `theme` and `canvasFont`, and the README stays
  true to the code (enforced by: Tessl Code Review, review-house-rules lens).
- A test beside a booth may import `vitest` and its own folder, nothing else
  (enforced by: ESLint house rules, scripts/square-lint.test.ts).
- `spot.json`, if present, holds only `{ "spot": <number> }` and maybe
  `"issue": <number>`, and only a new booth's first pull request writes it
  (enforced by: scripts/square-code.ts in the gate,
  scripts/square-code.test.ts).
- Pull requests from outside the repository are closed with a pointer to the
  issue forms, unless the author has write access; the factory's `tessl/`
  branches are left alone, and so are Dependabot's `dependabot/` branches of
  this repository, known by its numeric user id
  ([ADR 0060](../adr/0060-dependabot.md); enforced by:
  .github/workflows/outside-pull-requests.yml,
  scripts/outside-pull-requests.test.ts).

## Where it lives

`carnival/booths/`, `src/northpole/booths.ts`, `scripts/ownership.ts`,
`scripts/check-booth-ownership.ts`, `.github/workflows/booth-ownership.yml`,
`.github/workflows/outside-pull-requests.yml`, `eslint.config.js`.

## Tested by

`src/northpole/booths.test.ts`, `scripts/ownership.test.ts`,
`scripts/square-lint.test.ts`, `src/northpole/links.test.ts`,
`src/northpole/stall-default.test.ts` (a shape picked from the id),
`src/northpole/render-pins-spots.test.ts` (every stall shape pinned),
`smoke/stall-shapes.spec.ts`, each booth's own `booth.test.ts`.
