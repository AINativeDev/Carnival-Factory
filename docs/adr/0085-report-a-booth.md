# 0085. A problem with a booth is reported in an issue form, to a maintainer

- Status: Accepted
- Date: 2026-12-04
- Spec: [booth-requests.md](../specs/booth-requests.md)

## Context

Anyone can ask for a booth, and most booths merge with nobody looking. A
visitor who saw one that was unkind, copied, pretending to be someone,
flashing or broken had no way to say so: blank issues are off, and the
feedback form is about the factory.

## Decision

- An issue form, **Report a booth**, labelled `booth-report`: which booth,
  what's wrong with it from a short list, and what the visitor saw.
- A booth's panel has **Report this booth** under More. It opens the form in
  a new tab with that booth's `@login` filled in.
- A report starts no agent. A maintainer reads it, and closes the booth with
  the kill switch (`src/northpole/disabled.json`) while it is looked at.
- The form says the report is public and asks for no personal details.

## Consequences

- Reporting needs a GitHub account, and what is reported can be read by
  anyone. A private route for a report that shouldn't be public is not built.
- Nobody but a maintainer can take a booth down, so a report can't be used to
  close someone's booth. A booth stays up until a maintainer has seen the
  report, out of hours included.
- A triage loop that reads reports and proposes closing a booth was
  considered and left out: a report is text from a stranger about a third
  person, and what it should be allowed to do needs deciding first.
- The `booth-report` label has to exist on the repository for the form to
  apply it.
