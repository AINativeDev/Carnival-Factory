import { describe, expect, it, vi } from 'vitest';
import { globeSound, type Audio } from './globe-sound';

/**
 * Audio that takes any call and counts the notes it's asked to ring: enough to
 * tell whether the globe played, whatever it played (globe-sound.test.ts hears that).
 */
function countingAudio() {
  const played = { notes: 0, resumed: 0 };
  const anything: unknown = new Proxy(() => undefined, {
    get: () => anything,
    apply: () => anything,
    set: () => true,
  });
  const audio = new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === 'createOscillator') {
          played.notes++;
          return () => anything;
        }
        if (key === 'resume') {
          played.resumed++;
          return () => Promise.resolve();
        }
        return typeof key === 'string' && /Time|Rate/.test(key) ? 1 : anything;
      },
    },
  ) as Audio;
  return { audio, played };
}

describe("the snow globe's sound switch", () => {
  it('stays silent until switched on, and makes its audio only then', () => {
    const { audio, played } = countingAudio();
    const make = vi.fn(() => audio);
    const sound = globeSound(make);
    sound.click(0);
    sound.burst();
    expect(make).not.toHaveBeenCalled();
    sound.set(true);
    expect(make).toHaveBeenCalledTimes(1);
    expect(played.resumed).toBe(1);
    sound.click(1);
    expect(played.notes).toBe(2);
    sound.burst();
    expect(played.notes).toBe(2 + 5);
    expect(make).toHaveBeenCalledTimes(1);
    sound.set(false);
    sound.click(0);
    sound.burst();
    expect(played.notes).toBe(7);
  });

  it('remembered on, waits for a click on the globe before making any audio', () => {
    const { audio, played } = countingAudio();
    const make = vi.fn(() => audio);
    const sound = globeSound(make);
    sound.set(true, false);
    expect(make).not.toHaveBeenCalled();
    sound.click(0);
    expect(make).toHaveBeenCalledTimes(1);
    expect(played.notes).toBe(2);
  });
});
