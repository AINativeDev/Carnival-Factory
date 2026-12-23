import { describe, expect, it } from 'vitest';
import { CONTACT, DEMO_EVERY, DEMO_FIRST, demoHits, demoSince, MOVE, poseAt } from './moves';

describe('the rising uppercut', () => {
  it('stands at rest with no move, or before and long after one', () => {
    for (const since of [undefined, -5, MOVE + 2_000]) {
      const pose = poseAt(since);
      expect(pose.rising).toBe(false);
      expect(pose.lift).toBe(0);
      expect(pose.spark).toBeUndefined();
      expect(pose.cheer).toBe(0);
    }
  });

  it('crouches to wind up, then rises with the fist up and lands again', () => {
    expect(poseAt(CONTACT / 4).crouch).toBeGreaterThan(0);
    expect(poseAt(CONTACT / 4).rising).toBe(false);
    const rising = poseAt(CONTACT + 50);
    expect(rising.rising).toBe(true);
    expect(rising.crouch).toBe(0);
    expect(rising.lift).toBeGreaterThan(2);
    expect(poseAt(MOVE - 1).lift).toBeLessThan(0.5);
    expect(poseAt(MOVE - 1).rising).toBe(false);
  });

  it('sparks off the ice block and sets the wrestler cheering from the moment the fist connects', () => {
    expect(poseAt(CONTACT - 1).spark).toBeUndefined();
    expect(poseAt(CONTACT - 1).cheer).toBe(0);
    expect(poseAt(CONTACT).spark).toBe(0);
    expect(poseAt(CONTACT + 200).cheer).toBeGreaterThan(0.5);
  });
});

describe('the demo on the cabinet', () => {
  it('throws its first uppercut soon after the booth opens, then every five seconds', () => {
    expect(DEMO_EVERY).toBe(5_000);
    expect(demoSince(0)).toBeUndefined();
    expect(demoSince(DEMO_FIRST)).toBe(0);
    expect(demoSince(DEMO_FIRST + DEMO_EVERY + 30)).toBe(30);
  });

  it('counts the uppercuts landed in a bout of four, from contact on', () => {
    expect(demoHits(0)).toBe(0);
    expect(demoHits(DEMO_FIRST + CONTACT - 1)).toBe(0);
    expect(demoHits(DEMO_FIRST + CONTACT)).toBe(1);
    expect(demoHits(DEMO_FIRST + DEMO_EVERY * 3 + CONTACT)).toBe(4);
    expect(demoHits(DEMO_FIRST + DEMO_EVERY * 4 + 10)).toBe(0);
  });
});
