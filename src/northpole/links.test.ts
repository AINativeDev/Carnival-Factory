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

describe('withUtm', () => {
  it('tags a link with where the visit came from: this carnival, its edition and the spot', () => {
    expect(withUtm('https://luma.com/aidevcon-ldn2027', 'billboard')).toBe(
      'https://luma.com/aidevcon-ldn2027?utm_source=carnival-factory&utm_medium=billboard&utm_campaign=christmas-edition',
    );
  });

  it("keeps a link's own query", () => {
    expect(withUtm('https://tessl.io/login?next=%2F', 'github-comment')).toBe(
      'https://tessl.io/login?next=%2F&utm_source=carnival-factory&utm_medium=github-comment&utm_campaign=christmas-edition',
    );
  });
});

describe('signupNote', () => {
  it('ends the on-the-map comment with one quiet line about free credits, the link tagged', () => {
    expect(signupNote()).toBe(
      '\n\n_Built with Tessl. Want a factory like this on your own repository? [Tessl gives you free credits to start](https://tessl.io/login?utm_source=carnival-factory&utm_medium=github-comment&utm_campaign=christmas-edition)._',
    );
  });

  it('says nothing while there is no https signup link', () => {
    expect(signupNote('')).toBe('');
    expect(signupNote('http://tessl.io/login')).toBe('');
  });
});
