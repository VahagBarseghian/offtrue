/* Contrast, as WCAG 2.2 defines it, measured on what is really behind each word. */
const line = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = ([r, g, b]) => 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const over = ([r, g, b, a = 1], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
export const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
export const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))];
const middle = (cs) => [0, 1, 2].map((i) => quantile(cs.map((c) => c[i]), 0.5));

/** The contrast of a text over a picture taken without the text. One reading in ten may be worse than the answer. */
export function textContrast(picture, colour, boxes) {
  const readings = [];
  for (const { x, y, w, h } of boxes) {
    const dx = Math.max(1, w / 40), dy = Math.max(1, h / 8);
    for (let j = y + dy / 2; j < y + h; j += dy) for (let i = x + dx / 2; i < x + w; i += dx) {
      if (i < 0 || j < 0 || i >= picture.width || j >= picture.height) continue;
      const b = picture.at(i, j);
      readings.push([contrast(over(colour, b), b), b]);
    }
  }
  if (!readings.length) return null;
  readings.sort((a, b) => a[0] - b[0]);
  const at = (q) => readings[Math.min(readings.length - 1, Math.floor(q * readings.length))], [ratio, back] = at(0.1);
  return { ratio, back: hex(back), front: hex(over(colour, back)), flat: at(0.9)[0] < ratio * 1.15 }; // the colour named is the one that gave the answer
}
/** The contrast between the inside of a button and what surrounds it. */
export function fill(picture, { x, y, w, h }) {
  const inside = [], outside = [], k = 5;
  for (let i = 0.1; i < 1; i += 0.1) {
    inside.push(picture.at(x + w * i, y + k), picture.at(x + w * i, y + h - k));
    outside.push(picture.at(x + w * i, y - k), picture.at(x + w * i, y + h + k));
  }
  return contrast(middle(inside), middle(outside));
}
