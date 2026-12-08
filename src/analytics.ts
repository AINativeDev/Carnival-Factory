/**
 * Cookieless analytics with PostHog (docs/adr/0028-analytics.md). Off unless the
 * deploy sets VITE_POSTHOG_KEY and VITE_POSTHOG_HOST (the repository variables
 * POSTHOG_KEY and POSTHOG_HOST), so previews, forks and local runs send nothing.
 * When on, it sends the named events in analytics-events.ts, and PostHog's own
 * page views for its web analytics (analytics-visit.ts), as anonymous events:
 * no cookies, no storage, no person profiles, and ids that live only as long
 * as the page.
 */
import {
  clickEvent,
  INTRO_EVENT,
  introEvent,
  routeEvent,
  VIEW_EVENT,
  type AnalyticsEvent,
  type Clicked,
} from './analytics-events';
import { PAGE_LEFT, PAGE_VIEWED, sessionId, visitProperties, type Where } from './analytics-visit';
import { parseHash } from './route';

export interface AnalyticsConfig {
  key: string;
  host: string;
}

/** The PostHog project to send to, or undefined (off) unless both are set. */
export function analyticsConfig(env: Record<string, string | undefined>) {
  const key = env.VITE_POSTHOG_KEY ?? '';
  // Stryker disable next-line StringLiteral: no host and any text that isn't an https address are both off
  const given = env.VITE_POSTHOG_HOST ?? '';
  const host = given.replace(/\/+$/, '');
  if (!key || !host.startsWith('https://')) return undefined;
  return { key, host } satisfies AnalyticsConfig;
}

/** Sends a body to a URL without waiting, as navigator.sendBeacon does. */
export type Send = (url: string, body: string) => boolean;

/** Sends one anonymous event to PostHog's capture endpoint. */
export function capture(
  config: AnalyticsConfig,
  pageId: string,
  { event, properties }: AnalyticsEvent,
  url: string,
  send: Send,
) {
  const body = JSON.stringify({
    api_key: config.key,
    event,
    distinct_id: pageId,
    timestamp: new Date().toISOString(),
    properties: { ...properties, $process_person_profile: false, $current_url: url },
  });
  send(`${config.host}/i/v0/e/`, body);
}

/** What startAnalytics needs of the window. */
export interface Page {
  location: Where & { hash: string; href: string };
  addEventListener(
    type: 'hashchange' | 'click' | 'pagehide' | 'pageshow' | typeof INTRO_EVENT | typeof VIEW_EVENT,
    listener: (event: { target: unknown; detail?: unknown; persisted?: boolean }) => void,
  ): void;
}

/** One page load as PostHog counts it: its visitor, its session, and where it came from. */
export interface Visit {
  pageId: string;
  session: string;
  referrer: string;
}

/**
 * Counts the first view, each change of view, the clicks that matter, the
 * intro opening and closing, and the page being left. `newVisit` is asked
 * only when analytics is on.
 */
export function startAnalytics(
  config: AnalyticsConfig | undefined,
  page: Page,
  newVisit: () => Visit,
  send: Send,
) {
  if (!config) return;
  const { pageId, session, referrer } = newVisit();
  // index.html runs this before the map in one bundle, so a send that throws
  // (sendBeacon switched off) must never stop the map from starting.
  const track = ({ event, properties }: AnalyticsEvent) => {
    try {
      const visit = visitProperties(session, page.location, referrer);
      capture(
        config,
        pageId,
        { event, properties: { ...properties, ...visit } },
        page.location.href,
        send,
      );
    } catch {
      // A lost event is fine; a page that won't start is not.
    }
  };
  const view = () => {
    const route = parseHash(page.location.hash);
    // An old `#/spot/` link shows nothing itself: the router sends it on to
    // the booth, whose view is the one page view.
    if (route.view !== 'legacy') track(PAGE_VIEWED);
    track(routeEvent(route));
  };
  view();
  page.addEventListener('hashchange', view);
  page.addEventListener(VIEW_EVENT, view);
  // A page the browser kept and shows again on Back runs nothing again, so its view is counted here.
  page.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) view();
  });
  page.addEventListener('pagehide', () => {
    track(PAGE_LEFT);
  });
  page.addEventListener('click', ({ target }) => {
    const event = target ? clickEvent(target as Clicked) : undefined;
    // Stryker disable next-line ConditionalExpression: tracking no event throws before it sends, and track swallows that
    if (event) track(event);
  });
  page.addEventListener(INTRO_EVENT, ({ detail }) => {
    const event = introEvent(detail);
    // Stryker disable next-line ConditionalExpression: tracking no event throws before it sends, and track swallows that
    if (event) track(event);
  });
}

/* v8 ignore start -- the page's entry point, loaded by index.html */
if (typeof window !== 'undefined') {
  startAnalytics(
    analyticsConfig(import.meta.env),
    window,
    () => ({
      pageId: crypto.randomUUID(),
      session: sessionId(Date.now(), (bytes) => crypto.getRandomValues(bytes)),
      referrer: document.referrer,
    }),
    (url, body) => navigator.sendBeacon(url, body),
  );
}
/* v8 ignore stop */
