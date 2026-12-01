/**
 * The snow globe's sounds (issue #337, ADR 0073): the site's first, silent
 * until the visitor switches sound on, and made in the browser with the Web
 * Audio API, so there are no files and nothing is fetched. A click on the
 * globe clinks on the glass and rattles its snow, higher and louder as it
 * winds up; the burst whooshes, then chimes like sleigh bells as the pieces
 * lock. The globe's idle shake makes no sound. Everything stays quiet, at a
 * gain of 0.3 at most.
 */

/** The parts of an `AudioContext` the sounds use, so a test can hand in a fake one. */
export type Audio = Pick<
  AudioContext,
  | 'currentTime'
  | 'sampleRate'
  | 'destination'
  | 'createBuffer'
  | 'createBufferSource'
  | 'createOscillator'
  | 'createGain'
  | 'createBiquadFilter'
  | 'resume'
>;

/** The sleigh bells as the pieces lock: E6, G6, B6 and E7, 80 ms apart, 2 seconds into the burst. */
export const CHIME = { notes: [1318.5, 1568, 1975.5, 2637], apart: 0.08, at: 2, rings: 0.9 };

/** A note that rings and dies away over `length` seconds. */
function ring(
  a: Audio,
  at: number,
  freq: number,
  volume: number,
  length: number,
  type: OscillatorType = 'sine',
) {
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(a.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** Noise through a band-pass sweeping `from` one pitch `to` another: the snow shaken, or the burst's whoosh. */
function hiss(a: Audio, at: number, length: number, volume: number, from: number, to: number) {
  const buffer = a.createBuffer(1, Math.round(a.sampleRate * length), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(a.destination);
  source.start(at);
  source.stop(at + length);
}

/** A click, `wound` clicks into the run: a glassy clink near 2.1 kHz and a rattle of snow, both climbing. */
export function playClick(a: Audio, wound: number) {
  const t = a.currentTime;
  ring(a, t, 2100 + wound * 260, 0.12 + wound * 0.03, 0.35);
  ring(a, t, 3150 + wound * 390, 0.04, 0.2, 'triangle');
  hiss(a, t + 0.02, 0.18 + wound * 0.05, 0.08 + wound * 0.04, 2600 + wound * 600, 5200);
}

/** The burst: a whoosh from 6 kHz down to 400 Hz with a thump, then the chime as the pieces lock. */
export function playBurst(a: Audio) {
  const t = a.currentTime;
  hiss(a, t, 0.7, 0.3, 6000, 400);
  ring(a, t, 180, 0.2, 0.4, 'triangle');
  CHIME.notes.forEach((freq, n) => {
    ring(a, t + CHIME.at + n * CHIME.apart, freq, 0.12, CHIME.rings);
  });
  hiss(a, t + CHIME.at, 0.35, 0.06, 7000, 9000);
}

/**
 * The globe's sound, off until switched on. `make` makes the audio the first
 * time it's needed, on the switch's click or a click on the globe, since
 * browsers only start audio on a gesture.
 */
export function globeSound(make: () => Audio) {
  let audio: Audio | undefined;
  let on = false;
  const awake = () => {
    audio ??= make();
    void audio.resume();
    return audio;
  };
  return {
    /** Switches sound on or off; `now` is false when the page only remembers it was on, with no gesture yet. */
    set(next: boolean, now = true) {
      on = next;
      if (on && now) awake();
    },
    click(wound: number) {
      if (on) playClick(awake(), wound);
    },
    burst() {
      if (on) playBurst(awake());
    },
  };
}
