/**
 * What a square's transforming calls do to the transform, read the same way by
 * the live context (live-context.ts) and replay (replay.ts), so what a square
 * reads back from getTransform is what the PNG is drawn under. A canvas
 * ignores a call with a number that isn't finite and keeps its transform.
 */
import { IDENTITY, multiply, type Matrix } from './outline.ts';

type Numbers = [number, number, number, number, number, number];

/** A number as a canvas reads one: text such as '2' as 2, and anything else not finite. */
const numbers = (args: unknown[]) => args.map(Number) as Numbers;

/** The matrix each composing call puts onto the transform, from its arguments. */
const MOVES: Partial<Record<string, (args: Numbers) => Matrix>> = {
  translate: ([x, y]) => [1, 0, 0, 1, x, y],
  scale: ([x, y]) => [x, 0, 0, y, 0, 0],
  rotate: ([angle]) => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0],
  transform: (args) => args,
};

/**
 * The matrix setTransform sets: six numbers, an object with `a` to `f`, each
 * missing one as the identity has it, or the identity itself with nothing.
 */
export function matrixOf(args: unknown[]): Matrix {
  const [first] = args;
  if (args.length >= 6) return numbers(args);
  if (!first || typeof first !== 'object') return IDENTITY;
  const given = first as Partial<Record<string, unknown>>;
  const part = (name: string, fallback: number) =>
    typeof given[name] === 'number' ? given[name] : fallback;
  return [part('a', 1), part('b', 0), part('c', 0), part('d', 1), part('e', 0), part('f', 0)];
}

/** Whether the call `name` changes the transform. */
export const transforms = (name: string) =>
  name in MOVES || name === 'setTransform' || name === 'resetTransform';

/**
 * The transform after the call `name` with `args` on `matrix`: the same
 * `matrix` when a number in it isn't finite, or when the call doesn't transform.
 */
export function moved(matrix: Matrix, name: string, args: unknown[]): Matrix {
  const move = MOVES[name];
  // resetTransform has no arguments, which setTransform reads as the identity.
  const next = move ? move(numbers(args)) : matrixOf(args);
  if (!transforms(name) || !next.every(Number.isFinite)) return matrix;
  return move ? multiply(matrix, next) : next;
}
