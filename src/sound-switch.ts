/**
 * The map's sound switch (ADR 0073): the site is silent until the visitor
 * switches sound on, and then only The Factory's snow globe makes any. The
 * switch remembers the visitor's choice in this browser, and is off on a
 * first visit. The sounds themselves are src/northpole/globe-sound.ts.
 */
import { globeSound, type Audio } from './northpole/globe-sound';

/** Where the choice is kept in the browser. */
export const SOUND_KEY = 'carnival-factory:sound';

/** Whether the visitor switched sound on before, or false when the page's storage is off. */
function readSound() {
  try {
    return localStorage.getItem(SOUND_KEY) === 'on';
  } catch {
    return false;
  }
}

function keepSound(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    // No storage: sound is just off again next time.
  }
}

/** Shows the switch as on or off, to the eye and to a screen reader. */
function show(button: HTMLButtonElement, on: boolean) {
  button.setAttribute('aria-pressed', String(on));
  button.textContent = on ? 'Sound: on' : 'Sound: off';
}

/** Wires the switch, `button`, and gives back the globe's sound it turns on and off. */
export function wireSoundSwitch(
  button: HTMLButtonElement,
  make: () => Audio = () => new AudioContext(),
) {
  const sound = globeSound(make);
  let on = readSound();
  show(button, on);
  // Remembered on, it waits for the visitor's next click before any audio starts.
  sound.set(on, false);
  button.addEventListener('click', () => {
    on = !on;
    show(button, on);
    keepSound(on);
    sound.set(on);
  });
  return sound;
}
