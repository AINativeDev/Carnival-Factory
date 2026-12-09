/**
 * How each penguin stands from moment to moment: swaying in time, singing on
 * the beat, watching the conductor, and turning to the pointer when it is over
 * them. Plain numbers, so the concert's movement is tested apart from its drawing.
 */
import { iso, type Point } from '../../../src/northpole/diorama';
import { CONDUCTOR, feetOf, type Player } from './ensemble';
import type { Pose } from './penguin';
import { BEAT, beatPhase } from './tempo';

/** How `player`, the `n`th, stands at `time`: swaying in time, singing, turned to the pointer if it notices. */
export function poseOf(
  player: Player,
  n: number,
  time: number,
  swell: number,
  near: Point | undefined,
): Pose {
  const feet = feetOf(player);
  const phase = beatPhase(time);
  const sway = Math.sin((time / BEAT) * Math.PI + n * 0.7) * (0.06 + swell * 0.06);
  const pulse = 1 - phase;
  if (near) {
    return {
      ...feet,
      h: player.h * 1.06,
      sway: sway * 2,
      look: Math.max(-1, Math.min(1, (near.x - feet.x) / 6)),
      sing: 1,
    };
  }
  const singing = player.role === 'singer' ? 0.35 + pulse * 0.5 + swell * 0.3 : 0;
  // Everyone watches the conductor, down at the front.
  const conductor = iso(CONDUCTOR.gx, CONDUCTOR.gy);
  const look = Math.max(-1, Math.min(1, (conductor.x - feet.x) / 20));
  return { ...feet, h: player.h * (1 + swell * 0.04), sway, look, sing: Math.min(1, singing) };
}
