# Bach Penguin Oratorio

On a sunny, gently snowy winter day, a choir and an orchestra of penguins in
powdered baroque wigs perform before a little seventeenth-century German
church, drawn in the diorama style. The church has a cream nave under a dark
roof, warm arched windows, a gold clock, a bell swinging on the beat and an
elegant onion steeple.

Four singers stand on a wooden riser with their scores, their beaks opening
on every beat. In front of them a violin, a cello, a flute, a trumpet and a
pair of timpani play, all swaying in time, while the conductor, seen from
behind in a black tailcoat and a wig with a red ribbon, beats time with a
baton. Notes drift up into the sky and the snow keeps falling.

## How to play

- Move the pointer over a penguin: it turns to you and sings out, with a
  stream of notes.
- Each tap is a beat of the conductor's baton. Tap as the baton falls (its
  tip glows, and the gold dot under the stage marks each beat of the bar).
- A tap on the beat scores 2 and makes the choir swell, a near one scores 1,
  and one off the beat scores nothing. Each beat counts once.
- A round is a phrase of 12 taps, out of 24. The more you score, the more the
  belfry glows and the more golden notes circle the steeple. Your best score
  stays for the visit.

On the map it stands as a chalet with a dark roof and gold trim, the closest
stall shape to a little church.

## Files

- `booth.ts` puts the scene together, back to front.
- `tempo.ts` holds the rules: the beat, judging a tap, the score and the round.
- `sky.ts` draws the sunny sky, the hills, the slab, the pines and the snowfall.
- `church.ts` and `steeple.ts` draw the church and its onion steeple.
- `ensemble.ts` says where everyone stands and which penguin the pointer is over.
- `pose.ts` says how each penguin sways, sings and turns from moment to moment.
- `stage.ts` draws the riser, the players and the conductor.
- `penguin.ts` and `instruments.ts` draw a wigged penguin and what it plays.
- `notes.ts` draws the notes in the air, and `hud.ts` and `lettering.ts` the words.
