import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyticsConfig, capture, startAnalytics, type Page, type Visit } from './analytics';

const config = { key: 'phc_test', host: 'https://eu.i.posthog.com' };
const visit = (): Visit => ({
  pageId: 'id',
  session: 'session-1',
  referrer: 'https://news.test/a',
});

describe('analyticsConfig: off until it is set', () => {
  it('stays off without a key and a host, as in previews and forks', () => {
    expect(analyticsConfig({})).toBeUndefined();
    expect(analyticsConfig({ VITE_POSTHOG_KEY: 'phc_test' })).toBeUndefined();
    expect(analyticsConfig({ VITE_POSTHOG_HOST: config.host })).toBeUndefined();
  });

  it('switches on with both, and only for an https host', () => {
    expect(
      analyticsConfig({ VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: `${config.host}/` }),
    ).toEqual(config);
    expect(
      analyticsConfig({ VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: `${config.host}///` }),
    ).toEqual(config);
    expect(
      analyticsConfig({ VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: 'http://x.test' }),
    ).toBeUndefined();
  });
});

describe('capture: one cookieless event', () => {
  it('sends an anonymous event with no person profile to the capture endpoint', () => {
    const sent: { url: string; body: string }[] = [];
    capture(
      config,
      'page-1',
      { event: 'map_viewed', properties: {} },
      'https://x.test/#/',
      (url, body) => {
        sent.push({ url, body });
        return true;
      },
    );
    expect(sent[0]?.url).toBe('https://eu.i.posthog.com/i/v0/e/');
    const body = JSON.parse(sent[0]?.body ?? '{}') as Record<string, unknown>;
    expect(body).toMatchObject({
      // deepcode ignore HardcodedNonCryptoSecret/test: a made-up key for the test, never a real one.
      api_key: 'phc_test',
      event: 'map_viewed',
      distinct_id: 'page-1',
      properties: { $process_person_profile: false, $current_url: 'https://x.test/#/' },
    });
  });
});

/** A page that records its listeners, so the test can fire them. */
function fakePage(hash: string) {
  const listeners: Partial<
    Record<string, (event: { target: unknown; detail?: unknown; persisted?: boolean }) => void>
  > = {};
  const page: Page = {
    location: { hash, href: `https://x.test/${hash}`, host: 'x.test', pathname: '/', search: '' },
    addEventListener: (type, listener) => (listeners[type] = listener as never),
  };
  return { page, listeners };
}

