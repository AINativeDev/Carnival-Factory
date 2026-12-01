import { describe, expect, it, vi } from 'vitest';
import { CHIME, globeSound, playBurst, playClick, type Audio } from './globe-sound';

/** What a fake audio context was asked to play: each note's pitch, start, loudest and end, and each hiss. */
interface Heard {
  rings: { type: string; freq: number; at: number; volume: number; stop: number }[];
  hisses: {
    at: number;
    length: number;
    from: number;
    to: number;
    volume: number;
    filter: string;
  }[];
  resumed: number;
}

/** A fake `AudioContext` that remembers what it was asked to play. */
function fakeAudio(now = 10): { audio: Audio; heard: Heard } {
  const heard: Heard = { rings: [], hisses: [], resumed: 0 };
  const param = () => {
    const steps: [string, number, number][] = [];
    return {
      steps,
      value: 0,
      setValueAtTime: (v: number, t: number) => steps.push(['set', v, t]),
      exponentialRampToValueAtTime: (v: number, t: number) => steps.push(['ramp', v, t]),
    };
  };
  const node = () => ({ connect: (next: unknown) => next });
  const audio = {
    currentTime: now,
    sampleRate: 1_000,
    destination: {},
    resume: () => {
      heard.resumed++;
      return Promise.resolve();
    },
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param() }),
    createBuffer: (_: number, length: number) => {
      const data = new Float32Array(length);
      return { getChannelData: () => data, length };
    },
    createOscillator: () => {
      const osc = {
        ...node(),
        type: '',
        frequency: { value: 0 },
        gain: undefined as { gain: ReturnType<typeof param> } | undefined,
        start: (at: number) => {
          const volume = osc.gain?.gain.steps[1]?.[1] ?? 0;
          heard.rings.push({ type: osc.type, freq: osc.frequency.value, at, volume, stop: 0 });
        },
        stop: (at: number) => {
          const ring = heard.rings.at(-1);
          if (ring) ring.stop = at;
        },
        connect: (gain: { gain: ReturnType<typeof param> }) => {
          osc.gain = gain;
          return { connect: () => undefined };
        },
      };
      return osc;
    },
    createBufferSource: () => {
      const source = {
        buffer: undefined as { length: number } | undefined,
        filter: undefined as { type: string; frequency: ReturnType<typeof param> } | undefined,
        connect: (filter: { type: string; frequency: ReturnType<typeof param> }) => {
          source.filter = filter;
          return {
            connect: (gain: { gain: ReturnType<typeof param> }) => {
              source.gain = gain;
              return { connect: () => undefined };
            },
          };
        },
        gain: undefined as { gain: ReturnType<typeof param> } | undefined,
        start: (at: number) => {
          const sweep = source.filter?.frequency.steps ?? [];
          const loudest = source.gain?.gain.steps[1]?.[1] ?? 0;
          heard.hisses.push({
            at,
            length: (source.buffer?.length ?? 0) / 1_000,
            from: sweep[0]?.[1] ?? 0,
            to: sweep[1]?.[1] ?? 0,
            volume: loudest,
            filter: source.filter?.type ?? '',
          });
        },
        stop: () => undefined,
      };
      return source;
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
    expect(heard.hisses).toEqual([
      { at: 10.02, length: 0.18, from: 2600, to: 5200, volume: 0.08, filter: 'bandpass' },
    ]);
    playClick(audio, 2);
    expect(heard.rings[2]?.freq).toBe(2620);
    expect(heard.rings[3]?.freq).toBe(3930);
    expect(heard.hisses[1]?.from).toBe(3800);
    expect(heard.hisses[1]?.volume).toBeCloseTo(0.16);
    expect(heard.hisses[1]?.length).toBeCloseTo(0.28);
    expect(heard.rings[2]?.volume).toBeCloseTo(0.18);
    // Nothing is louder than 0.3.
    expect(Math.max(...heard.rings.map(({ volume }) => volume))).toBeLessThanOrEqual(0.3);
  });

  it('bursts with a whoosh from 6 kHz to 400 Hz over 0.7 s, then sleigh bells as the pieces lock', () => {
    const { audio, heard } = fakeAudio(0);
    playBurst(audio);
    expect(heard.hisses[0]).toEqual({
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

  it('stays silent until switched on, and makes its audio only then', () => {
    const { audio, heard } = fakeAudio();
    const make = vi.fn(() => audio);
    const sound = globeSound(make);
    sound.click(0);
    sound.burst();
    expect(make).not.toHaveBeenCalled();
    sound.set(true);
    expect(make).toHaveBeenCalledTimes(1);
    expect(heard.resumed).toBe(1);
    sound.click(1);
    sound.burst();
    expect(heard.rings.length).toBeGreaterThan(2);
    expect(make).toHaveBeenCalledTimes(1);
    const before = heard.rings.length;
    sound.set(false);
    sound.click(0);
    sound.burst();
    expect(heard.rings).toHaveLength(before);
  });

  it('remembered on, waits for a click on the globe before making any audio', () => {
    const { audio, heard } = fakeAudio();
    const make = vi.fn(() => audio);
    const sound = globeSound(make);
    sound.set(true, false);
    expect(make).not.toHaveBeenCalled();
    sound.click(0);
    expect(make).toHaveBeenCalledTimes(1);
    expect(heard.rings).toHaveLength(2);
  });
});
