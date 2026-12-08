/**
 * What PostHog's web analytics needs on top of the map's own events
 * (docs/adr/0094-pageviews-for-web-analytics.md): its `$pageview` and
 * `$pageleave` events, and on every event the visit's session, host, path,
 * referrer and campaign tags. The session is a random id made on each page
 * load and kept only in memory, so nothing here needs a cookie or storage.
 */
import type { AnalyticsEvent } from './analytics-events';

/** PostHog's own events for a view of the page and for leaving it. */
export const PAGE_VIEWED: AnalyticsEvent = { event: '$pageview', properties: {} };
export const PAGE_LEFT: AnalyticsEvent = { event: '$pageleave', properties: {} };

/** Fills an array with random bytes, as crypto.getRandomValues does. */
export type Random = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;

/**
 * A session id for one page load: a UUID version 7, the only kind PostHog
 * takes for a session. Its first 48 bits are `now` in milliseconds and the
 * rest is random.
 */
export function sessionId(now: number, random: Random): string {
  const bytes = random(new Uint8Array(16));
  for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(now / 2 ** (8 * (5 - i))) % 256;
  const [, , , , , , version = 0, , variant = 0] = bytes;
  bytes[6] = 0x70 | (version & 0x0f);
  bytes[8] = 0x80 | (variant & 0x3f);
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/** The part of the page's address a visit is counted under. */
export interface Where {
  host: string;
  pathname: string;
  search: string;
}

/** PostHog's word for a visit that came from no other page. */
const DIRECT = '$direct';
/** The campaign tags PostHog reads off a link. */
const CAMPAIGN_TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

/** The host of the page a visitor came from, or undefined when it is no address. */
function hostOf(referrer: string): string | undefined {
  try {
    return new URL(referrer).host;
  } catch {
    return undefined;
  }
}

/**
 * The properties every event of one page load carries: its session, where
 * the page is, where the visitor came from, and the campaign tags on the
 * link they followed. The referrer and the tags come from outside, so each
 * is capped.
 */
export function visitProperties(
  session: string,
  where: Where,
  referrer: string,
): Record<string, string> {
  const from = hostOf(referrer);
  const tags = new URLSearchParams(where.search);
  const campaign: Record<string, string> = {};
  for (const tag of CAMPAIGN_TAGS) {
    const value = tags.get(tag);
    if (value) campaign[tag] = value.slice(0, 100);
  }
  return {
    $session_id: session,
    $host: where.host,
    $pathname: where.pathname,
    $referrer: from === undefined ? DIRECT : referrer.slice(0, 200),
    $referring_domain: from ?? DIRECT,
    ...campaign,
  };
}
