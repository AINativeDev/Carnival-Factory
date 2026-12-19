import { describe, expect, it } from 'vitest';
import { drawingOf } from '../../src/test-support/recording-canvas';
import { bytesOf, Frame } from './frame';
import { replay } from './replay';

/** Plays a drawing onto a frame and gives back its bytes. */
function bytesAfter(size: number, draw: (ctx: CanvasRenderingContext2D) => void): Uint8Array {
  const frame = new Frame(size, size);
  replay(drawingOf(draw), frame);
  return bytesOf(frame);
}

/** One pixel's red, green, blue and alpha. */
const pixelOf = (bytes: Uint8Array, size: number, x: number, y: number) => [
  ...bytes.subarray((y * size + x) * 4, (y * size + x) * 4 + 4),
];

/** Each pixel's alpha, row by row. */
const alphas = (bytes: Uint8Array, size: number) =>
  Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => pixelOf(bytes, size, x, y)[3]),
  );

describe('replay of a path', () => {
  it('fills overlapping shapes whole by default, and with a hole under evenodd', () => {
    const fill = (rule?: CanvasFillRule) =>
      alphas(
        bytesAfter(3, (ctx) => {
          ctx.rect(0, 0, 3, 3);
          ctx.rect(1, 1, 1, 1);
          if (rule) ctx.fill(rule);
          else ctx.fill();
        }),
        3,
      )[1];
    expect(fill()).toEqual([255, 255, 255]);
    expect(fill('evenodd')).toEqual([255, 0, 255]);
  });

  it('strokes the closing edge of a closed path, and not of an open one', () => {
    const outline = (close: boolean) =>
      alphas(
        bytesAfter(6, (ctx) => {
          ctx.moveTo(1, 1);
          ctx.lineTo(5, 1);
          ctx.lineTo(5, 5);
          ctx.lineTo(1, 5);
          if (close) ctx.closePath();
          ctx.stroke();
        }),
        6,
      )[3]?.[0];
    expect([outline(true), outline(false)]).toEqual([128, 0]);
  });

  it('turns an arc and an ellipse anticlockwise when asked', () => {
    const turned = (anticlockwise: boolean) =>
      alphas(
        bytesAfter(4, (ctx) => {
          ctx.moveTo(2, 2);
          ctx.arc(2, 2, 2, 0, Math.PI / 2, anticlockwise);
          ctx.moveTo(2, 2);
          ctx.ellipse(2, 2, 2, 2, 0, Math.PI, Math.PI * 1.5, anticlockwise);
          ctx.fill();
        }),
        4,
      );
    expect(turned(false).map((row) => row.map((alpha) => (alpha ? 1 : 0)))).toEqual([
      [1, 1, 0, 0],
      [1, 1, 0, 0],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    expect(turned(true)[0]?.[3]).toBeGreaterThan(0);
  });

  it('follows a quadratic curve through its control', () => {
    const curve = alphas(
      bytesAfter(8, (ctx) => {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(8, 0, 8, 8);
        ctx.lineTo(0, 8);
        ctx.fill();
      }),
      8,
    );
    expect(curve[1]?.[3]).toBe(255);
    expect(curve[0]?.[7]).toBe(0);
  });

  it('strokes a rectangle and leaves the path as it was', () => {
    const lines = alphas(
      bytesAfter(6, (ctx) => {
        ctx.rect(4, 4, 2, 2);
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, 2, 2);
        ctx.fill();
      }),
      6,
    );
    expect(lines[0]).toEqual([255, 255, 255, 255, 0, 0]);
    expect(lines[2]).toEqual([255, 255, 255, 255, 0, 0]);
    expect(lines[5]).toEqual([0, 0, 0, 0, 255, 255]);
  });
});

describe('replay of settings', () => {
  it('strokes in the stroke colour, keeping it for one it cannot read', () => {
    const bytes = bytesAfter(4, (ctx) => {
      ctx.strokeStyle = '#00ff00';
      ctx.strokeStyle = 'nonsense';
      ctx.lineWidth = 2;
      ctx.moveTo(0, 2);
      ctx.lineTo(4, 2);
      ctx.stroke();
    });
    expect(pixelOf(bytes, 4, 1, 1)).toEqual([0, 255, 0, 255]);
  });

  it('keeps the colours it has for a paint it was given as no name or colour', () => {
    const frame = new Frame(1, 1);
    replay(
      [
        ['=fillStyle', '#00ff00'],
        ['=strokeStyle', '#0000ff'],
        ['=fillStyle', {}],
        ['=strokeStyle', {}],
      ],
      frame,
    );
    expect([frame.state.fill, frame.state.stroke]).toEqual([
      [0, 255, 0, 1],
      [0, 0, 255, 1],
    ]);
  });

  it('takes an alpha from nought to one, and ignores anything else', () => {
    const alpha = (...values: unknown[]) =>
      pixelOf(
        bytesAfter(1, (ctx) => {
          ctx.globalAlpha = 0.5;
          for (const value of values) ctx.globalAlpha = value as number;
          ctx.fillRect(0, 0, 1, 1);
        }),
        1,
        0,
        0,
      )[3];
    expect([alpha(2), alpha(-1), alpha('0.2'), alpha(0), alpha(1)]).toEqual([
      128, 128, 128, 0, 255,
    ]);
  });

  it('takes a line width above nought, and ignores anything else', () => {
    const width = (...values: unknown[]) =>
      alphas(
        bytesAfter(6, (ctx) => {
          ctx.lineWidth = 2;
          for (const value of values) ctx.lineWidth = value as number;
          ctx.moveTo(0, 3);
          ctx.lineTo(6, 3);
          ctx.stroke();
        }),
        6,
      ).map((row) => row[0]);
    const two = [0, 0, 255, 255, 0, 0];
    expect([width(0), width(-1), width('4')]).toEqual([two, two, two]);
    expect(width(4)).toEqual([0, 255, 255, 255, 255, 0]);
  });

  it('caps lines as it is told, and only with a cap it knows', () => {
    const ends = (...caps: string[]) =>
      alphas(
        bytesAfter(6, (ctx) => {
          ctx.lineWidth = 2;
          for (const cap of caps) ctx.lineCap = cap as CanvasLineCap;
          ctx.moveTo(2, 3);
          ctx.lineTo(4, 3);
          ctx.stroke();
        }),
        6,
      )[3]?.[1];
    expect([ends('square'), ends('square', 'butt'), ends('round', 'wavy')]).toEqual([255, 0, 199]);
  });

  it('paints a radial gradient out from its centre, and ignores stops on gradients it cannot draw', () => {
    const bytes = bytesAfter(4, (ctx) => {
      ctx.createConicGradient(0, 0, 0).addColorStop(0, '#ffffff');
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 4);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(1, '#000000');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 4, 4);
    });
    expect([0, 1, 2, 3].map((x) => pixelOf(bytes, 4, x, 0)[0])).toEqual([210, 154, 92, 30]);
    expect(pixelOf(bytes, 4, 0, 3)[0]).toBe(30);
  });
});
