import { describe, expect, it } from 'vitest';
import { keepPostedHref, profileUrl, signupNote, signupOffer, withUtm } from './links';

describe('keepPostedHref', () => {
  it('goes to the placeholder page while there is no form yet', () => {
    expect(keepPostedHref('')).toBe('#/keep-posted');
  });

  it('goes straight to the form once its address is set', () => {
    expect(keepPostedHref('https://forms.example.com/north-pole')).toBe(
      'https://forms.example.com/north-pole',
    );
  });
});

describe('signupOffer', () => {
  it('stays hidden until both its link and its wording are filled in', () => {
    expect(signupOffer()).toBeUndefined();
    expect(signupOffer('https://tessl.io/signup', '')).toBeUndefined();
    expect(signupOffer('', 'Free credits')).toBeUndefined();
    expect(signupOffer('http://tessl.io/signup', 'Free credits')).toBeUndefined();
  });

  it('shows once both are set', () => {
    expect(signupOffer('https://tessl.io/signup', ' Free credits ')).toEqual({
      url: 'https://tessl.io/signup',
      text: 'Free credits',
    });
  });
});

describe('profileUrl', () => {
  it('links a GitHub login, and nothing else', () => {
    expect(profileUrl('jedi4ever')).toBe('https://github.com/jedi4ever');
    expect(profileUrl('a-b')).toBe('https://github.com/a-b');
    expect(profileUrl('ghost/../x')).toBeUndefined();
    expect(profileUrl('-ana')).toBeUndefined();
    expect(profileUrl('')).toBeUndefined();
  });
});

const TAG = 'utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland';

describe('withUtm', () => {
  it('tags a link with where the visit came from: this carnival, a referral, its edition and which link', () => {
    expect(withUtm('https://luma.com/aidevcon-ldn2027')).toBe(
      'https://luma.com/aidevcon-ldn2027?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=event_registration',
    );
  });

  it("keeps a link's own query", () => {
    expect(withUtm('https://tessl.io/signup?next=%2F')).toBe(
      `https://tessl.io/signup?next=%2F&${TAG}&utm_content=product_signup`,
    );
  });

  it.each([
    ['https://tessl.io/signup', 'product_signup'],
    ['https://tessl.io/academy/', 'academy'],
    ['https://tessl.io/academy', 'academy'],
    ['https://tessl.io/podcast/', 'podcast'],
    ['https://tessl.io/blog/', 'blog'],
    ['https://www.youtube.com/@tessl-ai', 'youtube'],
    ['https://tessl.io/', 'home'],
  ])('names %s as %s', (url, content) => {
    expect(withUtm(url)).toBe(`${url}?${TAG}&utm_content=${content}`);
  });

  it('leaves a place the settings don’t name without a name, tagged all the same', () => {
    expect(withUtm('https://tessl.io/blog/a-post')).toBe(`https://tessl.io/blog/a-post?${TAG}`);
    expect(withUtm('https://example.com/academy')).toBe(`https://example.com/academy?${TAG}`);
  });
});

describe('signupNote', () => {
  it('ends the on-the-map comment with one quiet line about free credits, the link tagged', () => {
    expect(signupNote()).toBe(
      '\n\n_Built with Tessl. Want a factory like this on your own repository? [Tessl gives you free credits to start](https://tessl.io/signup?utm_source=carnival_factory&utm_medium=referral&utm_campaign=winter_wonderland&utm_content=product_signup)._',
    );
  });

  it('says nothing while there is no https signup link', () => {
    expect(signupNote('')).toBe('');
    expect(signupNote('http://tessl.io/signup')).toBe('');
  });
});
