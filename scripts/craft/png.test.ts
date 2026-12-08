import { crc32, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { encodePng } from './png';

/** The chunks of a PNG by type, each checked against its checksum. */
function chunksOf(png: Buffer): Map<string, Buffer> {
  const chunks = new Map<string, Buffer>();
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    const body = png.subarray(at + 4, at + 8 + length);
    expect(png.readUInt32BE(at + 8 + length)).toBe(crc32(body));
    chunks.set(body.subarray(0, 4).toString('latin1'), body.subarray(4));
    at += 12 + length;
  }
  return chunks;
}

describe('encodePng', () => {
  const pixels = Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 1, 2, 3, 4]);
  const png = encodePng(2, 2, pixels);

  it('starts with the PNG signature', () => {
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  });

  it('has a header saying its size and eight-bit colour with alpha', () => {
    const header = chunksOf(png).get('IHDR');
    expect(header && [...header]).toEqual([0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0, 0, 0]);
  });

  it('holds every row, each led by the filter byte for none', () => {
    const data = chunksOf(png).get('IDAT') ?? Buffer.alloc(0);
    expect([...inflateSync(data)]).toEqual([0, ...pixels.subarray(0, 8), 0, ...pixels.subarray(8)]);
  });

  it('ends with an empty IEND chunk', () => {
    expect(chunksOf(png).get('IEND')?.length).toBe(0);
    expect([...png.subarray(-12, -4)]).toEqual([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44]);
  });
});
