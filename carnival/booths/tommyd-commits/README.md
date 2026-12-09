# Shooting Gallery

Owned by [@tommyd-commits](https://github.com/tommyd-commits).

A carnival shooting gallery at the North Pole, standing on the map as a market
stall with a berry and snow awning. Take aim at a variety of tin targets and
pop them with a cork gun to score points and win a prize.

- **The gallery**: candy-striped posts, a scalloped berry and snow awning, and
  a wooden sign reading "SHOOTING GALLERY" in a ring of slowly chasing bulbs.
  Lanterns hang on the posts and snow drifts down over it all.
- **The targets**: tin stars on the top rail, tin ducks paddling the other way
  on the middle one, and bullseyes bobbing on sticks along the bottom, each
  slipping behind the posts at the ends. Now and then a gold present rides
  along the high wire under the awning.
- **In front**: the cork gun rests on the counter on its tether and turns to
  follow your sights. The elf who runs the gallery waves people over, watches
  where you aim and hops for every hit, and the grand prize, a plush polar
  bear, sits in the snow on the right.

## How to play

- Tap a target to fire a cork at it. The first tap starts a 30-second round,
  and the timer on the counter counts it down. With the keyboard, the arrows
  move the sights and Space or Enter fires. The sights stay in the targets'
  window, so a tap on the counter or the elf aims just above it.
- A hit knocks the target flat with a pop of confetti, and it stands back up a
  couple of seconds later. Bullseyes score 10, ducks 20, stars 30 and the gold
  present 50. The rails speed up as the round goes on.
- Three hits in a row score double, and six or more triple. A miss puffs snow
  off the back wall and starts the streak again.
- When time's up, a card shows your points, your hits and corks, and your
  prize: a candy cane, a snow globe from 200 points, a plush reindeer from 450,
  or the giant polar bear from 800, who bounces when he's won. Tap to play
  again. After a while the gallery goes back to rest. The best score lasts
  only for the visit; nothing is stored.

## The code

- `targets.ts`: where every target is from its ride's and the round's seconds,
  and how far earlier rounds sped the rails ahead (`targetsAt`, `travel`,
  `gained`), and which one a cork hits (`hitAt`, `standing`). Playing again or
  going back to rest leaves every target where it was.
- `game.ts`: the rules (`advance`, `multiplier`, `prizeFor`), the booth's one
  memory.
- `gallery.ts` draws the snow, the back wall and its rails, the posts, the
  awning, the sign and the counter. `tins.ts` draws the targets, `shooter.ts`
  the cork gun, the elf and the polar bear, and `hud.ts` the sights, the
  corks' pops, the scores, the hint and the result card. `booth.ts` puts them
  together.
- `booth.test.ts` tests the game, `replay.test.ts` the targets after a round
  and `targets.test.ts` the targets, playing frames through `test-frames.ts`.

Preview it at `#/booth/tommyd-commits`.
