/**
 * The theatre's reels: which of the short looping scenes is on the screen, and
 * the small pieces of motion they share. The booth's one memory is the reel
 * number, and each tap on the screen moves it on.
 */

/** The reels the screen loops through, in the order a tap steps through them. */
export const REELS = ['studio', 'waveform', 'title'] as const;

export type Reel = (typeof REELS)[number];

/** The reel on show after `taps` more taps from reel number `current`. */
export function reelAfter(current: number, taps: number): number {
  return (current + Math.max(0, Math.floor(taps))) % REELS.length;
}

/** The reel's name for a reel number, wrapping round so any number finds one. */
export function reelNamed(current: number): Reel {
  return REELS[((current % REELS.length) + REELS.length) % REELS.length] ?? 'studio';
}

/** How high a sound wave stands at `time`, from 0 to 1: a slow rise and fall, never a flash. */
export function waveLevel(time: number, column: number): number {
  return 0.5 + 0.5 * Math.sin(time / 600 + column * 0.9) * Math.cos(time / 1700 + column * 0.35);
}

/** Where dust mote `n` floats in the projector beam at `time`, as fractions of the beam from 0 to 1. */
export function dustMote(time: number, n: number): { along: number; across: number } {
  const along = (time / 9000 + n * 0.173) % 1;
  return { along, across: 0.5 + 0.4 * Math.sin(time / 2300 + n * 2.1) };
}

/** The screen's flicker at `time`: a soft shimmer of brightness, from 0.92 to 1. */
export function flicker(time: number): number {
  return 0.96 + 0.04 * Math.sin(time / 380);
}
