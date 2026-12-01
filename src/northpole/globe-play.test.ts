import { describe, expect, it } from 'vitest';
import {
  apart,
  burstAge,
  clickGlobe,
  globeState,
  lastShaken,
  PLAY,
  stillGlobe,
  tension,
  type GlobePlay,
} from './globe-play';

/** The globe after clicks at each of `times`, from still. */
const clicked = (...times: number[]) =>
  times.reduce<GlobePlay>((play, time) => clickGlobe(play, time).play, stillGlobe());

describe('playing with the snow globe', () => {
  it('winds up with four quick clicks, and bursts on the fifth', () => {
    let play = stillGlobe();
    const heard = [0, 500, 1_000, 1_500, 2_000].map((time) => {
      const click = clickGlobe(play, time);
      play = click.play;
      return [click.wound, click.burst];
    });
    expect(heard).toEqual([
      [1, false],
      [2, false],
      [3, false],
      [4, false],
      [5, true],
    ]);
    expect(play).toEqual({ clicks: [], burst: 2_000 });
  });

  it('starts the run over after a pause of 2 seconds', () => {
    expect(clicked(0, 1_999).clicks).toEqual([0, 1_999]);
    expect(clicked(0, 2_000).clicks).toEqual([2_000]);
    expect(clicked(0, 500, 1_000, 1_500, 3_500)).toEqual({ clicks: [3_500], burst: undefined });
  });

  it('keeps the burst through the next run', () => {
    const burst = clicked(0, 1, 2, 3, 4);
    expect(clickGlobe(burst, 10).play).toEqual({ clicks: [10], burst: 4 });
  });

  it('holds its tension for a while after the last click, then lets it die away over half a second', () => {
    const play = clicked(0, 100, 200);
    expect(tension(stillGlobe(), 0)).toBe(0);
    expect(tension(play, 200)).toBe(3);
    expect(tension(play, 200 + PLAY.holds)).toBe(3);
    expect(tension(play, 200 + PLAY.holds + 300)).toBeCloseTo(1.5);
    expect(tension(play, 200 + PLAY.holds + PLAY.fades)).toBe(0);
    expect(tension(play, 200 + PLAY.holds + 5_000)).toBe(0);
    // A click from a frame drawn just before it doesn't wind it past its count.
    expect(tension(play, 100)).toBe(3);
  });

  it('bursts for 2.6 seconds', () => {
    const play = clicked(0, 1, 2, 3, 1_000);
    expect(burstAge(stillGlobe(), 1_000)).toBeUndefined();
    expect(burstAge(play, 999)).toBeUndefined();
    expect(burstAge(play, 1_000)).toBe(0);
    expect(burstAge(play, 1_000 + PLAY.burst - 1)).toBe(PLAY.burst - 1);
    expect(burstAge(play, 1_000 + PLAY.burst)).toBeUndefined();
  });

  it('throws the pieces apart, then puts them exactly back', () => {
    const play = clicked(0, 1, 2, 3, 4);
    expect(apart(stillGlobe(), 0)).toBe(0);
    expect(apart(play, 4)).toBe(0);
    expect(apart(play, 4 + PLAY.burst * 0.4)).toBeCloseTo(1);
    expect(apart(play, 4 + PLAY.burst * 0.2)).toBeCloseTo(Math.SQRT1_2);
    expect(apart(play, 4 + PLAY.burst * 0.8 - 1)).toBeGreaterThan(0);
    expect(apart(play, 4 + PLAY.burst * 0.8)).toBe(0);
    expect(apart(play, 4 + PLAY.burst * 0.9)).toBe(0);
  });

  it('knows when a person last shook it', () => {
    expect(lastShaken(stillGlobe())).toBeUndefined();
    expect(lastShaken(clicked(5, 50))).toBe(50);
    expect(lastShaken(clicked(0, 1, 2, 3, 4))).toBe(4);
    expect(lastShaken({ clicks: [9], burst: 4 })).toBe(9);
  });

  it('says how it is for the smoke test', () => {
    expect(globeState(stillGlobe(), 0)).toBe('still');
    expect(globeState(clicked(0, 10, 20), 20)).toBe('wound-3');
    expect(globeState(clicked(0), 5_000)).toBe('still');
    expect(globeState(clicked(0, 1, 2, 3, 4), 100)).toBe('burst');
    expect(globeState(clicked(0, 1, 2, 3, 4), 4 + PLAY.burst)).toBe('still');
  });
});
