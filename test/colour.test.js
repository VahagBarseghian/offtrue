import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { contrast, over, hex, textContrast, fill } from '../src/colour.js';
import { readPng } from '../src/png.js';

test('contrast agrees with the figures that WCAG gives', () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21);
  assert.ok(Math.abs(contrast([118, 118, 118], [255, 255, 255]) - 4.54) < 0.01); // #767676, the lightest grey that passes on white
  assert.deepEqual(over([0, 0, 0, 0.5], [255, 255, 255]), [127.5, 127.5, 127.5]);
  assert.equal(hex([16, 20, 22]), '#101416');
});

/* A PNG written with each of the five filters in turn, to be read back. */
function png(width, height, colour, n) {
  const row = width * n, raw = [], at = (x, y) => (x < 0 || y < 0 ? 0 : colour((x / n) | 0, y)[x % n]);
  for (let y = 0; y < height; y++) {
    const f = y % 5; raw.push(f);
    for (let i = 0; i < row; i++) {
      const a = at(i - n, y), b = at(i, y - 1), c = i < n ? 0 : at(i - n, y - 1), q = a + b - c, [da, db, dc] = [a, b, c].map((v) => Math.abs(q - v));
      raw.push((at(i, y) - [0, a, b, (a + b) >> 1, da <= db && da <= dc ? a : db <= dc ? b : c][f]) & 255);
    }
  }
  const part = (name, body) => { const h = Buffer.alloc(8); h.writeUInt32BE(body.length); h.write(name, 4, 'latin1'); return Buffer.concat([h, body, Buffer.alloc(4)]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = n === 4 ? 6 : 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(Buffer.from(raw))), part('IEND', Buffer.alloc(0))]);
}
test('pictures are read to the pixel, whatever their filter', () => {
  for (const n of [3, 4]) {
    const colour = (x, y) => [(x * 37 + y * 11) & 255, (x * 5 + y * 91) & 255, (x * y * 3) & 255, 255], p = readPng(png(23, 17, colour, n));
    for (let y = 0; y < 17; y++) for (let x = 0; x < 23; x++) assert.deepEqual(p.at(x, y), colour(x, y).slice(0, 3));
  }
});
test('text over an uneven ground is judged where it reads worst', () => {
  const half = readPng(png(100, 20, (x) => (x < 50 ? [255, 255, 255] : [60, 60, 60]), 3)), r = textContrast(half, [0, 0, 0, 1], [{ x: 0, y: 0, w: 100, h: 20 }]);
  assert.ok(r.ratio < 2);
  assert.ok(fill(readPng(png(60, 60, (x, y) => (x > 9 && x < 50 && y > 9 && y < 50 ? [16, 20, 22] : [255, 244, 226]), 3)), { x: 10, y: 10, w: 40, h: 40 }) > 10);
});
