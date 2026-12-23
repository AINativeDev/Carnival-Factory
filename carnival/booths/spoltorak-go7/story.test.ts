import { describe, expect, it } from 'vitest';
import {
  advance,
  AUTO_MS,
  BUNDLES,
  DECORATIONS,
  GARDEN_TAPS,
  IDLE_MS,
  newStory,
  SPIRIT_MS,
  SPRING_MS,
  type Story,
  tap,
} from './story';

const press = (presses = 1, x = 50, y = 50) => ({ x, y, down: true, presses });
const hover = { x: 50, y: 50, down: false, presses: 0 };

/** Taps `n` times, a second apart, from `from`. */
function tapMany(story: Story, n: number, from: number): Story {
  let next = story;
  for (let i = 0; i < n; i++) next = advance(next, from + i * 1000, press());
  return next;
}

describe('the year of the didukh', () => {
  it('starts in the harvest field, in the first year', () => {
    const story = newStory(500);
    expect(story.stage).toBe('harvest');
    expect(story.year).toBe(1);
    expect(story.count).toBe(0);
  });

  it('gathers the last sheaf with the first tap', () => {
    const story = advance(newStory(0), 100, press());
    expect(story.stage).toBe('bundles');
    expect(story.since).toBe(100);
    expect(story.burst).toEqual({ x: 50, y: 50, at: 100 });
  });

  it('ties twelve bundles, then stands the didukh up to be decorated', () => {
    const gathered = advance(newStory(0), 100, press());
    const eleven = tapMany(gathered, BUNDLES - 1, 1000);
    expect(eleven.stage).toBe('bundles');
    expect(eleven.count).toBe(BUNDLES - 1);
    const twelve = advance(eleven, 20_000, press());
    expect(twelve.stage).toBe('decorate');
    expect(twelve.count).toBe(0);
    expect(twelve.since).toBe(20_000);
  });

  it('takes the decorated didukh into the hut for Holy Evening', () => {
    const decorating: Story = { ...newStory(0), stage: 'decorate' };
    const almost = tapMany(decorating, DECORATIONS - 1, 100);
    expect(almost.stage).toBe('decorate');
    expect(almost.lastAt).toBe(100 + (DECORATIONS - 2) * 1000);
    expect(advance(almost, 30_000, press()).stage).toBe('evening');
  });

  it('lights the first star, waits for the family spirit, then goes to the garden', () => {
    const evening: Story = { ...newStory(0), stage: 'evening', since: 0 };
    const lit = advance(evening, 1000, press(3));
    expect(lit.starAt).toBe(1000);
    expect(lit.stage).toBe('evening');
    expect(tap(lit, 1000 + SPIRIT_MS - 1).stage).toBe('evening');
    const out = tap(lit, 1000 + SPIRIT_MS);
    expect(out.stage).toBe('garden');
    expect(out.starAt).toBeNull();
  });

  it('calls the birds, then sows the grain for spring', () => {
    const garden: Story = { ...newStory(0), stage: 'garden' };
    const birds = tapMany(garden, GARDEN_TAPS - 1, 100);
    expect(birds.count).toBe(GARDEN_TAPS - 1);
    const spring = advance(birds, 10_000, press());
    expect(spring.stage).toBe('spring');
    expect(tap(spring, 10_500)).toEqual(spring);
  });

  it('ripens the field by itself and starts the next year', () => {
    const spring: Story = { ...newStory(0), stage: 'spring', since: 1000, last: 1000, seen: 1000 };
    expect(advance(spring, 1000 + SPRING_MS - 1, hover).stage).toBe('spring');
    const next = advance(spring, 1000 + SPRING_MS + 5, hover);
    expect(next.stage).toBe('harvest');
    expect(next.year).toBe(2);
    expect(next.since).toBe(1000 + SPRING_MS);
  });

  it('keeps the burst in the drawing’s 100 units, whatever the size', () => {
    const story = advance(newStory(0), 100, press(1, 200, 100), 400);
    expect(story.burst).toEqual({ x: 50, y: 25, at: 100 });
  });

  it('counts every press a late frame carries', () => {
    const gathered = advance(newStory(0), 100, press());
    expect(advance(gathered, 200, press(4)).count).toBe(4);
  });

  it('starts again when time runs backwards', () => {
    const story = advance(newStory(5000), 6000, press());
    expect(advance(story, 10, hover)).toEqual(newStory(10));
  });
});

describe('telling the story on its own', () => {
  it('waits while nobody has been there long', () => {
    const story = advance(newStory(0), IDLE_MS - 1, undefined);
    expect(story.stage).toBe('harvest');
  });

  it('turns the page itself once nobody is there, a step at a time', () => {
    const first = advance(newStory(0), IDLE_MS + 1, undefined);
    expect(first.stage).toBe('bundles');
    const soon = advance(first, IDLE_MS + AUTO_MS - 1, undefined);
    expect(soon.count).toBe(0);
    const later = advance(soon, IDLE_MS + AUTO_MS + 1, undefined);
    expect(later.count).toBe(1);
    expect(later.burst).toBeNull();
  });

  it('leaves the story to a person whose pointer is there', () => {
    const story = advance(newStory(0), IDLE_MS * 3, hover);
    expect(story.stage).toBe('harvest');
    expect(story.seen).toBe(IDLE_MS * 3);
  });
});
