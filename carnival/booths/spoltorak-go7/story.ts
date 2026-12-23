/**
 * The didukh's year as a story told one tap at a time: the harvest, the twelve
 * bundles, the decorations, Holy Evening, the garden after the holidays and
 * spring. The booth keeps one `Story` between frames, the only state it has,
 * and `advance` moves it on from `time`. Nobody there, as on the map, and the
 * story turns its own pages.
 */
import type { SquarePointer } from '../../../src/northpole/square';

/** The six scenes of the year, in order. */
export const STAGES = ['harvest', 'bundles', 'decorate', 'evening', 'garden', 'spring'] as const;
/** One scene of the year. */
export type Stage = (typeof STAGES)[number];

/** Bundles tied before the didukh stands on its legs. */
export const BUNDLES = 12;
/** Berries, ribbons and dried flowers hung on it. */
export const DECORATIONS = 9;
/** How long the family spirit's lights take to drift into the sheaf, in ms. */
export const SPIRIT_MS = 4000;
/** Taps that call the birds before the grain goes into the soil. */
export const GARDEN_TAPS = 4;
/** How long spring takes, from falling grain to a golden field, in ms. */
export const SPRING_MS = 7000;
/** With nobody there this long, in ms, the story tells itself. */
export const IDLE_MS = 3000;
/** How often the story turns its own page, in ms. */
export const AUTO_MS = 800;

/** Where a person's last tap landed, for its burst of chaff. */
export interface Burst {
  x: number;
  y: number;
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Story {
  stage: Stage;
  /** The `time` this scene began. */
  since: number;
  /** Bundles, decorations or taps in the garden so far this scene. */
  count: number;
  /** The `time` of the last tap that added something, for its settling glow. */
  lastAt: number;
  /** The `time` the first star was lit on Holy Evening, or null before. */
  starAt: number | null;
  /** How many times the year has come round, from 1. */
  year: number;
  /** The `time` of the last frame. */
  last: number;
  /** The `time` the pointer was last over the drawing. */
  seen: number;
  /** The `time` the story last turned its own page. */
  auto: number;
  burst: Burst | null;
}

/** The story at the start of a visit: the first year's harvest field. */
export function newStory(time: number): Story {
  return {
    stage: 'harvest',
    since: time,
    count: 0,
    lastAt: time,
    starAt: null,
    year: 1,
    last: time,
    seen: time,
    auto: time,
    burst: null,
  };
}

function begin(story: Story, stage: Stage, time: number): Story {
  return { ...story, stage, since: time, count: 0, lastAt: time, starAt: null };
}

function added(story: Story, time: number, full: number, next: Stage): Story {
  const count = story.count + 1;
  return count >= full ? begin(story, next, time) : { ...story, count, lastAt: time };
}

/** The story after one tap at `time`: each scene asks for its own taps. */
export function tap(story: Story, time: number): Story {
  switch (story.stage) {
    case 'harvest':
      return begin(story, 'bundles', time);
    case 'bundles':
      return added(story, time, BUNDLES, 'decorate');
    case 'decorate':
      return added(story, time, DECORATIONS, 'evening');
    case 'evening':
      if (story.starAt === null) return { ...story, starAt: time };
      return time - story.starAt >= SPIRIT_MS ? begin(story, 'garden', time) : story;
    case 'garden':
      return added(story, time, GARDEN_TAPS, 'spring');
    case 'spring':
      return story;
  }
}

/**
 * The story one frame on, at `time`, with the pointer as it is now. Spring
 * ripens by itself into the next year's harvest first, then each press the
 * frame carries is a tap, in order. The burst is kept in the drawing's 0 to
 * 100 units, whatever `size` the square is drawn at.
 */
export function advance(
  story: Story,
  time: number,
  pointer: SquarePointer | undefined,
  size = 100,
): Story {
  if (time < story.last) return newStory(time);
  let next: Story = { ...story, last: time, seen: pointer ? time : story.seen };
  if (next.stage === 'spring' && time - next.since >= SPRING_MS) {
    next = { ...begin(next, 'harvest', next.since + SPRING_MS), year: next.year + 1 };
  }
  let presses = pointer?.presses ?? 0;
  if (!pointer && time - next.seen > IDLE_MS && time - next.auto >= AUTO_MS) {
    presses = 1;
    next = { ...next, auto: time };
  }
  for (let i = 0; i < presses; i++) next = tap(next, time);
  if (pointer && pointer.presses > 0) {
    const unit = 100 / size;
    next = { ...next, burst: { x: pointer.x * unit, y: pointer.y * unit, at: time } };
  }
  return next;
}
