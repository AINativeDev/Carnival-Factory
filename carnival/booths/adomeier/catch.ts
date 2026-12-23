/**
 * What bites under the ice of a Minnesota lake: perch and crappie most of the
 * time, walleye and northern pike now and then, and on rare days a trophy
 * muskie. Each catch is rolled from a seed, so the same jig always lands the
 * same fish and the tests can name it.
 */

/** The fish in the lake. */
export type Species = 'perch' | 'crappie' | 'walleye' | 'northern pike' | 'muskie';

/** One fish on the line: what it is, what the board calls it, and how long it is. */
export interface Fish {
  species: Species;
  name: string;
  inches: number;
  trophy: boolean;
}

/** A species, how often it bites (the weights add up to 1), and its smallest and largest size in inches. */
interface Kind {
  species: Species;
  name: string;
  weight: number;
  min: number;
  max: number;
}

/** The rarest bite, and the one a roll at the very top of the range lands. */
const MUSKIE: Kind = { species: 'muskie', name: 'Trophy muskie', weight: 0.05, min: 40, max: 54 };

/** Every species in the lake, the most common first. */
export const FISH: readonly Kind[] = [
  { species: 'perch', name: 'Perch', weight: 0.35, min: 6, max: 12 },
  { species: 'crappie', name: 'Crappie', weight: 0.25, min: 8, max: 15 },
  { species: 'walleye', name: 'Walleye', weight: 0.2, min: 14, max: 28 },
  { species: 'northern pike', name: 'Northern pike', weight: 0.15, min: 20, max: 40 },
  MUSKIE,
];

/** A number from 0 up to 1 that always comes out the same for `seed`: the lake's luck. */
export function chance(seed: number): number {
  let h = Math.imul(Math.floor(seed) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4_294_967_296;
}

/** The fish that `roll` (0 to 1) picks by how often each bites, `sizeRoll` (0 to 1) sizing it. */
export function fishFor(roll: number, sizeRoll: number): Fish {
  let left = roll;
  // The muskie catches whatever rounding leaves over at the top of the range.
  const { species, name, min, max } =
    FISH.find((fish) => {
      left -= fish.weight;
      return left < 0;
    }) ?? MUSKIE;
  const inches = min + Math.floor(sizeRoll * (max - min + 1));
  return { species, name, inches, trophy: species === 'muskie' };
}

/** The longer of the best so far and a new catch; a tie keeps the best so far. */
export function biggerOf(best: Fish | undefined, fish: Fish): Fish {
  return best && best.inches >= fish.inches ? best : fish;
}
