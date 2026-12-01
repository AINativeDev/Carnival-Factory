import { describe, expect, it } from 'vitest';
import { CHIME, playBurst, playClick, type Audio } from './globe-sound';

/** One automation step on an audio parameter: what it did, to what value, and when. */
type Step = [string, number, number];

/** Each note a fake audio context rang, and each hiss of noise it played, with their steps. */
interface Heard {
  rings: { type: string; freq: number; at: number; volume?: number; stop: number; gain: Step[] }[];
  hisses: {
    at: number;
    length: number;
    from?: number;
    to?: number;
    volume?: number;
    filter: string;
    sweep: Step[];
    gain: Step[];
    noise: Float32Array;
    stop: number;
  }[];
  resumed: number;
}

/** An audio parameter that remembers its steps. */
function param() {
  const steps: Step[] = [];
  return {
    steps,
    value: 0,
    setValueAtTime: (v: number, t: number) => steps.push(['set', v, t]),
    exponentialRampToValueAtTime: (v: number, t: number) => steps.push(['ramp', v, t]),
  };
}

type Param = ReturnType<typeof param>;

/** A fake `AudioContext` that remembers what it was asked to play. */
function fakeAudio(now = 10): { audio: Audio; heard: Heard } {
  const heard: Heard = { rings: [], hisses: [], resumed: 0 };
  const end = { connect: () => undefined };
  const audio = {
    currentTime: now,
    sampleRate: 1_000,
    destination: {},
    resume: () => {
      heard.resumed++;
      return Promise.resolve();
    },
    createGain: () => ({ gain: param(), connect: () => end }),
    createBiquadFilter: () => ({ type: '', frequency: param() }),
    createBuffer: (_: number, length: number) => {
      const data = new Float32Array(length);
      return { getChannelData: () => data, data };
    },
    createOscillator: () => {
      const ring: Heard['rings'][number] = { type: '', freq: 0, at: 0, stop: 0, gain: [] };
      const frequency = { value: 0 };
      return {
        set type(type: string) {
          ring.type = type;
        },
        frequency,
        connect: (gain: { gain: Param }) => {
          ring.gain = gain.gain.steps;
          return end;
        },
        start: (at: number) => {
          Object.assign(ring, { at, freq: frequency.value, volume: ring.gain[1]?.[1] });
          heard.rings.push(ring);
        },
        stop: (at: number) => {
          ring.stop = at;
        },
      };
    },
    createBufferSource: () => {
      const hiss: Heard['hisses'][number] = {
        at: 0,
        length: 0,
        filter: '',
        sweep: [],
        gain: [],
        noise: new Float32Array(),
        stop: 0,
      };
      return {
        set buffer(buffer: { data: Float32Array }) {
          hiss.noise = buffer.data;
          hiss.length = buffer.data.length / 1_000;
        },
        connect: (filter: { type: string; frequency: Param }) => {
          hiss.filter = filter.type;
          hiss.sweep = filter.frequency.steps;
          return {
            connect: (gain: { gain: Param }) => {
              hiss.gain = gain.gain.steps;
              return end;
            },
          };
        },
        start: (at: number) => {
          const { sweep, gain } = hiss;
          Object.assign(hiss, { at, from: sweep[0]?.[1], to: sweep[1]?.[1], volume: gain[1]?.[1] });
          heard.hisses.push(hiss);
        },
        stop: (at: number) => {
          hiss.stop = at;
        },
      };
    },
  };
  return { audio: audio as unknown as Audio, heard };
}

describe("the snow globe's sounds", () => {
  it('clinks on the glass near 2.1 kHz for 0.35 s, and rattles its snow, higher and louder with each click', () => {
    const { audio, heard } = fakeAudio();
    playClick(audio, 0);
    expect(heard.rings.map(({ type, freq, at }) => [type, freq, at])).toEqual([
      ['sine', 2100, 10],
      ['triangle', 3150, 10],
    ]);
    expect(heard.rings[0]?.stop).toBeCloseTo(10.4);
    expect(heard.rings[1]?.stop).toBeCloseTo(10.25);
    expect(heard.rings.map(({ volume }) => volume)).toEqual([0.12, 0.04]);
    expect(heard.hisses).toMatchObject([
      { at: 10.02, length: 0.18, from: 2600, to: 5200, volume: 0.08, filter: 'bandpass' },
    ]);
    // Each note rises in 5 ms and dies away by its end; the rattle rises in 20 ms.
    expect(heard.rings[0]?.gain).toEqual([
      ['set', 0.0001, 10],
      ['ramp', 0.12, 10.005],
      ['ramp', 0.0001, 10.35],
    ]);
    const rattle = heard.hisses.at(0);
    expect(rattle?.sweep.map(([, , at]) => at)).toEqual([10.02, 10.2]);
    expect(rattle?.gain.map(([, , at]) => at)).toEqual([10.02, 10.04, 10.2]);
    expect(rattle?.stop).toBeCloseTo(10.2);
    // Its noise is random, spread either side of silence.
    const noise = [...(rattle?.noise ?? [])];
    expect(noise).toHaveLength(180);
    expect(Math.min(...noise)).toBeLessThan(-0.5);
    expect(Math.max(...noise)).toBeGreaterThan(0.5);
    expect(Math.min(...noise)).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...noise)).toBeLessThan(1);
    playClick(audio, 2);
    expect(heard.rings[2]?.freq).toBe(2620);
    expect(heard.rings[3]?.freq).toBe(3930);
    expect(heard.hisses[1]?.from).toBe(3800);
    expect(heard.hisses[1]?.volume).toBeCloseTo(0.16);
    expect(heard.hisses[1]?.length).toBeCloseTo(0.28);
    expect(heard.rings[2]?.volume).toBeCloseTo(0.18);
    // Nothing is louder than 0.3.
    expect(Math.max(...heard.rings.map(({ volume }) => volume ?? 1))).toBeLessThanOrEqual(0.3);
  });

  it('bursts with a whoosh from 6 kHz to 400 Hz over 0.7 s, then sleigh bells as the pieces lock', () => {
    const { audio, heard } = fakeAudio(0);
    playBurst(audio);
    expect(heard.hisses[0]).toMatchObject({
      at: 0,
      length: 0.7,
      from: 6000,
      to: 400,
      volume: 0.3,
      filter: 'bandpass',
    });
    expect(heard.hisses[1]).toMatchObject({
      at: 2,
      length: 0.35,
      from: 7000,
      to: 9000,
      volume: 0.06,
    });
    const bells = heard.rings.filter(({ type }) => type === 'sine');
    expect(bells.map(({ freq }) => freq)).toEqual(CHIME.notes);
    expect(CHIME.notes).toEqual([1318.5, 1568, 1975.5, 2637]);
    bells.forEach((bell, n) => {
      expect(bell.at).toBeCloseTo(2 + n * 0.08);
      expect(bell.stop).toBeCloseTo(bell.at + 0.95);
      expect(bell.volume).toBe(0.12);
    });
    expect(heard.rings[0]).toMatchObject({ type: 'triangle', freq: 180, at: 0, volume: 0.2 });
    expect(heard.rings[0]?.stop).toBeCloseTo(0.45);
  });
});
