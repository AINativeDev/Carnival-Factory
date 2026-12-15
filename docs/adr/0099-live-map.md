# 0099. Publishing the live map independently

- Status: Proposed
- Date: 2026-12-15
- Spec: [Previews and deploy](../specs/previews-and-deploy.md)

## Context

Maintainers may need to publish the map while previews are paused.

## Decision

Offer a manual build of the current main commit and publish only its output.
A separate workflow lets maintainers leave the regular deploy switched off.
The build needs no write access. The deploy job checks the latest full CI
result after environment approval.

## Consequences

Use one publisher at a time. The manual path leaves out previews and older
assets. Keep its data steps in sync with the regular deploy and retire it
when the two can share a single publishing path.
