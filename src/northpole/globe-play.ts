/**
 * Playing with The Factory's snow globe (issue #337): each click on it winds
 * it up, and the fifth in a run bursts it. Clicks count as a run while each
 * comes within 2 seconds of the one before; once they stop, the tension dies
 * away and the next click starts a new run. The map keeps one `GlobePlay`,
 * the clicks' times and the burst's, and the drawing moves from `time` and
 * those alone. Plain functions, so a test can play it without a canvas.
 */

/** The clicks in the current run, and when the globe last burst, in the map's frame time. */
export interface GlobePlay {
  clicks: readonly number[];
  burst: number | undefined;
}

/**
 * How long a run waits for the next click, how many clicks burst it, how long
 * the burst lasts, how long after a click the tension starts dying and how
 * long it takes, all in milliseconds but `bursts`.
 */
export const PLAY = { run: 2_000, bursts: 5, burst: 2_600, holds: 1_400, fades: 600 };

/** The globe before anyone has played with it. */
export const stillGlobe = (): GlobePlay => ({ clicks: [], burst: undefined });

/**
 * A click on the globe at `now`. Gives back the globe after it and what it
 * did: wound it up to `wound` clicks, or burst it on the fifth, which starts
 * the next run from nothing.
 */
export function clickGlobe(
  play: GlobePlay,
  now: number,
): { play: GlobePlay; wound: number; burst: boolean } {
  const last = play.clicks.at(-1);
  const clicks = last !== undefined && now - last < PLAY.run ? [...play.clicks, now] : [now];
  if (clicks.length >= PLAY.bursts)
    return { play: { clicks: [], burst: now }, wound: clicks.length, burst: true };
  return { play: { clicks, burst: play.burst }, wound: clicks.length, burst: false };
}

/** How wound up the globe is at `time`: one for each click in the run, dying away once they stop. */
export function tension(play: GlobePlay, time: number) {
  const last = play.clicks.at(-1);
  if (last === undefined) return 0;
  const fade = Math.max(0, Math.min(1, 1 - (time - last - PLAY.holds) / PLAY.fades));
  return play.clicks.length * fade;
}

/** How long the burst has been going at `time`, while it lasts. */
export function burstAge(play: GlobePlay, time: number): number | undefined {
  if (play.burst === undefined) return undefined;
  const age = time - play.burst;
  return age >= 0 && age < PLAY.burst ? age : undefined;
}

/**
 * How far apart the mark's pieces are at `time`, from 0 to 1: flying out from
 * the middle over the burst's first four fifths, then exactly back in place.
 */
export function apart(play: GlobePlay, time: number) {
  const age = burstAge(play, time);
  if (age === undefined || age >= PLAY.burst * 0.8) return 0;
  return Math.sin((Math.PI * age) / (PLAY.burst * 0.8));
}

/** When a person last shook the globe, with a click or the burst, if they have. */
export function lastShaken(play: GlobePlay): number | undefined {
  const times = [...play.clicks, play.burst ?? -Infinity];
  const latest = Math.max(...times);
  return latest === -Infinity ? undefined : latest;
}

/** The globe's state for the smoke test: `still`, `wound-<clicks>` or `burst`. */
export function globeState(play: GlobePlay, time: number) {
  if (burstAge(play, time) !== undefined) return 'burst';
  return tension(play, time) > 0 ? `wound-${play.clicks.length}` : 'still';
}
