import { describe, expect, it } from 'vitest';
import { clickGlobe, PLAY, stillGlobe, type GlobePlay } from './globe-play';
import { globeTilt, rockStrength, ROCK, shakeAt, SHAKE, snowFlakes } from './snow-globe-shake';

/** The globe after clicks at each of `times`, from still. */
const clicked = (...times: number[]) =>
  times.reduce<GlobePlay>((play, time) => clickGlobe(play, time).play, stillGlobe());

/** The most the globe leans across a stretch of time, sampled every 5 ms. */
const most = (play: GlobePlay, from: number, to: number) => {
  let lean = 0;
  for (let t = from; t < to; t += 5) lean = Math.max(lean, Math.abs(globeTilt(t, false, play)));
  return lean;
};

describe('the snow globe, clicked', () => {
  it('shakes from the click, not its own beat', () => {
    expect(shakeAt(5_400, false, clicked(5_000))).toEqual({
      age: 400,
      every: 9_000,
      clicked: true,
    });
    // Its own shake, once that's newer, takes over again.
    expect(shakeAt(9_100, false, clicked(5_000))).toEqual({
      age: 100,
      every: 9_000,
      clicked: false,
    });
    expect(shakeAt(5_000, false, clicked(5_000)).clicked).toBe(true);
    // A click stamped after the frame drawn doesn't count yet.
    expect(shakeAt(4_900, false, clicked(5_000))).toEqual({
      age: 4_900,
      every: 9_000,
      clicked: false,
    });
  });

  it('rocks harder with every click in the run, and hardest as it bursts', () => {
    expect(rockStrength(clicked(0), 0)).toBeCloseTo(ROCK.click + ROCK.wound);
    expect(rockStrength(clicked(0, 100, 200), 200)).toBeCloseTo(ROCK.click + 3 * ROCK.wound);
    expect(rockStrength(clicked(0, 1, 2, 3, 4), 4)).toBe(ROCK.burst);
    expect(rockStrength(clicked(0, 1, 2, 3, 4), 4 + PLAY.burst)).toBe(ROCK.click);
    // A click soon after the burst starts a run of its own.
    expect(rockStrength(clicked(0, 1, 2, 3, 4, 500), 500)).toBeCloseTo(ROCK.click + ROCK.wound);
    expect(ROCK).toEqual({ click: 0.2, wound: 0.06, burst: 0.42 });
  });

  it('tips with a wobble of three swings that fades in a straight line', () => {
    const play = clicked(1_000);
    const strength = ROCK.click + ROCK.wound;
    const at = 1_000 + SHAKE.wobble / 12;
    expect(globeTilt(at, false, play)).toBeCloseTo(strength * (11 / 12));
    expect(globeTilt(1_000 + SHAKE.wobble / 4, false, play)).toBeCloseTo(-strength * 0.75);
    expect(globeTilt(1_000 + SHAKE.wobble, false, play)).toBe(0);
    expect(most(play, 1_000, 1_000 + SHAKE.wobble)).toBeGreaterThan(most(stillGlobe(), 0, 2_000));
    expect(most(clicked(0, 1, 2, 3, 1_000), 1_000, 2_200)).toBeCloseTo(ROCK.burst * (11 / 12), 2);
  });

  it('swirls its snow harder the more it is wound', () => {
    const once = snowFlakes(1_200, false, clicked(1_000));
    const thrice = snowFlakes(1_200, false, clicked(800, 900, 1_000));
    const still = snowFlakes(200, false);
    const swirl = (flakes: typeof once) =>
      flakes.reduce(
        (sum, flake, n) => sum + Math.abs(flake.x - (snowFlakes(0, false)[n]?.x ?? 0)),
        0,
      );
    expect(swirl(once) / swirl(still)).toBeCloseTo(2);
    expect(swirl(thrice) / swirl(still)).toBeCloseTo(4);
  });
});
