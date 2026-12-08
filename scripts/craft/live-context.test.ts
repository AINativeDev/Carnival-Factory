import { describe, expect, it } from 'vitest';
import { liveDrawingOf } from './live-context';

describe('liveDrawingOf', () => {
  it("reads a canvas's settings back from its defaults, as a browser's canvas does", () => {
    const read: unknown[] = [];
    liveDrawingOf((ctx) => {
      read.push(ctx.globalAlpha, ctx.lineWidth, ctx.font, ctx.textAlign, ctx.fillStyle);
    });
    expect(read).toEqual([1, 1, '10px sans-serif', 'start', '#000000']);
  });

  it('records what a drawing does with what it reads, so a share of the alpha is a number', () => {
    const calls = liveDrawingOf((ctx) => {
      ctx.globalAlpha = 0.5;
      ctx.globalAlpha *= 0.6;
      ctx.fillRect(0, 0, 1, 1);
    });
    expect(calls).toEqual([
      ['=globalAlpha', 0.5],
      ['=globalAlpha', 0.3],
      ['fillRect', 0, 0, 1, 1],
    ]);
  });

  it('brings the settings back with restore, and keeps them with nothing saved', () => {
    const read: unknown[] = [];
    const calls = liveDrawingOf((ctx) => {
      ctx.save();
      ctx.globalAlpha = 0.25;
      read.push(ctx.globalAlpha);
      ctx.restore();
      read.push(ctx.globalAlpha);
      ctx.lineWidth = 3;
      ctx.restore();
      read.push(ctx.lineWidth);
    });
    expect(read).toEqual([0.25, 1, 3]);
    expect(calls.map(([name]) => name)).toEqual([
      'save',
      '=globalAlpha',
      'restore',
      '=lineWidth',
      'restore',
    ]);
  });

  it('measures text by its font, as it is drawn, and records the measuring', () => {
    const widths: number[] = [];
    const calls = liveDrawingOf((ctx) => {
      widths.push(ctx.measureText('ab').width);
      ctx.font = 'bold 20px serif';
      widths.push(ctx.measureText('ab').width);
    });
    expect(widths).toEqual([11, 22]);
    expect(calls[0]).toEqual(['measureText', 'ab']);
  });

  it('passes every other call to the recorder, with its answer', () => {
    const calls = liveDrawingOf((ctx) => {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 4);
      glow.addColorStop(0, '#ffffff');
      ctx.fillStyle = glow;
      ctx.fill();
    });
    expect(calls).toEqual([
      ['createRadialGradient', 0, 0, 0, 0, 0, 4],
      ['gradient-0.addColorStop', 0, '#ffffff'],
      ['=fillStyle', 'gradient-0'],
      ['fill'],
    ]);
  });
});
