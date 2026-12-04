import { describe, expect, it } from 'vitest';
import { keepPostedHref, profileUrl, signupNote, signupOffer } from './links';

/** The links' rules at their edges: lengths, anchors and the case of a scheme. */
describe('profileUrl, at the edges', () => {
  it('links a login of up to 39 characters, in any case', () => {
    expect(profileUrl('a'.repeat(39))).toBe(`https://github.com/${'a'.repeat(39)}`);
    expect(profileUrl('Jedi4Ever')).toBe('https://github.com/Jedi4Ever');
    expect(profileUrl('7')).toBe('https://github.com/7');
  });

  it('turns down a longer login, a hyphen at its end or two together, and anything round it', () => {
    for (const login of ['a'.repeat(40), 'ana-', 'a--b', ' ana', 'ana ', 'a_b'])
      expect(profileUrl(login), login).toBeUndefined();
  });
});

describe('keepPostedHref, as the site has it', () => {
  it('goes to the placeholder page until the form is set', () => {
    expect(keepPostedHref()).toBe('#/keep-posted');
  });
});

describe('the signup links, by their scheme', () => {
  it('takes an https link in any case, and nothing with https further in', () => {
    expect(signupOffer('HTTPS://tessl.io/signup', 'Free')).toEqual({
      url: 'HTTPS://tessl.io/signup',
      text: 'Free',
    });
    expect(signupOffer('see https://tessl.io/signup', 'Free')).toBeUndefined();
    expect(signupNote('HTTPS://tessl.io/signup')).toContain('(https://tessl.io/signup?utm_source=');
    expect(signupNote('see https://tessl.io/signup')).toBe('');
  });

  it('stays hidden while its wording is only spaces', () => {
    expect(signupOffer('https://tessl.io/signup', '   ')).toBeUndefined();
  });
});
