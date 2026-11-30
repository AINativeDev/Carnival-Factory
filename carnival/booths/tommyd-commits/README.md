# The AIND Theater

An old-timey small-town movie house. Its silver screen loops short animated
reels in place of the AI Native Dev podcast: two cartoon hosts, Guy and Simon,
chatting at their microphones with sound waves rising, a row of waveform bars,
and a title card under twinkling stars. A marquee with slowly chasing bulbs
hangs over the screen, the projector's beam drifts with dust, and red seats
wait in the snow.

Tap the screen to swap the reel. A booth can't play video or sound, so there is
no real episode, no volume, and no link out to the playlist.

The stall on the map is a berry-roofed chalet with gold trim.

- `booth.ts` puts the scene together and keeps the reel number.
- `reels.ts` holds the reel logic (tested in `reels.test.ts`).
- `screen.ts` and `hosts.ts` draw the reels and the hosts, and `screen.ts` counts
  only the taps that land on the screen (tested in `screen.test.ts`).
- `house.ts` draws the frame, marquee, curtains, beam and seats.
