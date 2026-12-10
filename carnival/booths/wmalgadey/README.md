# Neon Arcade

Owned by [@wmalgadey](https://github.com/wmalgadey).

A dark little arcade at the North Pole, humming with neon. An elf in a green
coat stands at a big arcade cabinet, playing Frost Smash, a pixel-art game
of the arcade's own in the spirit of the retro classics.

- **The cabinet**: an upright cabinet fills the middle of the room, with a
  "Frost Smash" marquee in gold neon over a row of slowly chasing bulbs,
  violet trim down its sides, a control panel with a joystick and three
  buttons, and a coin door whose slots glow warm.
- **Frost Smash**: on the screen a hero in a red headband faces a big
  bearded wrestler, the hero's coach, on a snowy night stage, both bouncing
  on their toes. An ice block hangs over the stage, with a bar of the ice
  left along the top. Every five seconds the hero crouches and leaps into a
  rising uppercut, fist high, cracking the block in a burst of pixel sparks,
  and the wrestler hops to cheer. Four uppercuts smash the block for
  "SMASH!", the wrestler bounces for joy, and a new block hangs in its place.
  Nobody is ever hit. Soft scanlines roll down the glass.
- **The room**: a "Neon Arcade" sign swells slowly over everything, a strip
  of violet neon runs along the foot of the wall, and the floor is dark
  checked tiles. A window shows the snowy night outside, with the northern
  lights, a pine and falling snow.
- **The posters**: three retro game posters of the arcade's own: Star Sled,
  with a sleigh bobbing past twinkling stars; Penguin Dash, with a penguin
  waddling on the spot; and Snow Blast, with a little ship holding off
  drifting snowflakes.
- **The corner**: a second, dimmer cabinet glows "INSERT COIN", and a penguin
  in front of it watches the game, hopping and waving its flippers each time
  the uppercut lands.
- **The pointer**: the joystick leans towards it, the elf turns its head to
  look (showing a cheek and an eye), the penguin looks round, and a soft
  violet glow follows it. Each tap throws a burst of pixel sparks and lights
  the button on its side.

## Combo Rush

Tap to start. A ring closes on the hero's fist towards each beat, turning
mint when a tap would land: tap then, and the hero lands a rising uppercut.
A tap within 70 ms of the beat is "PERFECT!", within 170 ms "GOOD". Each hit
adds one to the combo, and the beats come a little quicker after every hit.
Every four hits smash the ice block. A tap too early, or a beat let pass,
ends the round with "GAME OVER"; tap again to play. The screen keeps the
visit's best combo; nothing is stored. With nobody playing, the cabinet runs
its demo.

The stall on the map is a kiosk with a violet roof and mint trim.

The request asked for two characters from a famous fighting game; as the
assessment proposed and the author agreed, the booth draws original
characters instead, since those belong to someone else. To keep it fit for a
holiday carnival, the uppercut cracks an ice block rather than hitting
anyone, and the wrestler cheers the hero on.

## The files

- `moves.ts`: the rising uppercut's poses in time, and the demo's every five
  seconds (`poseAt`, `demoSince`, `demoHits`).
- `game.ts`: Combo Rush's rules (`newGame`, `advance`, `beatAt`, `judge`,
  `cueOf`, `stageOf`).
- `sprites.ts`: the hero and the wrestler as pixel art.
- `room.ts` draws the wall, the window, the sign and the floor, `posters.ts`
  the posters, `cabinet.ts` the cabinet and its controls, `screen.ts` and
  `screen-text.ts` the game on its screen, `player.ts` the elf,
  `arcade-corner.ts` the second cabinet and the penguin, and `hud.ts` the hint
  and the tap sparks. `brushes.ts` holds the booth's own shapes.

`moves.test.ts`, `game.test.ts`, `sprites.test.ts` and `booth.test.ts` test
the rules and the drawing.

Preview it at `#/booth/wmalgadey`.
