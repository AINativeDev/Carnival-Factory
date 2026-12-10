# Didukh: Spirit of the Family (Дідух. Дух роду)

Owned by [@spoltorak-go7](https://github.com/spoltorak-go7).

A Ukrainian Christmas booth about the didukh, a standing sheaf of wheat that
holds the spirit of the whole family over the holidays. Its stall on the map
is a log cabin with a golden roof and red trim. The drawing is framed in red
cross-stitch, like the hem of an embroidered rushnyk, and every scene has its
caption in Ukrainian, English and German. The hint at the foot turns slowly
through the three languages.

One tap at a time, you take one sheaf round the whole year:

1. **Жнива / Harvest / Ernte**: a golden field sways in the wind at dusk, and
   the stalks lean towards the pointer. Tap to gather the last sheaf, and a
   small warm light shines above it.
2. **Китички / Bundles / Bündel**: each tap ties one more bundle with red
   thread round the sheaf, stacking them in steps from the bottom. After the
   twelfth, the didukh splits its stems into legs and stands by itself.
3. **Прикраса / Decorate / Schmücken**: each tap hangs viburnum berries, a
   ribbon or a dried flower, nine in all, each settling into its place with a
   soft glow (a booth makes no sound, so the glow stands in for the chime).
4. **Святвечір / Holy Evening / Heiliger Abend**: inside the hut, snow falls
   past the window, the didukh stands in the corner and a candle burns on the
   embroidered tablecloth, its flame leaning to the pointer. Tap the sky to
   light the first star; four soft lights, the family spirit, drift from it
   into the sheaf, and it glows warmly from within. Tap again to carry it out.
5. **Після свят / After the holidays / Nach den Feiertagen**: the didukh
   stands in the snowy garden by a wattle fence, and great tits and
   bullfinches peck at its grain. Each tap calls one more bird, which flies in
   from the upper right; a bird hops when the pointer comes close.
6. **Весна / Spring / Frühling**: the grain falls into the soil, sprouts green
   and ripens to gold, and the year starts again with the harvest.

The beads at the top right show which scene of the year you are in, and how
many years have come round in this visit. Nothing is stored. With nobody
there, as on the map, the story turns its own pages every moment or so.

## The code

- `story.ts`: the year's rules, a plain `advance` from one frame to the next
  and `tap` for each scene; `captions.ts`: the captions and hints in three
  languages.
- `field.ts`, `hut.ts` and `garden.ts` draw the field, the hut and the garden;
  `scenes.ts` puts each scene together.
- `didukh.ts` and `decorations.ts` draw the sheaf and what it is hung with;
  `embroidery.ts` the border; `hud.ts` the words; `touches.ts` the snow, the
  chaff a tap throws up and the light that follows the pointer; `outline.ts`
  the flat faces.
- `story.test.ts`, `captions.test.ts` and `booth.test.ts` test them.

Preview it at `#/booth/spoltorak-go7`.
