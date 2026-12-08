# Security policy

Carnival Factory is a public map that a software factory builds from
participants' requests. Thank you for helping keep it safe.

## Reporting a vulnerability

Please report it privately: open the repository's **Security** tab and choose
**Report a vulnerability**. That opens a private report only the maintainers
can read.

Please don't open a public issue or pull request for a vulnerability, and
don't put its details in a booth request.

In the report, say what you found, how to reproduce it, and what it lets
someone do. A maintainer reads every report.

## What counts

- A booth, attraction or level that reaches outside its sandbox: the page,
  the network, storage or another square.
- A request, or anything else a participant writes, that makes the factory's
  agents or workflows do what no request may: change something outside its
  author's own booth or level without a maintainer's approval, run a command,
  reach the network or read a secret.
- A way to merge or publish a change without the checks the
  [auto-merge gate](docs/specs/auto-merge-gate.md) describes.
- Anything that exposes a secret or a token.

## What doesn't

- A booth you find unkind, copied or broken: use **Issues → New issue →
  Report a booth**.
- A problem in Tessl itself, or in GitHub: report it to them.

## Versions

Only what is live, the `main` branch and the published site, is supported.
