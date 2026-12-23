/* Reads the pictures that the browser sends: PNG, 8 bits a channel, not interlaced. */
import { inflateSync } from 'node:zlib';

export function readPng(data) {
  if (data.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  const parts = []; let width, height, type;
  for (let p = 8; p < data.length;) {
    const size = data.readUInt32BE(p), name = data.toString('latin1', p + 4, p + 8), body = data.subarray(p + 8, p + 8 + size);
    if (name === 'IHDR') {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4); type = body[9];
      if (body[8] !== 8 || (type !== 2 && type !== 6) || body[12]) throw new Error('this kind of PNG is not read here');
    } else if (name === 'IDAT') parts.push(body);
    p += size + 12;
  }
  const n = type === 6 ? 4 : 3, row = width * n, raw = inflateSync(Buffer.concat(parts)), out = new Uint8Array(row * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (row + 1)], from = y * (row + 1) + 1, to = y * row;
    for (let i = 0; i < row; i++) {
      const a = i >= n ? out[to + i - n] : 0, b = y ? out[to + i - row] : 0, c = i >= n && y ? out[to + i - row - n] : 0;
      let add = 0;
      if (filter === 1) add = a; else if (filter === 2) add = b; else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) { const q = a + b - c, da = Math.abs(q - a), db = Math.abs(q - b), dc = Math.abs(q - c); add = da <= db && da <= dc ? a : db <= dc ? b : c; }
      out[to + i] = raw[from + i] + add;
    }
  }
  return { width, height, at: (x, y) => { const i = (Math.min(height - 1, Math.max(0, y | 0)) * width + Math.min(width - 1, Math.max(0, x | 0))) * n; return [out[i], out[i + 1], out[i + 2]]; } };
}
