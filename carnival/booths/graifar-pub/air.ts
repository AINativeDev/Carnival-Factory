/**
 * What is in the air at one moment, worked out from the game and `time`
 * alone: the icicles still falling, the snowballs on their way, the icicles
 * just shattered and how the elf stands. At rest it is the cave's own show,
 * an icicle trembling loose now and then and the elf knocking it out of the
 * air; in a round it is the player's game.
 */
import { aimAt, RUN_LINE } from './game';
import {
  ICICLE_LENGTH,
  type Icicle,
  icicleAt,
  REST_EVERY,
  restElf,
  restIcicle,
  tipAt,
} from './icicles';
import { BURST_LIFE, FLIGHT, type Game, landing, SAFE } from './round';

/** How long the elf's throwing arm takes to come down, in ms. */
const THROW_SWING = 400;
/** How long a hit leaves the elf dazed, in ms. */
const DAZE = SAFE + 300;

/** A snowball on its way: from where the elf threw it, to where it meets its icicle, `p` of the way. */
interface Snowball {
  from: number;
  x: number;
  y: number;
  p: number;
}

/** Everything the frame draws that moves through the cave. */
export interface Air {
  icicles: { icicle: Icicle; aimed: boolean }[];
  snowballs: Snowball[];
  shatters: { x: number; y: number; age: number }[];
  elf: { x: number; run: number; throwing: number; dazed: number };
}

/** Where an icicle's middle is at `time`, where a snowball meets it. */
const middle = (icicle: Icicle, time: number) => ({
  x: icicle.x,
  y: tipAt(icicle, time) - ICICLE_LENGTH / 2,
});

/** The cave's own show at rest, at `time`. */
export function restAir(time: number): Air {
  const k = Math.floor(time / REST_EVERY);
  const air: Air = {
    icicles: [],
    snowballs: [],
    shatters: [],
    elf: { x: restElf(time), run: Math.cos(time / 2_600) * 0.4, throwing: 0, dazed: 0 },
  };
  for (const n of [k - 1, k]) {
    const show = restIcicle(n);
    const thrown = show.meet - FLIGHT;
    const meet = middle(show, show.meet);
    if (time >= show.start && time < show.meet) air.icicles.push({ icicle: show, aimed: false });
    if (time >= thrown && time < show.meet)
      air.snowballs.push({ from: restElf(thrown), ...meet, p: (time - thrown) / FLIGHT });
    if (time >= show.meet && time < show.meet + BURST_LIFE)
      air.shatters.push({ ...meet, age: time - show.meet });
    if (time >= thrown) air.elf.throwing = Math.max(0, 1 - (time - thrown) / THROW_SWING);
  }
  return air;
}

/** The player's round at `time`, with the icicle `aim` points at ringed. */
export function roundAir(game: Game, time: number, aim?: { x: number; y: number }): Air {
  const aimed = aim && aim.y < RUN_LINE ? aimAt(game, time, aim.x, aim.y) : undefined;
  const air: Air = {
    icicles: [],
    snowballs: [],
    shatters: [],
    elf: {
      x: game.elf,
      run: Math.max(-1, Math.min(1, (game.goal - game.elf) / 6)),
      throwing: 0,
      dazed: Math.max(0, 1 - (time - game.hitAt) / DAZE),
    },
  };
  for (let k = game.judged; game.phase === 'playing'; k++) {
    const icicle = icicleAt(k, game.roundStart);
    if (icicle.start > time) break;
    const shot = game.shots.find((s) => s.k === k);
    const gone = shot ? time >= shot.at + FLIGHT : landing(icicle, game.rocks).at <= time;
    if (!gone) air.icicles.push({ icicle, aimed: aimed === k });
  }
  for (const shot of game.shots) {
    const meet = middle(icicleAt(shot.k, game.roundStart), shot.at + FLIGHT);
    const age = time - shot.at - FLIGHT;
    if (age < 0) air.snowballs.push({ from: shot.from, ...meet, p: (time - shot.at) / FLIGHT });
    else if (age < BURST_LIFE) air.shatters.push({ ...meet, age });
    air.elf.throwing = Math.max(air.elf.throwing, 1 - (time - shot.at) / THROW_SWING);
  }
  return air;
}
