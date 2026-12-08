# 0091. Vulnerabilities are reported privately, through GitHub

- Status: Accepted
- Date: 2026-12-08

## Context

The repository is public and had no security policy, so someone who found a
way out of a square's sandbox, or round the gate, had only a public issue to
say so. [ADR 0017](0017-reporting-a-booth.md) listed a private route and a
`SECURITY.md` as its option C, among the ways to report a booth, and left it
undecided. [ADR 0085](0085-report-a-booth.md) settled reporting a booth, in
public; it says nothing on security problems.

## Decision

A vulnerability is reported through GitHub's private vulnerability
reporting, switched on for this repository, and `SECURITY.md` says so. It
also says what counts as one, and sends a booth that is unkind, copied or
broken to **Report a booth**.

## Alternatives turned down

- **An email address.** It puts a person's address in a public file, and a
  report there has no record the other maintainers can see.
- **A public issue with a label.** It tells everyone how before it is fixed.

## Consequences

- A report is private to the maintainers until they publish an advisory.
- Nothing checks that the setting stays on: if it is switched off, the
  policy points at a button that isn't there. A maintainer would see it on
  the repository's Security tab.
- Reporting a booth stays public, as ADR 0085 decided.
