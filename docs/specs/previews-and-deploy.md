# Previews and deploy

GitHub Pages serves the live map at the root and a preview of every open pull
request at `previews/pr-<number>/`. All live data is read at build time, so
the page never calls GitHub.

## Behaviour

- **Preview build** runs on a pull request from this repository: one job
  builds `dist/` and uploads it, another runs the smoke test and uploads its
  screenshots. Pull requests from forks get no preview.
- **Deploy to GitHub Pages** runs when CI succeeds on main (its push's run, or
  one a person dispatched; after a run the merge gate dispatched, the gate
  dispatches the deploy itself, see [auto-merge-gate.md](auto-merge-gate.md)),
  on a successful Preview build, when a review changes
  (through **Merge policy wake**), a pull request closed
  unmerged or `needs-human` going on or off one, an issue event on a
  `booth-request` issue, and by hand. It no longer runs on the push itself. It
  skips with a note when Pages is off. Its first job appears as **Pages
  availability**, leaving the required `check` name to CI.
- The live map is main as full CI passed it
  ([ADR 0100](../adr/0100-the-map-publishes-after-full-ci.md)). Each run asks
  whether full CI passed on the commit of main it checked out: the newest CI
  run of that commit from a push or a dispatch on main, completed and
  succeeded. Only then does it gather main's data and build main into the
  root, and it records that commit in `main-sha.txt` beside the page. While
  that run is missing, running or failed, the root stays as published, a
  notice says so, and the previews are still reconciled and published. That
  holds only for a root this workflow put there: when `gh-pages` was last
  pushed by anyone else and `main` can't be built, the run stops and
  publishes nothing, since the root left there is theirs and only a build of
  `main` replaces it. When GitHub can't be asked, the run stops and changes
  nothing. A run by hand
  retries: it publishes main under the same rule (enforced by:
  scripts/pages-state.test.ts, scripts/pages-main.test.ts).
- Its steps, from main's own code: read every square's history and the
  factory's numbers, afresh only for a commit of main not published yet or on
  a run by hand, and otherwise reused from the `square-history.json` the
  last deploy published beside the page, since only a merge changes them and
  reading them all is the costliest call on the API budget the workflows share
  ([ADR 0054](../adr/0054-history-only-after-a-merge.md); enforced by:
  scripts/deploy-history.test.ts); list the booths being built (`pending.json`); download
  the booth owners' avatars; count the season; build main into the root;
  reconcile the previews; push `gh-pages`;
  deploy; comment on each pull request whose preview was placed.
- Each data step that fails or times out (2 minutes) warns and publishes
  without that data: no timelines, no sites, the elf fallback, an empty
  season.
- Built files are kept for a week after they were last part of a build, so a
  cached page still finds its files.
- An open pull request's preview is the successful Preview build of its head
  commit. A closed pull request's preview becomes a page that redirects to the
  live map, keeping the hash.
- GitHub keeps a build's files for 7 days. When a head's build can no longer
  be downloaded, the deploy carries on without that preview, leaves what is
  published for it as it was and says so in the run's log; a new Preview build
  of the head brings it back (enforced by: scripts/pages-previews.test.ts).
- The Preview comment (`<!-- pr-preview -->`) links the preview, the map's
  screenshot, and each changed square with its screenshot.
- Share links from a preview point at the live site's share page.
- The build writes `version.json`, `pending.json` (`[]` without data),
  `share/<kind>-<id>.html` for every booth and attraction and
  `share/factory.html`.

## Rules

- Security: the Preview build runs the pull request's code with a read-only
  token and no secrets, and only for pull requests from this repository.
  Publishing runs only main's code and only copies the built files. Only
  PNGs with plain names are copied from screenshots (enforced by:
  .github/workflows/preview-build.yml, .github/workflows/pages.yml).
- The deploy trusts only its own state
  ([ADR 0079](../adr/0079-the-deploy-trusts-only-its-own-state.md)):
  `gh-pages` is its working state, published whole by every run. Each run asks
  GitHub who last pushed it: unless that was GitHub Actions' bot, by numeric
  id, plainly, to the commit checked out, the previews, the older assets and
  the copied history are dropped and made again; when GitHub can't be asked,
  the run stops and changes nothing. Every run also removes
  anything under `previews/` that isn't a pull request's folder, rewrites every
  closed pull request's redirect, and believes only the plain lines of the
  kept-assets list dated today or before (enforced by:
  scripts/pages-state.test.ts, scripts/pages-workflow.test.ts).
