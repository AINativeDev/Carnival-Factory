import { describe, expect, it } from 'vitest';
import { drawingOf } from '../../src/test-support/recording-canvas';
import { bytesOf, Frame } from './frame';
import { drawText, fontSize, textWidth } from './lettering';
import { replay } from './replay';

/** A frame's pixels as text: # opaque, + partly covered, . empty. */
const pictureOf = (frame: Frame) => {
  const bytes = bytesOf(frame);
  return Array.from({ length: frame.height }, (_, y) =>
    Array.from({ length: frame.width }, (_, x) => {
      const alpha = bytes[(y * frame.width + x) * 4 + 3] ?? 0;
      return alpha === 255 ? '#' : alpha === 0 ? '.' : '+';
    }).join(''),
  );
};

describe('fontSize', () => {
  it("reads a font's size in pixels, or a canvas's ten by default", () => {
    expect(fontSize('bold 18px Georgia')).toBe(18);
    expect(fontSize('italic 12.5px serif')).toBe(12.5);
    expect(fontSize('12.25px serif')).toBe(12.25);
    expect(fontSize('large serif')).toBe(10);
  });
});

describe('textWidth', () => {
  it('widens with the letters and the font size, as the blocks are drawn', () => {
    expect(textWidth('abcd', '20px serif')).toBe(44);
    expect(textWidth('ab', '10px serif')).toBe(11);
    expect(textWidth('', '10px serif')).toBe(0);
  });
});

describe('drawText', () => {
  /** Where text set with an alignment and a baseline stands. */
  const textAt = (align: string, baseline: string) => {
    const frame = new Frame(20, 20);
    frame.state.font = '10px sans-serif';
    frame.state.textAlign = align;
    frame.state.textBaseline = baseline;
    drawText(frame, 'a b', 10, 10, { maxWidth: Infinity });
    return pictureOf(frame);
  };

  it('draws a block for each letter, about a capital tall, and none for a space', () => {
    const rows = textAt('left', 'alphabetic');
    expect(rows.slice(2, 11)).toEqual([
      '.'.repeat(20),
      ...Array<string>(7).fill('..........+###+.....'),
      '.'.repeat(20),
    ]);
  });

  it('stands centred, to the right or at the end, and hangs from the top or the middle', () => {
    const centred = '..+###+......+###+..';
    expect(textAt('center', 'top').slice(9, 18)).toEqual([
      '.'.repeat(20),
      ...Array<string>(7).fill(centred),
      '.'.repeat(20),
    ]);
    expect(textAt('right', 'hanging')[10]).toBe('.....####+..........');
    expect(textAt('end', 'top')[10]).toBe(textAt('right', 'top')[10]);
    const middle = textAt('start', 'middle');
    expect(middle.slice(5, 8)).toEqual([
      '.'.repeat(20),
      '..........+++++.....',
      '..........+###+.....',
    ]);
    expect(middle.slice(12, 15)).toEqual([
      '..........+###+.....',
      '..........+++++.....',
      '.'.repeat(20),
    ]);
  });

  it('is played from fillText at the font set', () => {
    const frame = new Frame(20, 20);
    replay(
      drawingOf((ctx) => {
        ctx.font = '20px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('x', 10, 10);
      }),
      frame,
    );
    const rows = pictureOf(frame);
    expect(rows[2]).toBe('.'.repeat(20));
    expect(rows[3]).toBe('.....+########+.....');
    expect(rows[16]).toBe(rows[3]);
    expect(rows[17]).toBe('.'.repeat(20));
  });

  it('squeezes text wider than its maxWidth into it, aligned by the width it is drawn at', () => {
    const squeezed = (maxWidth?: number) => {
      const frame = new Frame(40, 10);
      replay(
        drawingOf((ctx) => {
          ctx.font = '20px serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          if (maxWidth === undefined) ctx.fillText('xx', 40, 0);
          else ctx.fillText('xx', 40, 0, maxWidth);
        }),
        frame,
      );
      return pictureOf(frame)[5];
    };
    expect(squeezed()).toBe(`${'.'.repeat(19)}########+..########+.`);
    expect(squeezed(22)).toBe(squeezed());
    expect(squeezed(11)).toBe(`${'.'.repeat(29)}+###+.####+`);
    expect(squeezed(0)).toBe('.'.repeat(40));
  });
});

describe('replay of what a recording cannot hold', () => {
  it('reads a missing number as nought, and keeps its paint for one that is not text', () => {
    const frame = new Frame(4, 1);
    replay(
      [
        ['=fillStyle', '#ff0000'],
        ['=fillStyle', 5],
        ['translate', 'two', 0],
        ['fillRect', 0, 0, 1, 1],
      ],
      frame,
    );
    expect([...bytesOf(frame).subarray(0, 8)]).toEqual([255, 0, 0, 255, 0, 0, 0, 0]);
  });
});
