/**
 * An attraction that asks for the tower landmark (`stall.landmark: 'tower'`,
 * with its `letters`) stands as a tall brick tower over a hall: its letters
 * down the front in green neon (tower-letters.ts), lit windows up its sides, a snow globe in the middle
 * of its roof with the Tessl mark inside (snow-globe.ts), and smoke from a
 * chimney on the hall's roof beside it.
 * It rises above every other attraction, the way The Factory's TESSL tower
 * marks the way into the level that shows how the North Pole gets built. Its
 * square's drawing still hangs at its foot, as every attraction's does, so the
 * smoke and flashing checks see it. Booths never get one: the map keeps them
 * to their stalls.
 */
import { block, bulb, corners, glow, middle, shadow, twinkle } from './brushes';
import { band, faceOf, onFace, paintOnFace, type Face, type PaintSquare } from './faces';
import { burstAge, stillGlobe, type GlobePlay } from './globe-play';
import { inset } from './landmark-parts';
import { faceSign } from './name-board';
import { SIGN_STYLES } from './sign-styles';
import { drawSnowGlobe, GLOBE, GLOBE_MIDDLE } from './snow-globe';
import { PAVILION, standing } from './stall-plan';
import type { NorthPoleSquare } from './square';
import { theme } from './theme';
import { neonLetters } from './tower-letters';
import type { Box, Spot, Tile } from './world';

const { colors } = theme;

/**
 * How tall each part is, in world pixels: the hall at its foot and the tower
 * over it. The tower stands 165 high so the call to action over it clears the
 * snow globe; any lower and its letters crowd each other.
 */
export const TOWER = { hall: 120, tower: 165 };

/** How far above the tower's roof a click still opens The Factory, clear over the globe. */
const STANDS = 112;

/** Where the tower's roof is, in world pixels: the middle of its top. */
function roofOf(spot: Spot) {
  const peak = middle(inset(spot, 0.55));
  return { x: peak.x, y: peak.y - (PAVILION.stage + TOWER.hall + TOWER.tower) };
}

/** Where the snow globe on a tower's roof is, in world pixels, and how far round it a click is on it. */
export function globeOn(spot: Spot) {
  const roof = roofOf(spot);
  return { x: roof.x, y: roof.y + GLOBE_MIDDLE, r: GLOBE.radius + 4 };
}

/** A window lit warm from inside, flickering a little. */
function litWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  seed: number,
) {
  const flicker = 0.85 + 0.15 * Math.sin(time / 300 + seed);
  glow(ctx, x, y, 14, flicker);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 5, y - 7, 10, 14);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = flicker;
  ctx.fillRect(x - 3.5, y - 5.5, 7, 11);
  ctx.globalAlpha = 1;
}

/** Smoke rising from the chimney: five puffs in turn, growing and fading, drifting `away` (1 right, -1 left). */
function chimneySmoke(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  away: number,
) {
  ctx.fillStyle = colors.snowShade;
  for (let n = 0; n < 5; n++) {
    const age = (time / 1600 + n / 5) % 1;
    ctx.globalAlpha = 0.5 * (1 - age);
    ctx.beginPath();
    ctx.arc(x + away * age * 14, y - age * 50, 4 + age * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Lit windows in rows up a face, either side of the letters on the front. */
function windows(
  ctx: CanvasRenderingContext2D,
  face: Face,
  low: number,
  high: number,
  time: number,
  across: number[],
) {
  for (let lift = low + 22; lift < high - 10; lift += 38)
    for (const along of across) {
      const at = onFace(face, along, lift);
      litWindow(ctx, at.x, at.y, time, at.x * 0.01 + lift);
    }
}

/**
 * The chimney on the hall's roof, out at the corner beside the tower's side
 * face, so it stays clear of the tower and its letters and its smoke drifts away from them.
 */
function chimney(
  ctx: CanvasRenderingContext2D,
  hall: Tile,
  tower: Tile,
  lift: number,
  time: number,
) {
  const x = hall.x + (tower.x - hall.x) * 0.45;
  const y = hall.y + (tower.y - hall.y) * 0.45 - lift;
  const away = Math.sign(hall.x - tower.x);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 4.5, y - 24, 9, 24);
  chimneySmoke(ctx, x, y - 26, time, away);
}

/**
 * Draws the tower on its spot and returns where a click opens it. `close`
 * says someone is at it, the pointer over it or the player at its door, which
 * shakes its snow globe harder, and `play` how a visitor has clicked the globe.
 */
export function drawTower(
  ctx: CanvasRenderingContext2D,
  spot: Spot,
  square: NorthPoleSquare,
  paint: PaintSquare,
  time: number,
  word: string,
  close = false,
  play: GlobePlay = stillGlobe(),
): Box {
  const { x, y } = middle(spot);
  shadow(ctx, x, y + 8, 90);
  block(ctx, spot, PAVILION.stage, colors.snowShade, colors.surface, colors.night);
  // The hall at the foot, with the square's drawing framed in gold and the sign over it.
  const hall = inset(spot, 0.2);
  const front = faceOf({ ...hall, door: spot.door });
  const width = Math.abs(front.b.x - front.a.x);
  block(ctx, hall, TOWER.hall, colors.snow, colors.gingerbread, colors.cocoa, PAVILION.stage);
  const art = width * 0.6;
  ctx.fillStyle = colors.gold;
  band(ctx, front, 0.17, 0.83, PAVILION.art - 4, PAVILION.art + art + 4);
  ctx.fill();
  paintOnFace(paint, square, front, 0.2, 0.8, PAVILION.art);
  faceSign(
    ctx,
    front,
    PAVILION.art + art + 8,
    TOWER.hall - 4,
    square.name,
    '',
    0,
    undefined,
    SIGN_STYLES.tower,
  );
  // The tower, rising from the hall's roof.
  const tower = inset(spot, 0.55);
  const rise = PAVILION.stage + TOWER.hall;
  block(ctx, tower, TOWER.tower, colors.snowShade, colors.gingerbread, colors.cocoa, rise);
  const face = faceOf({ ...tower, door: spot.door });
  // The other face we see: right of the front when the door faces left, left of it otherwise.
  const c = corners(tower);
  const side =
    face.a.x === c.left.x && face.a.y === c.left.y
      ? { a: c.bottom, b: c.right, out: face.out }
      : { a: c.left, b: c.bottom, out: face.out };
  windows(ctx, face, rise, rise + TOWER.tower, time, [0.18, 0.82]);
  windows(ctx, side, rise, rise + TOWER.tower, time, [0.3, 0.7]);
  neonLetters(ctx, word, face, rise + 12, rise + TOWER.tower - 8, time, burstAge(play, time));
  const far = side.b === c.right ? 'right' : 'left';
  chimney(ctx, corners(hall)[far], c[far], rise, time);
  // Lights round the top, then the snow globe in the middle of the roof over it all.
  const top = rise + TOWER.tower;
  for (let k = 0; k <= 6; k++) {
    const at = onFace(face, k / 6, top - 3);
    bulb(ctx, at.x, at.y, colors.lantern, twinkle(time, at.x + at.y));
  }
  const roof = roofOf(spot);
  drawSnowGlobe(ctx, roof.x, roof.y, time, close, play);
  return standing(spot, top + STANDS);
}
