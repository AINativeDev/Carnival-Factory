/**
 * The keynote's running order: six short talks on building software with AI,
 * from loops and skills to software factories, risk and the code review
 * bottleneck, and the conference's own facts for the closing card. The talks are the
 * attraction's own examples of the topics, not the real programme, and name
 * nobody. The game moves the keynote on: every few good questions the next
 * speaker comes on, and a point of the talk appears on the slide with each.
 */

/** One talk: its slide title, the line under it, its three points and who gives it. */
export interface Talk {
  title: string;
  subtitle: string;
  points: readonly [string, string, string];
  speaker: string;
}

const FIRST: Talk = {
  title: 'Loops, not prompts',
  subtitle: 'An event wakes an agent with a skill',
  points: ['An event starts it', 'A skill says how', 'Every result is checked'],
  speaker: 'a loop builder',
};

/** The keynote's talks, in order: from one loop to a whole factory, and keeping it trustworthy. */
export const TALKS: readonly Talk[] = [
  FIRST,
  {
    title: 'Skills for agents',
    subtitle: 'Teach a task once, reuse it',
    points: ['Short instructions', 'Scripts for fiddly bits', "Load only what's needed"],
    speaker: 'a skills builder',
  },
  {
    title: 'Software factories',
    subtitle: 'Loops chained, with gates between',
    points: ['Small, checked steps', 'A gate after each loop', 'People steer the skills'],
    speaker: 'a factory engineer',
  },
  {
    title: 'Risk, not every line',
    subtitle: 'Know which changes need a person',
    points: ['Score every change', 'Low risk merges alone', 'Any doubt goes to a person'],
    speaker: 'a risk analyst',
  },
  {
    title: 'The review bottleneck',
    subtitle: 'Agents write faster than we read',
    points: ['Review with lenses', 'Agents fix the findings', 'People judge what matters'],
    speaker: 'a reviewer at scale',
  },
  {
    title: 'Evals, not vibes',
    subtitle: 'Measure what the agent gets right',
    points: ['A spec says what to build', 'Score every change', 'Catch regressions early'],
    speaker: 'an eval enthusiast',
  },
];

/** The conference's own facts, as the site's settings give them (SETTINGS.aiDevcon), which a square may not import. */
export const EVENT = {
  title: 'AI DevCon',
  next: 'Next in London',
  when: '7–8 June 2027 · The Brewery',
  date: '7–8 June 2027',
  place: 'The Brewery',
  tickets: 'Get tickets ↗',
} as const;

/** Good questions answered in each talk before the next speaker comes on. */
export const PER_TALK = 5;
/** Good questions answered in the whole keynote: answer them all for a standing ovation. */
export const KEYNOTE = TALKS.length * PER_TALK;

/** Talk `n`, or the first talk for a number past the end. */
export function talkOf(n: number): Talk {
  return TALKS.at(n) ?? FIRST;
}

/** Which talk is on after `answered` good questions: the last one stays up at the end. */
export const talkAfter = (answered: number) =>
  Math.min(TALKS.length - 1, Math.floor(answered / PER_TALK));

/** How many of the talk's points are on its slide after `answered` good questions. */
export function pointsShown(answered: number): number {
  if (answered >= KEYNOTE) return 3;
  return Math.min(3, answered % PER_TALK);
}
