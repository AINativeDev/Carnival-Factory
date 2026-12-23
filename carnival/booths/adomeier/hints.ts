/**
 * What the line at the foot of the booth says at each moment: the next step
 * for a new visitor, what to watch for after a jig, and what just happened at
 * the hole. Plain functions, so the words are tested apart from the drawing.
 */
import type { Fish } from './catch';
import { biting, type Game, type Outcome, SHOW } from './game';

/** A catch as the board writes it, such as "Walleye, 21 in". */
export function catchText(fish: Fish | undefined): string {
  return fish ? `${fish.name}, ${String(fish.inches)} in` : 'none yet';
}

/** What the line says of something that just happened. */
function told(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'caught':
      return `${catchText(outcome.fish)}! Tap to jig again`;
    case 'escaped':
      return 'It got away! Tap to jig again';
    case 'quiet':
      return 'No bites yet. Jig again!';
    case 'nudge':
      return 'Pick a stout from a barrel first';
  }
}

/** The line at the foot of the booth at `time`. */
export function hint(game: Game, time: number): string {
  if (biting(game.line, time)) return 'Fish on! Tap now!';
  if (game.line) return 'Jigging... watch the bobber';
  if (game.outcome && time - game.outcome.at <= SHOW) return told(game.outcome);
  if (game.stout === undefined) return 'Tap a barrel to pick your stout';
  if (game.chair === undefined) return 'Now tap a chair by the ice';
  return 'Tap your rod to jig the line';
}
