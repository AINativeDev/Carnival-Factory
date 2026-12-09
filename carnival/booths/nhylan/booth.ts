/**
 * Bach Penguin Oratorio: on a sunny, gently snowy winter day a choir and an
 * orchestra of penguins in baroque wigs perform before a little German
 * church with an onion steeple, put together back to front. The pointer
 * makes the penguin beneath it turn and sing out; each tap is a beat of the
 * conductor's baton, and taps in time fill the steeple with glowing notes.
 * The `Oratorio` is the booth's one memory, for this visit.
 */
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { drawChurch } from './church';
import { listener } from './ensemble';
import { drawHud } from './hud';
import { drawBurst, drawMusic } from './notes';
import { drawHills, drawPines, drawSky, drawSlab, drawSnowfall } from './sky';
import { drawStage, musicSources } from './stage';
import { advance, newOratorio, type Oratorio, steepleFill, swell } from './tempo';

let show: Oratorio = newOratorio();
const sources = musicSources();

/** The penguins' oratorio before their church, with a baton to tap in time. */
const booth: NorthPoleSquare = {
  id: 'nhylan',
  name: 'Bach Penguin Oratorio',
  description:
    'Penguins in baroque wigs sing and play before a little German church: tap in time with the conductor to fill the steeple with notes.',
  stall: { shape: 'chalet', roof: 'ink', trim: 'gold' },
  draw(ctx, size, time, pointer) {
    show = advance(show, time, pointer, size);
    const near = pointer ? { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 } : undefined;
    const lift = swell(show, time);
    ctx.save();
    ctx.scale(size / 100, size / 100);
    drawSky(ctx, time);
    drawHills(ctx);
    drawSlab(ctx);
    drawChurch(ctx, time, steepleFill(show));
    drawPines(ctx);
    drawStage(ctx, time, lift, listener(near), near);
    drawMusic(ctx, time, sources, lift);
    drawBurst(ctx, show, time);
    drawSnowfall(ctx, time);
    drawHud(ctx, show, time, pointer !== undefined);
    ctx.restore();
  },
};

export default booth;
