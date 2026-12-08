# 0094. Page views and a session id, for PostHog's web analytics

- Status: Accepted
- Date: 2026-12-08
- Spec: [analytics.md](../specs/analytics.md)

## Context

The map sends PostHog only its own named events
([ADR 0028](0028-analytics.md)). They show up as live events, but PostHog's
web analytics page stayed empty: it counts PostHog's own `$pageview` and
`$pageleave` events, grouped by a session id, and reads the host, path,
referrer and campaign tags off them. The map sent none of those, so there
was no view of visits over time or of where visitors come from.

## Decision

- The map also sends `$pageview` on the first view and on every change of
  view, and `$pageleave` when the page is left.
- Every event carries a session id, the page's host and path, the referrer
  (the page the visitor came from, and its host) and the campaign tags
  (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) of
  the link they followed. The referrer is capped at 200 characters and each
  tag at 100.
- The session id is a random UUID version 7, the kind PostHog takes, made on
  each page load and kept only in memory, like the visitor id. ADR 0028's
  rule stands: no cookies, no storage, no person profiles.

## Alternatives turned down

- **A dashboard of the map's own events only.** It says which squares people
  open, but not where visitors come from, and leaves the web analytics page
  empty.
- **PostHog's own script.** It brings autocapture, storage and far more code
  than the few fields web analytics reads.
- **A session kept across page loads.** It needs a cookie or storage, which
  ADR 0028 rules out.

## Consequences

- Every page load is a new visitor and a new session, so web analytics
  overstates unique visitors and never shows a returning one. Views, and
  where they come from, are right.
- The map is one page with its views in the address's hash, so every view
  has the same path. Which square was opened is still read from the map's
  own events.
- The referrer is new data: the address of the page a visitor came from.
  Nothing a visitor typed on the map is sent.
- Nothing checks what PostHog shows: the tests pin what the map sends.