- A preview is published only for a pull request that passes the ownership
  rule, as `main`'s own `scripts/check-booth-ownership.ts` reads it during the
  deploy, never as a check on the pull request reports it. Until then its
  address says the preview isn't published. A preview is kept only with the
  deploy's own records that this rule and the approval rule below passed for
  the commit it shows; one without them is removed before the deploy looks
  anything up, so it is gone whatever those lookups answer. The pull
  request's head is read before and after the rule, and nothing published is
  touched unless both are that commit and the rule gave an answer: a lookup
  or a check that fails changes nothing, and the next run tries again
  (enforced by:
  scripts/pages-workflow.test.ts).
- A preview of anything but booths waits for a code owner
  ([ADR 0101](../adr/0101-previews-of-shared-code-wait-for-a-code-owner.md)).
  A pull request whose every changed file is under `carnival/booths/`, a
  renamed file at both its paths, gets its preview with nobody approving: a
  booth's code runs in the sandbox, and the booth merges the same way. Any
  other pull request can change the page or the sandbox itself, and needs a
  code owner's approval to merge, so its preview is published only once a
  code owner on `main`'s `CODEOWNERS` default line, other than its author,
  approved the commit it shows. Until then its address says the preview
  waits for a code owner. A pull request with more files than GitHub lists
  waits too. The deploy asks after the ownership rule passes and before it
  reads the head again; a lookup that fails changes nothing more. The
  approval is read as the merge policy reads it
  ([merge policy](merge-policy.md)): one given before the branch was last
  force-pushed, or before `needs-human` went on, doesn't count. A preview
  placed before this rule has no record that it let its commit through, so
  it goes at once, also when a lookup then fails or its head has no build
  yet (enforced by: scripts/preview-approval.ts,
  scripts/preview-approval.test.ts, scripts/pages-workflow.test.ts,
  scripts/pages-previews.test.ts, which runs the step itself). The deploy
  asks this also in a run that leaves `main` unbuilt and installs no
  packages, so the script and every file it loads import none (enforced by:
  scripts/preview-approval-standalone.test.ts).
- The workflows hold their tokens close
  ([ADR 0078](../adr/0078-workflows-hold-their-tokens-close.md)): every
  checkout keeps the token out of `.git/config` (`persist-credentials: false`),
  and no workflow writes a token into a git address, where it would stay on
  disk for later steps: the deploy gives it to git through `gh`, for the one
  command that needs it. A job that may write to the repository installs the
  packages with `npm ci --ignore-scripts`. Every action is pinned to a commit,
  with its version beside it for Dependabot (enforced by:
  scripts/workflow-hygiene.test.ts).
- The page and its squares make no request to another origin: avatars are
  bundled, and history and the season are baked in. The page fetches only its own `version.json` and
  `pending.json` (enforced by: the request check in smoke/support/carnival.ts and
  smoke/levels.spec.ts, the CSP in square.html for squares).
- Share pages have no scripts: a meta refresh into the square, with a plain
  link. They name the site from `src/edition.ts`: "<name> at Carnival
  Factory", with "Carnival Factory – Winter Wonderland" as `og:site_name`. Switched-off squares say "Closed for repairs." (enforced by:
  scripts/share-pages.test.ts).
- A data step that fails or times out publishes the map without that data
  (enforced by: .github/workflows/pages.yml).
- One deploy at a time, and none is dropped: runs queue at the `update` and
  `deploy` jobs, not the workflow, so a run the `check` job turns away, such as
  an issue event that changes nothing, never takes a merge's place in the queue
  (enforced by: the `pages-update` and `pages-deploy` concurrency groups in
  .github/workflows/pages.yml).
- Asset paths are relative, so the build works on any fork's Pages address
  (not enforced yet).

## Where it lives

`.github/workflows/pages.yml`, `.github/workflows/preview-build.yml`,
`scripts/pages-state.ts`, `scripts/preview-approval.ts`, `vite.config.ts`, `scripts/write-square-history.ts`, `scripts/write-pending.ts`,
`scripts/download-avatars.ts`, `scripts/season-data.ts`,
`scripts/share-pages.ts`, `src/updates.ts`.

## Tested by

`scripts/share-pages.test.ts`, `scripts/avatars.test.ts`,
`src/updates.test.ts`, `scripts/square-history.test.ts`,
`scripts/pages-state.test.ts`, `scripts/preview-approval.test.ts`,
`scripts/pages-workflow.test.ts`,
`scripts/pages-main.test.ts` and `scripts/deploy-history.test.ts` (the deploy
workflow's wiring). The Preview build has no automated test.
