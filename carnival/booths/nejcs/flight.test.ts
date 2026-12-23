import { describe, expect, it } from 'vitest';
import { DIPPED, flightAt, FLOWN, PICK_LIFE, POT, RISEN } from './flight';

const FROM = { x: 20, y: 30 };
const TO = { x: 60, y: 64 };

describe("a picked apple's trip through the stand", () => {
  it('leaves the tree bare, flies up and over, and drops into the pot', () => {
    expect(flightAt(FROM, TO, 0)).toMatchObject({ ...FROM, glaze: 0, stick: false });
    const mid = flightAt(FROM, TO, FLOWN / 2);
    expect(mid?.y).toBeLessThan(Math.min(FROM.y, POT.y));
    expect(flightAt(FROM, TO, FLOWN)).toMatchObject({ x: POT.x, y: POT.y, glaze: 0 });
  });

  it('sinks into the cinnamon glaze, and comes out coated on a stick', () => {
    const dipping = flightAt(FROM, TO, (FLOWN + DIPPED) / 2);
    expect(dipping?.y).toBeGreaterThan(POT.y);
    expect(dipping?.stick).toBe(false);
    const rising = flightAt(FROM, TO, (DIPPED + RISEN) / 2);
    expect(rising?.stick).toBe(true);
    expect(rising?.glaze).toBeGreaterThan(0);
    expect(flightAt(FROM, TO, RISEN)?.glaze).toBe(1);
  });

  it('is handed over where it is going, then is gone', () => {
    expect(flightAt(FROM, TO, PICK_LIFE - 1)?.x).toBeCloseTo(TO.x, 0);
    expect(flightAt(FROM, TO, PICK_LIFE - 1)?.y).toBeCloseTo(TO.y, 0);
    expect(flightAt(FROM, TO, PICK_LIFE)).toBeUndefined();
    expect(flightAt(FROM, TO, -1)).toBeUndefined();
  });
});
