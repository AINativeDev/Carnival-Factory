# The AIND Theater

Owned by [@tommyd-commits](https://github.com/tommyd-commits).

An old-timey little picture house at the North Pole, standing on the map as a
chalet with a berry roof and gold trim. Inside, the screen loops the latest
episode of the AI Native Dev podcast as an old black-and-white reel.

- **The house**: a marquee with "THE AIND THEATER" in a ring of slowly chasing
  bulbs, and under it a banner: "Check out the AI Native Dev podcast on
  YouTube". Velvet curtains are tied back from a gilded screen, lamps glow on
  the walls, and a projector beam reaches the screen from a window high on the
  left wall, with dust drifting through it.
- **The episode**: two generic podcast hosts in headphones at their mics,
  taking turns to talk, with sound waves rising from the one talking, as big
  as the audience hears it. The reel has film grain, a wandering scratch and a
  soft vignette. A booth can't play video or sound, so this is a drawing of
  the show, not the show itself.
- **The audience**: three rows of elves in velvet seats, seen from behind.
  Their hats lean towards the pointer, and an usher's torch follows it.

## How to play: Keep It Just Right

Viewers can only control the volume, so that is the game. The episode swells
and whispers, more and more as it goes, and the meter on the right wall shows
what the audience hears against the band where it's just right.

- Tap to start a round. Then tap the left half (or press down or left) to
  turn it **quieter**, and the right half (or up or right) to turn it
  **louder**. Each tap bursts some popcorn where it lands.
- While it's just right the elves sway, and clap once it stays that way, and
  you score 10 points a second. Too loud and they cover their ears; too quiet
  and they cup a hand to an ear.
- Each second off the band costs the audience's patience, and elves leave
  their seats as it runs out. If they all walk out, it's intermission. If the
  audience stays for the whole 40-second episode, the credits roll on "The
  End" with your score and the visit's best. Tap to play again.
- On the map, with nobody playing, a demo projectionist rides the knob a
  little late, so the audience keeps reacting. The score lasts only for the
  visit; nothing is stored.

## The code

- `game.ts`: the rules (`episodeLoudness`, `heard`, `feeling`, `advance`).
- `house.ts` draws the walls, the screen's frame and the curtains,
  `marquee.ts` the marquee, the banner and the projector beam, `film.ts` and
  `hosts.ts` the reel on the screen, `audience.ts` the elves, and `hud.ts` the
  meter, the buttons, the score, the hint and the popcorn. `booth.ts` puts
  them together.
- `booth.test.ts` tests the game and `scene.test.ts` the scene's small rules,
  playing frames through `test-frames.ts`.

Preview it at `#/booth/tommyd-commits`.
