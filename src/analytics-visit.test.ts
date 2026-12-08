import { describe, expect, it } from 'vitest';
import { PAGE_LEFT, PAGE_VIEWED, sessionId, visitProperties } from './analytics-visit';

const where = { host: 'x.test', pathname: '/map/', search: '' };

describe('sessionId: a UUID version 7, the kind PostHog groups a visit by', () => {
  const fill = (value: number) => (bytes: Uint8Array<ArrayBuffer>) => bytes.fill(value);

  it('starts with the time in milliseconds, then says version 7 and the standard variant', () => {
    expect(sessionId(0x0123456789ab, fill(0xff))).toBe('01234567-89ab-7fff-bfff-ffffffffffff');
    expect(sessionId(0x0123456789ab, fill(0))).toBe('01234567-89ab-7000-8000-000000000000');
    expect(sessionId(1, fill(0x5a))).toBe('00000000-0001-7a5a-9a5a-5a5a5a5a5a5a');
  });

  it('keeps the rest random, so two visits in one millisecond differ', () => {
    expect(sessionId(5, fill(1))).not.toBe(sessionId(5, fill(2)));
  });
});

describe('visitProperties: what PostHog’s web analytics reads on every event', () => {
  it('names the session, the host and path, and a visit that came from nowhere', () => {
    expect(visitProperties('s-1', where, '')).toEqual({
      $session_id: 's-1',
      $host: 'x.test',
      $pathname: '/map/',
      $referrer: '$direct',
      $referring_domain: '$direct',
    });
  });

  it('names the page a visitor came from, and its host', () => {
    expect(visitProperties('s', where, 'https://news.test:8080/a?b=c')).toMatchObject({
      $referrer: 'https://news.test:8080/a?b=c',
      $referring_domain: 'news.test:8080',
    });
  });

  it('caps a long referrer, and calls one that is no address direct', () => {
    const long = visitProperties('s', where, `https://news.test/${'a'.repeat(500)}`);
    expect(long.$referrer).toHaveLength(200);
    expect(long.$referring_domain).toBe('news.test');
    expect(visitProperties('s', where, 'not an address')).toMatchObject({
      $referrer: '$direct',
      $referring_domain: '$direct',
    });
  });

  it('carries the campaign tags of the link that brought them, each capped, and no others', () => {
    const search = `?utm_source=devcon&utm_medium=qr&utm_campaign=c&utm_content=d&utm_term=${'t'.repeat(150)}&other=1&utm_id=9`;
    const tagged = visitProperties('s', { ...where, search }, '');
    expect(tagged).toMatchObject({
      utm_source: 'devcon',
      utm_medium: 'qr',
      utm_campaign: 'c',
      utm_content: 'd',
    });
    expect(tagged.utm_term).toHaveLength(100);
    expect(Object.keys(tagged)).toHaveLength(10);
    expect(visitProperties('s', { ...where, search: '?utm_source=' }, '')).not.toHaveProperty(
      'utm_source',
    );
  });
});

describe('the page events', () => {
  it('are PostHog’s own names, which its web analytics counts', () => {
    expect(PAGE_VIEWED).toEqual({ event: '$pageview', properties: {} });
    expect(PAGE_LEFT).toEqual({ event: '$pageleave', properties: {} });
  });
});
