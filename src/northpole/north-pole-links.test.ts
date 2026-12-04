import { describe, expect, it } from 'vitest';
import {
  allowedLinkOut,
  httpsOnly,
  linksHome,
  NORTH_POLE_LINKS,
  northPoleLinks,
  panelLinks,
  visitablePlace,
} from './north-pole-links';
import { isNorthPoleLevel } from './north-pole-levels';
import { BOOTH_REQUEST_URL, withUtm } from './links';
import { SETTINGS } from '../settings';

const TAG = 'utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland';
/** The ways on after an explainer, each tagged, except the booth form, which is this repository's own. */
const waysOn = () => [
  { label: 'Ask for a booth', href: BOOTH_REQUEST_URL },
  { label: 'Get AI DevCon tickets', href: withUtm(SETTINGS.aiDevcon.tickets) },
  { label: 'Read the Tessl blog', href: `https://tessl.io/blog/?${TAG}&utm_content=blog` },
  { label: 'Listen to the podcast', href: `https://tessl.io/podcast/?${TAG}&utm_content=podcast` },
];

const levelFolders = Object.keys(import.meta.glob('../../carnival/levels/*/level.ts')).map(
  (path) => path.split('/').at(-2) ?? '',
);

describe("the North Pole's own links out", () => {
  it('starts the Academy from The Academy, then offers the same ways on as the Factory', () => {
    const academy = northPoleLinks('the-academy');
    expect(academy[0]).toEqual({
      label: 'Start the Academy',
      href: 'https://tessl.io/academy/?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=academy',
    });
    expect(academy.slice(1, 5)).toEqual(waysOn());
  });

  it("keeps the order the explainers' games ask by", () => {
    for (const place of ['the-factory', 'the-academy'])
      expect(
        northPoleLinks(place)
          .map(({ label }) => label)
          .slice(1, 5),
      ).toEqual([
        'Ask for a booth',
        'Get AI DevCon tickets',
        'Read the Tessl blog',
        'Listen to the podcast',
      ]);
  });

  it('opens the podcast and the YouTube channel from The Recording Studio', () => {
    expect(northPoleLinks('the-studio')).toEqual([
      {
        label: 'Listen to the podcast',
        href: 'https://tessl.io/podcast/?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=podcast',
      },
      {
        label: 'Watch on YouTube',
        href: 'https://www.youtube.com/@tessl-ai?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=youtube',
      },
    ]);
  });

  it("gives links only to the North Pole's own places, never a participant's level", () => {
    // AI DevCon's room is the one place with links that isn't a level.
    for (const id of Object.keys(NORTH_POLE_LINKS))
      expect(isNorthPoleLevel(id) || id === 'ai-devcon').toBe(true);
    const participants = levelFolders.filter((id) => !isNorthPoleLevel(id));
    expect(participants).toContain('jedi4ever');
    for (const id of participants) expect(northPoleLinks(id)).toEqual([]);
    expect(northPoleLinks('constructor')).toEqual([]);
  });

  it('keeps only https links', () => {
    expect(
      httpsOnly([
        { label: 'Safe', href: 'https://tessl.io/' },
        { label: 'Plain', href: 'http://tessl.io/' },
        { label: 'Script', href: 'javascript:alert(1)' },
        { label: 'Broken', href: 'not a link' },
      ]),
    ).toEqual([{ label: 'Safe', href: 'https://tessl.io/' }]);
  });
});

describe('linksHome', () => {
  it("finds the North Pole level a panel's links come from", () => {
    expect(linksHome('level', 'the-studio')).toBe('the-studio');
    expect(linksHome('attraction', 'the-academy')).toBe('the-academy');
    expect(linksHome('attraction', 'podcast-booth', 'the-studio')).toBe('the-studio');
    expect(linksHome('attraction', 'ferris-wheel')).toBeUndefined();
    expect(linksHome('booth', 'the-academy')).toBeUndefined();
  });
});

describe('links of their own', () => {
  it("give the Factory its signup and AI DevCon's room its tickets, tagged with the place", () => {
    expect(northPoleLinks('the-factory')).toEqual([
      {
        label: 'Sign up for Tessl',
        href: 'https://tessl.io/signup?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=product_signup',
      },
      ...waysOn(),
    ]);
    expect(linksHome('attraction', 'ai-devcon')).toBe('ai-devcon');
    expect(northPoleLinks('ai-devcon')[0]?.label).toBe('Get tickets');
    expect(linksHome('booth', 'ai-devcon')).toBeUndefined();
    expect(linksHome('attraction', 'constructor')).toBeUndefined();
    expect(northPoleLinks('constructor')).toEqual([]);
  });
});

describe('the addresses a link out may open', () => {
  it("are the North Pole's own, tagged, and nothing else, not even the same site untagged", () => {
    const signup = northPoleLinks('the-factory')[0]?.href ?? '';
    expect(allowedLinkOut(signup)).toBe(signup);
    expect(allowedLinkOut('https://tessl.io/signup')).toBeUndefined();
    expect(allowedLinkOut('https://evil.example/')).toBeUndefined();
    expect(allowedLinkOut('')).toBeUndefined();
  });
});

describe('the places a game may send a visitor on to', () => {
  it("are the North Pole's places with links of their own, as the list's own copy", () => {
    for (const place of ['the-factory', 'the-academy', 'the-studio', 'ai-devcon']) {
      expect(visitablePlace(place)).toBe(place);
      expect(northPoleLinks(place).length).toBeGreaterThan(0);
    }
    for (const place of ['ferris-wheel', 'jedi4ever', 'constructor', ''])
      expect(visitablePlace(place)).toBeUndefined();
  });
});

describe("the Academy's pretend booths", () => {
  const academy = () => northPoleLinks('the-academy');
  const fields = (n: number) => new URL(academy().at(n)?.href ?? 'https://x.invalid').searchParams;

  it('follow its five ways on, booth by booth, three looks each, kept off its panel', () => {
    const ideas = academy().slice(5);
    expect(ideas.map(({ label }) => label)).toEqual([
      ...Array.from({ length: 3 }, () => 'Ask for a Penguin DJ'),
      ...Array.from({ length: 3 }, () => 'Ask for a Cocoa volcano'),
      ...Array.from({ length: 3 }, () => 'Ask for a Snowball cannon'),
    ]);
    for (const idea of ideas) {
      expect(idea.panel).toBe(false);
      expect(idea.href.startsWith(`${BOOTH_REQUEST_URL}&`)).toBe(true);
      expect(allowedLinkOut(idea.href)).toBe(idea.href);
    }
    expect(
      academy()
        .slice(0, 5)
        .some((link) => 'panel' in link),
    ).toBe(false);
    expect(panelLinks('the-academy')).toEqual(academy().slice(0, 5));
    expect(panelLinks('the-studio')).toEqual(northPoleLinks('the-studio'));
  });

  it('open the booth form filled in with the booth, its look and its name', () => {
    expect(fields(5).get('template')).toBe('01-your-booth.yml');
    expect(fields(5).get('title')).toBe('My booth: Penguin DJ');
    expect(fields(5).get('name')).toBe('Penguin DJ');
    expect(fields(5).get('what')).toMatch(
      /^A penguin DJ .* diorama style\.\n\nStarted from my ticket in the Academy\. $/s,
    );
    expect(fields(9).get('what')).toContain('Drawn as pixel art.');
    expect(fields(13).get('title')).toBe('My booth: Snowball cannon');
    expect(fields(13).get('what')).toContain('Drawn as papercut, like layers of cut paper.');
  });
});
