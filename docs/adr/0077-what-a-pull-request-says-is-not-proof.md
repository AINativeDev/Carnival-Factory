# 0077. What a pull request says about itself is not proof

- Status: Accepted
- Date: 2026-12-02
- Spec: [booths.md](../specs/booths.md),
  [auto-merge-gate.md](../specs/auto-merge-gate.md)

## Context

The factory's agents write their own pull requests, descriptions included, and
they read text anyone may have written. Two checks took a pull request's own
word for something that decides what it may change or whether it merges:

- The ownership check took the issue a pull request is for from its
  description, and accepted any issue, open or closed, with the factory or not.
- The merge gate read the checks on a commit by name alone, whichever app
  reported them.

## Decision

- The ownership check accepts the issue a factory pull request names only
  while it is open and carries `tessl`, so while the factory is working on it.
  Otherwise the pull request is for nobody and fails.
- The merge gate counts a check only when GitHub Actions reported it.

## Consequences

- A factory pull request can't borrow the standing of a closed issue, or of
  one the factory was never given. It can still name another issue that is
  open and with the factory now: the check knows which issues are in the
  factory's hands, not which one a pull request is really for.
- Re-running the ownership check on a pull request whose issue has since
  closed fails; reopen the issue, or hand it over again, first.
- These are two narrow rules, not the whole answer: what the agents' own
  access allows is settled where that access is given, not here.
