# 0081. The gate waits for the security scan

- Status: Accepted
- Date: 2026-12-02
- Spec: [auto-merge-gate.md](../specs/auto-merge-gate.md)

## Context

Snyk scans every pull request's code, licences and dependencies before it
merges, and reports each as a commit status. Nothing read those reports: the
ruleset on `main` requires only `check` and `ownership`, and the merge gate
waited for its four checks. A booth with a new finding from the code scan
would still have merged on its own, with no person looking.

## Decision

The gate has a step, **Security scan**, between its checks and the code
review. It passes when Snyk's code scan, the status `code/snyk (Tessl)` on the
head commit, says success; it waits while that is pending or not there yet;
and a failure sends the pull request to a person.

The gate takes that status only from the account Snyk's GitHub connection
reports as, by numeric id (`SCAN` in `scripts/merge-gate-facts.ts`): a status
is only a name, and anyone who may write one could use it.

Only the code scan is read. A booth changes no dependencies, so the other two
reports say nothing about it.

## Consequences

- No booth merges on its own with a new finding from Snyk's code scan.
- A false positive holds a booth for a maintainer. The gate puts `needs-human`
  on the pull request, and that label stays: to let it merge on its own, the
  maintainer dismisses the finding in Snyk, so the scan reports success, and
  takes `needs-human` off. Or merges by hand.
- A scan that could not finish holds the booth too, and says so: that is the
  scanner's problem to look into, not a finding in the booth.
- If Snyk is connected again under another account, or stops reporting, every
  booth waits at this step until `SCAN` is updated: the checklist comment on
  the pull request shows it waiting.
- A copy of this repository connects its own Snyk and sets `SCAN`, or takes
  the step out.
- Pull requests a person merges are not held to it: that is for the ruleset.
