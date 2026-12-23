/**
 * What the booth says, in Ukrainian, English and German, as the participant
 * asked: each scene's caption in all three at once, and a one-line hint that
 * turns slowly from one language to the next. Plain functions, so the words
 * each scene shows are tested.
 */
import { BUNDLES, DECORATIONS, GARDEN_TAPS, SPIRIT_MS, type Stage, type Story } from './story';

/** The booth's three languages, in the order the hint turns through them. */
export const LANGUAGES = ['uk', 'en', 'de'] as const;
/** One of the booth's languages. */
export type Language = (typeof LANGUAGES)[number];

/** A line in each language. */
export type Words = Readonly<Record<Language, string>>;

/** How long the hint stays in one language, in ms. */
export const HINT_MS = 3500;
/** How long the hint takes to fade from one language to the next, in ms. */
const FADE_MS = 500;

/** A scene's caption: its name in the three languages. */
export function captionFor(stage: Stage): Words {
  switch (stage) {
    case 'harvest':
      return { uk: 'Жнива', en: 'Harvest', de: 'Ernte' };
    case 'bundles':
      return { uk: 'Китички', en: 'Bundles', de: 'Bündel' };
    case 'decorate':
      return { uk: 'Прикраса', en: 'Decorate', de: 'Schmücken' };
    case 'evening':
      return { uk: 'Святвечір', en: 'Holy Evening', de: 'Heiliger Abend' };
    case 'garden':
      return { uk: 'Після свят', en: 'After the holidays', de: 'Nach den Feiertagen' };
    case 'spring':
      return { uk: 'Весна', en: 'Spring', de: 'Frühling' };
  }
}

/** The line in one language. */
export function inLanguage(words: Words, language: Language): string {
  switch (language) {
    case 'uk':
      return words.uk;
    case 'en':
      return words.en;
    case 'de':
      return words.de;
  }
}

/** What to do next in the scene the story is in at `time`, in each language. */
export function hintFor(story: Story, time: number): Words {
  const done = (full: number) => ` ${String(story.count)}/${String(full)}`;
  switch (story.stage) {
    case 'harvest':
      return {
        uk: 'Торкнись, щоб зібрати останній сніп',
        en: 'Tap to gather the last sheaf',
        de: 'Tippe, um die letzte Garbe zu sammeln',
      };
    case 'bundles':
      return {
        uk: `Торкнись: ще китичка${done(BUNDLES)}`,
        en: `Tap to tie a bundle${done(BUNDLES)}`,
        de: `Tippe für ein Bündel${done(BUNDLES)}`,
      };
    case 'decorate':
      return {
        uk: `Прикрась дідуха${done(DECORATIONS)}`,
        en: `Tap to decorate${done(DECORATIONS)}`,
        de: `Tippe zum Schmücken${done(DECORATIONS)}`,
      };
    case 'evening':
      if (story.starAt === null)
        return {
          uk: 'Торкнись неба: перша зірка',
          en: 'Tap the sky to light the first star',
          de: 'Tippe in den Himmel: der erste Stern',
        };
      if (time - story.starAt < SPIRIT_MS)
        return {
          uk: 'Дух роду прилітає',
          en: 'The family spirit comes home',
          de: 'Der Geist der Familie kommt',
        };
      return {
        uk: 'Торкнись: винести в сад',
        en: 'Tap to carry it to the garden',
        de: 'Tippe: hinaus in den Garten',
      };
    case 'garden':
      return {
        uk: `Поклич пташок${done(GARDEN_TAPS)}`,
        en: `Tap to call the birds${done(GARDEN_TAPS)}`,
        de: `Tippe, um Vögel zu rufen${done(GARDEN_TAPS)}`,
      };
    case 'spring':
      return {
        uk: 'Зерно проростає',
        en: 'The grain sprouts and ripens',
        de: 'Das Korn keimt und reift',
      };
  }
}

/** The hint's language at `time`, and how clearly it shows, from 0 to 1, as it fades in and out. */
export function hintLanguage(time: number): { language: Language; alpha: number } {
  const turn = Math.floor(Math.max(0, time) / HINT_MS);
  const into = Math.max(0, time) - turn * HINT_MS;
  const language = LANGUAGES[turn % LANGUAGES.length] ?? 'en';
  const alpha = Math.min(1, into / FADE_MS, (HINT_MS - into) / FADE_MS);
  return { language, alpha };
}
