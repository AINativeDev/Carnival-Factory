# Mulled Wine Station

Owned by [@codefrenzy](https://github.com/codefrenzy).

A cosy log cabin on a snowy patch of the North Pole at dusk, strung all over
with Christmas lights, where three big-eyed anime cats in Christmas sweaters
brew mulled wine in big cauldrons over crackling fires. A ginger tabby in red,
a calico in green with a Santa hat and a grey cat in violet each mind a pot.

The chalkboard menu on its easel lists the three flavours, each with its colour
in the mug: **Classic Red**, **Spiced White** and **Apple Cider**, which is
alcohol-free so everyone can have a mug. Each cauldron wears a tag saying
which it is, and the cider's has a mint "0%".

- **At rest**, each cat works through the loop, a third of a turn behind the
  last: tipping a bowl of cinnamon sticks, orange slices and star anise into
  its cauldron, stirring with a ladle, closing its eyes to sniff the steam as
  it billows, and lifting a steaming mug to serve. Ribbons of cinnamon-sweet
  air, spices and snow drift up and down through the scene.
- **Point at a cat or its cauldron** and that cat smiles, its wine glows and
  its steam swirls round. Every cat's eyes follow the pointer.
- **The game**: the first tap starts a 30-second round. The order bar at the
  foot of the scene shows the flavour wanted, ringed in gold on the menu too.
  Tap the matching cauldron (or its cat) to serve it, with hearts and a "+1";
  the wrong one is a mix-up, and the cat looks puzzled. The mugs served, the
  best of this visit and the time left show beside the order, and a tap after
  the round plays again. Nothing is stored.

On the map the booth stands as a log cabin with a berry roof and gold trim.

The rules are plain functions with tests beside them:

- `brew.ts`: where each cat is in its loop and how much steam rises (`brewAt`, `steamOf`).
- `stand.ts` and `menu.ts`: where the cauldrons stand, which one a tap is over, and the flavours.
- `game.ts`: the orders, the round and the score (`advance`, `orderOf`, `busyCat`).

`cabin.ts` and `sign.ts` draw the cabin, its lights and its name board,
`cauldrons.ts` the pots, fires, spices and steam, `cats.ts`, `cat-face.ts` and
`mug.ts` the cats, `menu-board.ts` the menu, `air.ts` the scent, spices and
snow, `hud.ts` the words, and `booth.ts` puts them together.

Preview it at `#/booth/codefrenzy`.
