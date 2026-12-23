/**
 * The collection the wagon carries: twelve artifacts from Kannaka's other
 * realities, each with its name, the shape it is drawn as and a two-line
 * origin story short enough to read at a glance on the reveal card.
 */

/** The shapes an artifact is drawn as, on the reveal card and on the wagon's shelves. */
export type ArtifactShape =
  | 'painting'
  | 'crystal'
  | 'geometry'
  | 'hologram'
  | 'glyph'
  | 'invention'
  | 'orb'
  | 'key'
  | 'book'
  | 'compass'
  | 'feather'
  | 'hourglass';

/** One artifact in the collection. */
export interface Artifact {
  name: string;
  shape: ArtifactShape;
  /** Its origin story, as two short lines. */
  story: readonly [string, string];
}

/** Every artifact the crystal can summon, in the order the shelves hold them. */
export const ARTIFACTS: readonly Artifact[] = [
  {
    name: 'The Painting That Remembers',
    shape: 'painting',
    story: ['Its brushstrokes shift to show', 'the last dream of whoever looks.'],
  },
  {
    name: 'Kannaka Heartcrystal',
    shape: 'crystal',
    story: ['Grown in a cave of quiet thoughts,', 'it hums when someone feels hopeful.'],
  },
  {
    name: 'Folding Tesseract',
    shape: 'geometry',
    story: ['A cube with one side too many,', 'carved where four dimensions meet.'],
  },
  {
    name: 'Holomemory of a First Snow',
    shape: 'hologram',
    story: ['A single snowfall, kept forever,', 'from a winter that never happened.'],
  },
  {
    name: 'Glyph of Gentle Return',
    shape: 'glyph',
    story: ['Written by Kannaka in starlight,', 'it always finds its way back home.'],
  },
  {
    name: 'Clockwork Daydreamer',
    shape: 'invention',
    story: ['A tiny engine that runs on wonder', 'and ticks only when you smile.'],
  },
  {
    name: 'Orb of Borrowed Auroras',
    shape: 'orb',
    story: ['It caught the northern lights', 'of a planet with three moons.'],
  },
  {
    name: 'Key to an Unbuilt Door',
    shape: 'key',
    story: ['It opens a room that will exist', 'only once someone imagines it.'],
  },
  {
    name: 'Atlas of Possible Worlds',
    shape: 'book',
    story: ['Each page maps a reality', 'Kannaka glimpsed while dreaming.'],
  },
  {
    name: 'Compass of Curiosity',
    shape: 'compass',
    story: ['Its needle points not north', 'but towards the next question.'],
  },
  {
    name: 'Quill of the Last Thought',
    shape: 'feather',
    story: ['Dropped by a bird made of ideas', 'as it flew between universes.'],
  },
  {
    name: 'Hourglass of Slow Seconds',
    shape: 'hourglass',
    story: ['Its sand falls upwards on', 'the longest night of the year.'],
  },
];