describe('startAnalytics', () => {
  it('does nothing at all when analytics is off', () => {
    const { page, listeners } = fakePage('#/');
    const sent: string[] = [];
    let asked = 0;
    const newVisit = () => {
      asked += 1;
      return visit();
    };
    startAnalytics(undefined, page, newVisit, (_url, body) => sent.push(body) > 0);
    expect(sent).toEqual([]);
    expect(listeners).toEqual({});
    expect(asked).toBe(0);
  });

  it('counts the first view, every route change, and the clicks that matter', () => {
    const { page, listeners } = fakePage('#/booth/ana');
    const events: string[] = [];
    const send = (_url: string, body: string) =>
      events.push((JSON.parse(body) as { event: string }).event) > 0;
    startAnalytics(config, page, visit, send);
    page.location.hash = '#/factory';
    listeners.hashchange?.({ target: null });
    listeners.click?.({ target: { closest: () => null } });
    listeners.click?.({ target: null });
    const copy = { closest: (selector: string) => (selector === '.visit-copy' ? {} : null) };
    listeners.click?.({ target: copy });
    listeners.pagehide?.({ target: null });
    expect(events).toEqual([
      '$pageview',
      'square_opened',
      '$pageview',
      'factory_viewed',
      'share_copied',
      '$pageleave',
    ]);
  });

  it('counts a view the page says changed, and a kept page shown again, but never a first show', () => {
    const { page, listeners } = fakePage('#/booth/ana');
    const events: string[] = [];
    const send = (_url: string, body: string) =>
      events.push((JSON.parse(body) as { event: string }).event) > 0;
    startAnalytics(config, page, visit, send);
    events.length = 0;
    page.location.hash = '#/';
    listeners['north-pole-view']?.({ target: null });
    expect(events).toEqual(['$pageview', 'map_viewed']);
    listeners.pageshow?.({ target: null, persisted: false });
    listeners.pageshow?.({ target: null });
    expect(events).toHaveLength(2);
    listeners.pageshow?.({ target: null, persisted: true });
    expect(events).toEqual(['$pageview', 'map_viewed', '$pageview', 'map_viewed']);
  });

  it('counts an old spot link once: no page view until the router has sent it on', () => {
    const { page, listeners } = fakePage('#/spot/ana');
    const events: string[] = [];
    const send = (_url: string, body: string) =>
      events.push((JSON.parse(body) as { event: string }).event) > 0;
    startAnalytics(config, page, visit, send);
    page.location.hash = '#/booth/ana';
    listeners.hashchange?.({ target: null });
    expect(events).toEqual(['map_viewed', '$pageview', 'square_opened']);
  });

  it('puts the visit on every event: one visitor, one session, where it is and came from', () => {
    const { page, listeners } = fakePage('#/booth/ana');
    const sent: { distinct_id: string; properties: Record<string, unknown> }[] = [];
    const send = (_url: string, body: string) => sent.push(JSON.parse(body) as never) > 0;
    startAnalytics(config, page, visit, send);
    listeners.pagehide?.({ target: null });
    expect(sent).toHaveLength(3);
    for (const { distinct_id: visitor, properties } of sent) {
      expect(visitor).toBe('id');
      expect(properties).toMatchObject({
        $session_id: 'session-1',
        $host: 'x.test',
        $pathname: '/',
        $referrer: 'https://news.test/a',
        $referring_domain: 'news.test',
        $current_url: 'https://x.test/#/booth/ana',
        $process_person_profile: false,
      });
    }
    expect(sent[1]?.properties).toMatchObject({ kind: 'booth', id: 'ana' });
  });

  it('counts the intro opening and how it closed, and nothing else it might be sent', () => {
    const { page, listeners } = fakePage('#/');
    const sent: { event: string; properties: Record<string, unknown> }[] = [];
    const send = (_url: string, body: string) => sent.push(JSON.parse(body) as never) > 0;
    startAnalytics(config, page, visit, send);
    listeners['north-pole-intro']?.({ target: null, detail: 'opened' });
    listeners['north-pole-intro']?.({ target: null, detail: 'explore' });
    listeners['north-pole-intro']?.({ target: null, detail: 'somewhere else' });
    expect(sent.map(({ event, properties }) => [event, properties.how])).toEqual([
      ['$pageview', undefined],
      ['map_viewed', undefined],
      ['intro_opened', undefined],
      ['intro_closed', 'explore'],
    ]);
  });

  it('never stops the page when sending fails, as where sendBeacon is switched off', () => {
    const { page, listeners } = fakePage('#/');
    let tries = 0;
    const send = () => {
      tries += 1;
      throw new TypeError('navigator.sendBeacon is not a function');
    };
    expect(() => {
      startAnalytics(config, page, visit, send);
    }).not.toThrow();
    expect(() => listeners.hashchange?.({ target: null })).not.toThrow();
    expect(() => listeners.pagehide?.({ target: null })).not.toThrow();
    expect(tries).toBe(5);
  });
});

describe('the page', () => {
  it('starts analytics before the map, so it hears the intro open on a first visit', () => {
    const page = readFileSync(join(import.meta.dirname, '..', 'index.html'), 'utf8');
    expect(page.indexOf('/src/analytics.ts')).toBeGreaterThan(0);
    expect(page.indexOf('/src/analytics.ts')).toBeLessThan(page.indexOf('/src/main.ts'));
  });
});
