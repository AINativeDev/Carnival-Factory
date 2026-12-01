// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Audio } from './northpole/globe-sound';
import { SOUND_KEY, wireSoundSwitch } from './sound-switch';

/** Just enough audio for the switch: it only resumes it, and plays nothing here. */
const quiet = () => ({ resume: vi.fn(() => Promise.resolve()) }) as unknown as Audio;

const button = () => {
  const made = document.createElement('button');
  document.body.append(made);
  return made;
};

afterEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('the sound switch', () => {
  it('is off on a first visit', () => {
    const make = vi.fn(quiet);
    const made = button();
    wireSoundSwitch(made, make);
    expect(made.textContent).toBe('Sound: off');
    expect(made.getAttribute('aria-pressed')).toBe('false');
    expect(make).not.toHaveBeenCalled();
  });

  it('switches on and off, remembering the choice, and makes the audio on the click', () => {
    const make = vi.fn(quiet);
    const made = button();
    wireSoundSwitch(made, make);
    made.click();
    expect(made.textContent).toBe('Sound: on');
    expect(made.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem(SOUND_KEY)).toBe('on');
    expect(make).toHaveBeenCalledTimes(1);
    made.click();
    expect(made.textContent).toBe('Sound: off');
    expect(localStorage.getItem(SOUND_KEY)).toBe('off');
  });

  it('remembers it was on, and waits for a click before making any audio', () => {
    localStorage.setItem(SOUND_KEY, 'on');
    const make = vi.fn(quiet);
    const made = button();
    const sound = wireSoundSwitch(made, make);
    expect(made.textContent).toBe('Sound: on');
    expect(make).not.toHaveBeenCalled();
    made.click();
    expect(made.textContent).toBe('Sound: off');
    expect(make).not.toHaveBeenCalled();
    expect(typeof sound.click).toBe('function');
  });

  it('still works with the browser storage off', () => {
    const off = () => {
      throw new Error('storage is off');
    };
    vi.stubGlobal('localStorage', { getItem: off, setItem: off });
    const made = button();
    wireSoundSwitch(made, quiet);
    expect(made.textContent).toBe('Sound: off');
    made.click();
    expect(made.textContent).toBe('Sound: on');
    vi.unstubAllGlobals();
  });

  it('makes a real AudioContext by default', () => {
    const made = vi.fn();
    class FakeAudioContext {
      constructor() {
        made();
      }
      resume() {
        return Promise.resolve();
      }
    }
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const switched = button();
    wireSoundSwitch(switched);
    switched.click();
    expect(made).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
