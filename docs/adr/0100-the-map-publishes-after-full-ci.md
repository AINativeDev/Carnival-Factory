# 0100. The live map publishes after full CI passes on main

- Status: Proposed
- Date: 2026-12-17
- Spec: [previews-and-deploy.md](../specs/previews-and-deploy.md)

## Context

The deploy rebuilt the root from `main` on every run, starting with the push
itself, so a merge was live minutes before anything had checked the whole map
with it. A booth's own pull request checks only its folder
([ADR 0053](0053-square-only-check.md)), and the smoke test of the whole map
runs in CI on `main`. A booth that breaks the map for everyone else was
published first and found out afterwards.

After the Actions review of December 2026 (INC-526), publishing is to wait for
full CI on the current commit of `main`, with a way to retry by hand.

## Decision

- The deploy builds `main` into the root only when full CI passed on the
  commit it checked out: the newest CI run of that commit from a push or a
  dispatch on `main`, completed and succeeded. A pull request's run never
  counts.
- It starts when CI finishes on `main`, and no longer on the push. Its other
  triggers stay, and each run asks the same question, so none of them can
  publish a commit CI hasn't passed.
- While the answer is no, the root stays as published and the run still
  reconciles and publishes the previews. When GitHub can't be asked, the run
  stops and changes nothing.
- A root is kept only when this workflow put it there. If someone else
  pushed `gh-pages` last ([ADR 0079](0079-the-deploy-trusts-only-its-own-state.md))
  and `main` hasn't passed, the run publishes nothing: every run used to
  replace the root, and a run that leaves it must not publish one it can't
  vouch for.
- A run by hand is the retry. It publishes under the same rule: there is no
  way to publish a commit that hasn't passed.
- The deploy records the commit it published beside the page, and reads the
  squares' history afresh for a commit not published yet, or by hand. This
  replaces "on a push" in [ADR 0054](0054-history-only-after-a-merge.md),
  whose reason stands: only a merge changes the history.
- It stays one workflow and one publisher. The same run publishes the root
  and the previews, from the one `gh-pages` state it trusts
  ([ADR 0079](0079-the-deploy-trusts-only-its-own-state.md)).

## Alternatives considered

- **A separate workflow that publishes only `main`'s build.** Rejected: two
  publishers each replace the whole site, so one would remove what the other
  placed, the previews and the assets kept for open tabs among them.
- **Check again in the deploy job that `main` hasn't moved.** Rejected: the
  root is already on `gh-pages` by then, and the next run publishes that
  branch whole. A commit that passed full CI and was `main` when the run
  began is replaced when the newer one passes.

## Consequences

- A merge reaches the live map only after CI's full run on `main`, smoke test
  included: about 45 minutes, not a few.
- While `main` waits for CI, or its CI fails, nothing at the root moves: a
  booth just accepted shows its construction site only once `main` passes
  again. A red `main` freezes the map until it is fixed.
- A full run dispatched again on a commit that already passed holds the root
  until that run passes too.
- The merge gate still asks for a publish after its own merge. That run finds
  CI still going and leaves the root. The CI run the gate asked for starts no
  deploy when it finishes, since a run the gate's token started starts no
  workflows, so the gate asks for the publish again on the first round after
  full CI passed on `main` since the last successful deploy began. A person's
  push needs none of this: its CI run starts the deploy. The gate's messages still say a booth is live when it merges,
  which is now early, and that is to change with the gate.
