import { describe, expect, it } from 'vitest';
import { captionFor, HINT_MS, hintFor, hintLanguage, inLanguage, LANGUAGES } from './captions';
import { newStory, SPIRIT_MS, STAGES, type Story } from './story';

describe('the captions', () => {
  it('names every scene in Ukrainian, English and German', () => {
    for (const stage of STAGES)
      for (const language of LANGUAGES)
        expect(inLanguage(captionFor(stage), language)).not.toBe('');
    expect(captionFor('evening')).toEqual({
      uk: 'Святвечір',
      en: 'Holy Evening',
      de: 'Heiliger Abend',
    });
  });

  it('gives every scene a hint in each language', () => {
    for (const stage of STAGES) {
      const words = hintFor({ ...newStory(0), stage }, 0);
      for (const language of LANGUAGES)
        expect(inLanguage(words, language).length).toBeGreaterThan(3);
    }
  });

  it('counts the bundles tied so far', () => {
    const story: Story = { ...newStory(0), stage: 'bundles', count: 5 };
    expect(hintFor(story, 0).en).toBe('Tap to tie a bundle 5/12');
  });

  it('asks for the star, then waits for the spirit, then for the garden', () => {
    const evening: Story = { ...newStory(0), stage: 'evening' };
    expect(hintFor(evening, 0).en).toContain('first star');
    const lit = { ...evening, starAt: 1000 };
    expect(hintFor(lit, 1000 + SPIRIT_MS - 1).en).toContain('spirit');
    expect(hintFor(lit, 1000 + SPIRIT_MS).en).toContain('garden');
  });
});

describe('the hint’s language', () => {
  it('turns from Ukrainian to English to German and round again', () => {
    expect(hintLanguage(HINT_MS / 2).language).toBe('uk');
    expect(hintLanguage(HINT_MS * 1.5).language).toBe('en');
    expect(hintLanguage(HINT_MS * 2.5).language).toBe('de');
    expect(hintLanguage(HINT_MS * 3.5).language).toBe('uk');
  });

  it('fades in and out gently rather than blinking', () => {
    expect(hintLanguage(0).alpha).toBe(0);
    expect(hintLanguage(250).alpha).toBeCloseTo(0.5);
    expect(hintLanguage(HINT_MS / 2).alpha).toBe(1);
    expect(hintLanguage(HINT_MS - 250).alpha).toBeCloseTo(0.5);
    expect(hintLanguage(-50)).toEqual({ language: 'uk', alpha: 0 });
  });
});
