import { describe, expect, it } from 'vitest';
import { drawingOf } from '../../src/test-support/recording-canvas';
import { bytesOf, Frame } from './frame';
import { replay } from './replay';

/** Plays a drawing onto a frame and gives its pixels as text: # opaque, + partly covered, . empty. */
function framed(size: number, draw: (ctx: CanvasRenderingContext2D) => void): string[] {
  const frame = new Frame(size, size);
  replay(drawingOf(draw), frame);
  return pictureOf(frame);
}

const pictureOf = (frame: Frame) => {
  const bytes = bytesOf(frame);
  return Array.from({ length: frame.height }, (_, y) =>
    Array.from({ length: frame.width }, (_, x) => {
      const alpha = bytes[(y * frame.width + x) * 4 + 3] ?? 0;
      return alpha === 255 ? '#' : alpha === 0 ? '.' : '+';
    }).join(''),
  );
};

/** The red, green, blue and alpha of one pixel of a drawing. */
function colourOfPixel(
  size: number,
  x: number,
  y: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const frame = new Frame(size, size);
  replay(drawingOf(draw), frame);
  const at = (y * size + x) * 4;
  return [...bytesOf(frame).subarray(at, at + 4)];
}

describe('replay', () => {
  it('fills rectangles in the colour set, under translate and scale', () => {
    expect(
      colourOfPixel(4, 3, 3, (ctx) => {
        ctx.fillStyle = '#ff0000';
        ctx.translate(2, 2);
        ctx.scale(2, 2);
        ctx.fillRect(0, 0, 1, 1);
      }),
    ).toEqual([255, 0, 0, 255]);
  });

  it('keeps the paint it had for a colour it cannot read, and draws nothing with a pattern', () => {
    expect(
      colourOfPixel(2, 0, 0, (ctx) => {
        ctx.fillStyle = '#00ff00';
        ctx.fillStyle = 'chartreuse';
        ctx.strokeStyle = 'nonsense';
        ctx.fillRect(0, 0, 2, 2);
      }),
    ).toEqual([0, 255, 0, 255]);
    expect(
      colourOfPixel(2, 0, 0, (ctx) => {
        ctx.fillStyle = ctx.createPattern({} as CanvasImageSource, 'repeat') ?? '';
        ctx.fillStyle = ctx.createLinearGradient(0, 0, 2, 0);
        ctx.fillRect(0, 0, 2, 2);
      }),
    ).toEqual([0, 0, 0, 0]);
  });

  it('paints linear and radial gradients by the stops added to each', () => {
    const pixels = (x: number) =>
      colourOfPixel(4, x, 0, (ctx) => {
        const line = ctx.createLinearGradient(0, 0, 4, 0);
        line.addColorStop(0, '#000000');
        line.addColorStop(1, '#ff0000');
        line.addColorStop(0.5, 42 as unknown as string);
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 4);
        glow.addColorStop(0, '#ffffff');
        ctx.fillStyle = line;
        ctx.fillRect(0, 0, 4, 1);
        ctx.fillStyle = glow;
        ctx.fillRect(0, 2, 4, 2);
      })[0];
    expect([0, 1, 2, 3].map(pixels)).toEqual([32, 96, 159, 223]);
  });

  it('builds paths of lines, arcs, ellipses, curves and rounded corners, and fills or strokes them', () => {
    expect(
      framed(8, (ctx) => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(2, 0);
        ctx.lineTo(2, 2);
        ctx.closePath();
        ctx.rect(6, 0, 2, 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(1, 5, 1, 0, Math.PI * 2);
        ctx.ellipse(5, 5, 1, 1, 0, 0, Math.PI * 2);
        ctx.fill('evenodd');
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'white';
        ctx.beginPath();
        ctx.moveTo(3, 7);
        ctx.quadraticCurveTo(4, 7, 5, 7);
        ctx.bezierCurveTo(5, 7, 6, 7, 7, 7);
        ctx.stroke();
      }),
    ).toEqual([
      '+#....##',
      '.+....##',
      '........',
      '........',
      '++..++..',
      '++..++..',
      '...####.',
      '...####.',
    ]);
  });

  it('rounds corners with arcTo and roundRect, and strokes a rectangle without touching the path', () => {
    expect(
      framed(6, (ctx) => {
        ctx.beginPath();
        ctx.roundRect(0, 0, 6, 2, 1);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.arcTo(6, 3, 6, 6, 0);
        ctx.lineTo(6, 6);
        ctx.lineTo(0, 6);
        ctx.strokeRect(0.5, 0.5, 1, 1);
        ctx.fill();
      }),
    ).toEqual(['#####+', '#####+', '......', '######', '######', '######']);
  });

  it('rotates, transforms, sets and resets the transform', () => {
    const at = (draw: (ctx: CanvasRenderingContext2D) => void) => framed(4, draw);
    expect(
      at((ctx) => {
        ctx.translate(4, 0);
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(0, 0, 1, 1);
      })[0],
    ).toBe('...#');
    expect(
      at((ctx) => {
        ctx.transform(1, 0, 0, 1, 1, 2);
        ctx.fillRect(0, 0, 1, 1);
        ctx.setTransform(1, 0, 0, 1, 3, 3);
        ctx.fillRect(0, 0, 1, 1);
        ctx.resetTransform();
        ctx.fillRect(0, 0, 1, 1);
      }),
    ).toEqual(['#...', '....', '.#..', '...#']);
  });

  it('saves and restores, clips, clears and keeps to the alpha it is given', () => {
    expect(
      framed(4, (ctx) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 2, 4);
        ctx.clip();
        ctx.fillRect(0, 0, 4, 1);
        ctx.restore();
        ctx.fillRect(0, 1, 4, 1);
        ctx.clearRect(0, 1, 1, 1);
        ctx.globalAlpha = 2;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(0, 2, 4, 1);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.rect(0, 0, 4, 4);
        ctx.rect(1, 3, 2, 1);
        ctx.clip('evenodd');
        ctx.fillRect(0, 3, 4, 1);
      }),
    ).toEqual(['##..', '.###', '++++', '#..#']);
  });

  it('keeps the line settings it can draw, and skips what it cannot', () => {
    const lines = framed(6, (ctx) => {
      ctx.lineWidth = 0;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineCap = 'wavy' as CanvasLineCap;
      ctx.shadowBlur = 4;
      ctx.drawImage({} as CanvasImageSource, 0, 0);
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.lineTo(4, 3);
      ctx.stroke();
    });
    expect(lines[3]).toBe('.+##+.');
    expect(lines[1]).toBe('......');
  });
});
