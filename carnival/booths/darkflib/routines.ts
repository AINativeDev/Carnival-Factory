/**
 * What the guests round the fire do on their own, before anyone taps: the fox
 * toasting a marshmallow on a stick and eating it, the person in the bobble
 * hat poking the fire, and the polar bear behind the bar sliding a mug along
 * the counter. Plain functions of `time`, so they loop gently forever.
 */
/** How long the fox's marshmallow takes, from reaching out to eating it, in ms. */
export const ROAST = 11_000;
/** How long one round of poking the fire takes, in ms. */
export const POKE = 7_000;
/** How long one round of the barkeep's mug sliding takes, in ms. */
const SLIDE = 9_000;

/** A smooth step from 0 to 1 as `t` goes from `from` to `to`. */
function ease(t: number, from: number, to: number): number {
  const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return s * s * (3 - 2 * s);
}

/**
 * The fox's marshmallow at `time`: how far the stick reaches out over the
 * fire, how toasted the marshmallow is, and whether it's still on the stick.
 */
export function roast(time: number): { reach: number; toast: number; held: boolean } {
  const t = (time % ROAST) / ROAST;
  const reach = Math.min(ease(t, 0, 0.12), 1 - ease(t, 0.7, 0.82));
  return { reach, toast: ease(t, 0.12, 0.7), held: t < 0.9 };
}

/** How toasted a marshmallow `toast` along looks: 0 still white, 1 golden, 2 nearly burnt. */
export function toasted(toast: number): number {
  if (toast < 0.4) return 0;
  return toast < 0.85 ? 1 : 2;
}

/** How far the poking stick is pushed into the fire at `time`, from 0 to 1: two jabs, then a rest. */
export function poke(time: number): number {
  const t = (time % POKE) / POKE;
  return t < 0.4 ? Math.max(0, Math.sin((t / 0.2) * Math.PI)) : 0;
}

/** How far along the counter the barkeep's mug has slid at `time`, from 0 at its paw to 1. */
export function pour(time: number): number {
  const t = (time % SLIDE) / SLIDE;
  return Math.min(ease(t, 0.15, 0.4), 1 - ease(t, 0.75, 0.9));
}
