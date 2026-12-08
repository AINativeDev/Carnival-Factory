import { describe, expect, it } from 'vitest';
import { Gradients } from './kept-gradients';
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

  it('reads back the last setting a canvas kept, ignoring one it would ignore', () => {
    const read: unknown[] = [];
    const calls = liveDrawingOf((ctx) => {
      ctx.globalAlpha = 2;
      ctx.globalAlpha *= 0.25;
      ctx.lineWidth = 0;
      ctx.fillStyle = 'nonsense';
      read.push(ctx.lineWidth, ctx.fillStyle);
    });
    expect(read).toEqual([1, '#000000']);
    expect(calls).toEqual([
      ['=globalAlpha', 2],
      ['=globalAlpha', 0.25],
      ['=lineWidth', 0],
      ['=fillStyle', 'nonsense'],
    ]);
  });

  it('answers getTransform with the transform the drawing made, and brings it back with restore', () => {
    const read: unknown[] = [];
    const calls = liveDrawingOf((ctx) => {
      ctx.save();
      ctx.translate(2, 3);
      ctx.scale(2, 4);
      ctx.rotate(Math.PI / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.transform(1, 0, 0, 1, 1, 1);
      read.push(ctx.getTransform());
      ctx.restore();
      read.push(ctx.getTransform());
      ctx.setTransform(1, 2, 3, 4, 5, 6);
      read.push(ctx.getTransform());
      ctx.resetTransform();
      read.push(ctx.getTransform());
    });
    expect(read).toEqual([
      { a: 2, b: 0, c: 0, d: 4, e: 4, f: 7 },
      { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
      { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 },
      { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
    ]);
    expect(calls.map(([name]) => name)).toEqual([
      'save',
      'translate',
      'scale',
      'rotate',
      'rotate',
      'transform',
      'getTransform',
      'restore',
      'getTransform',
      'setTransform',
      'getTransform',
      'resetTransform',
      'getTransform',
    ]);
    expect(calls[9]).toEqual(['setTransform', 1, 2, 3, 4, 5, 6]);
  });

  it('turns the transform as a canvas does', () => {
    const read: unknown[] = [];
    liveDrawingOf((ctx) => {
      ctx.rotate(Math.PI / 2);
      const { a, b, c, d } = ctx.getTransform();
      read.push([a, b, c, d].map(Math.round));
    });
    expect(read).toEqual([[0, 1, -1, 0]]);
  });

  it('makes a gradient kept from an earlier frame again, where it was made, with its stops', () => {
    const gradients = new Gradients();
    let glow: CanvasGradient | undefined;
    const draw = (ctx: CanvasRenderingContext2D) => {
      if (!glow) {
        ctx.translate(5, 0);
        glow = ctx.createLinearGradient(0, 0, 4, 0);
        glow.addColorStop(0, '#ffffff');
        ctx.resetTransform();
      }
      ctx.fillStyle = glow;
      ctx.strokeStyle = glow;
      ctx.fill();
    };
    const read: unknown[] = [];
    liveDrawingOf(draw, gradients);
    const calls = liveDrawingOf((ctx) => {
      draw(ctx);
      glow?.addColorStop(1, '#000000');
      read.push(ctx.fillStyle === glow);
    }, gradients);
    expect(read).toEqual([true]);
    expect(calls).toEqual([
      ['save'],
      ['setTransform', 1, 0, 0, 1, 5, 0],
      ['createLinearGradient', 0, 0, 4, 0],
      ['gradient-0.addColorStop', 0, '#ffffff'],
      ['restore'],
      ['=fillStyle', 'gradient-0'],
      ['=strokeStyle', 'gradient-0'],
      ['fill'],
      ['gradient-0.addColorStop', 1, '#000000'],
    ]);
  });
});
