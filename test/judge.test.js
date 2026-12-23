import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, LIMITS, CHECKS } from '../src/judge.js';
import { LANGUAGES } from '../src/words.js';
import { markdown } from '../src/report.js';
import { address } from '../src/check.js';

const box = (x, y, w, h) => ({ x, y, w, h });
let n = 0;
const el = (o = {}) => ({ id: n++, path: 'main p', text: 'words', box: box(40, 100, 300, 24), ...o });
/* A page with nothing wrong in it. Each test spoils one thing. */
const page = (more = {}) => ({
  title: 'A page', lang: 'en', viewport: 'width=device-width', height: 2000, wide: 0, spill: [], size: { width: 1440, height: 900 },
  contrast: [el({ ratio: 12, front: '#101416', back: '#FFF4E2', size: 17, weight: 400 })], blind: [], drawn: { Helvetica: 'Helvetica' },
  styles: [el({ size: 17, weight: 400, stack: 'Helvetica', chars: 900 }), el({ size: 40, weight: 400, stack: 'Helvetica', chars: 20 })],
  paragraphs: [el({ size: 17, lines: 4, usual: 66, longest: 70, leading: 1.5 })],
  headings: [el({ level: 1, text: 'One' }), el({ level: 2, text: 'Two' })],
  edges: [], gaps: [], heads: [], targets: [], images: [], buttons: [], first: [el({ label: 'Buy', filled: true, border: false, step: 14 })],
  files: [{ url: 'https://a.b/', kind: 'Document', bytes: 9000 }], weight: { first: { bytes: 9000, requests: 1 }, all: { bytes: 9000, requests: 1 } }, ...more,
});
const keys = (m, ...rest) => judge(m, ...rest).problems.map((p) => `${p.check}.${p.key}`);

test('a sound page has no problem', () => assert.deepEqual(keys(page()), []));

test('contrast depends on the size of the text, and one pair of colours is one problem', () => {
  const t = (o) => el({ ratio: 3.4, front: '#888888', back: '#FFFFFF', size: 17, weight: 400, ...o });
  assert.deepEqual(keys(page({ contrast: [t(), t()] })), ['contrast.low']);
  assert.deepEqual(keys(page({ contrast: [t({ size: 26 })] })), []);
  assert.deepEqual(keys(page({ contrast: [t({ size: 19, weight: 700 })] })), []);
});
test('typefaces and sizes', () => {
  const s = (stack, size) => el({ size, weight: 400, stack, chars: 50 });
  assert.deepEqual(keys(page({ styles: [s('A', 17), s('B', 17), s('C', 17)], drawn: {} })), ['type.families']);
  assert.deepEqual(keys(page({ styles: [s('A', 17), s('B', 17), s('C', 17)], drawn: { A: 'Arial', B: 'Arial', C: 'Arial' } })), [], 'what is drawn counts, not what is asked for');
  assert.deepEqual(keys(page({ styles: [s('A', 17), s('A', 16)] })), ['type.twins']);
  assert.deepEqual(keys(page({ styles: [s('A', 10)] })), ['type.tiny']);
  assert.deepEqual(keys(page({ styles: [12, 14, 16, 18, 21, 24, 28, 34, 40].map((z) => s('A', z)) })), ['type.sizes']);
});
test('lines', () => {
  const p = (o) => page({ paragraphs: [el({ size: 17, lines: 6, usual: 66, leading: 1.5, ...o })] });
  assert.deepEqual(keys(p({ usual: 110 })), ['lines.long']);
  assert.deepEqual(keys(p({ usual: 25 })), ['lines.short']);
  assert.deepEqual(keys({ ...p({ usual: 35 }), size: { width: 390, height: 844 } }), [], 'short lines are normal on a phone');
  assert.deepEqual(keys(p({ leading: 1.1 })), ['lines.tight']);
});
test('headings', () => {
  const h = (...l) => page({ headings: l.map((level) => el({ level, text: 'x' })) });
  assert.deepEqual(keys(h(2)), ['headings.none']); assert.deepEqual(keys(h(1, 1)), ['headings.many']); assert.deepEqual(keys(h(1, 3)), ['headings.jump']);
});
test('an edge is astray when it is close to a common one, and not when it is on it or far from it', () => {
  const e = (left, i) => el({ left, top: i * 60 }), at = (x) => page({ edges: [...[40, 40, 40].map(e), e(x, 4)] });
  assert.deepEqual(keys(at(44)), ['alignment.astray']); assert.deepEqual(keys(at(41)), []); assert.deepEqual(keys(at(40)), []); assert.deepEqual(keys(at(60)), []);
  const title = (size) => page({ edges: [...[40, 40, 40].map(e), { ...e(37, 4), size }] }); // a large title moved out by 3 px stands straighter to the eye
  assert.deepEqual(keys(title(75)), []); assert.deepEqual(keys(title(16)), ['alignment.astray']);
});
test('blanks', () => {
  const g = (gap) => el({ gap, pair: 'section p p' });
  assert.deepEqual(keys(page({ gaps: [16, 16, 16, 27].map(g) })), ['blanks.odd']); assert.deepEqual(keys(page({ gaps: [16, 27, 40, 8].map(g) })), []);
});
test('the main action', () => {
  const b = (label, step, border) => el({ label, step, border, filled: step > 1.1 });
  assert.deepEqual(keys(page({ first: [b('Buy', 1, true)] })), ['action.outline']);
  assert.deepEqual(keys(page({ first: [b('Buy', 9, false), b('More', 1, true)] })), []);
  assert.deepEqual(keys(page({ first: [] })), ['action.missing']);
  assert.deepEqual(keys(page({ first: ['a', 'b', 'c'].map((l) => b(l, 9)) })), ['action.rivals']);
  assert.deepEqual(keys(page({ buttons: ['Buy', 'Order'].map((l) => el({ label: l, filled: true, href: 'https://a.b/buy' })) })), ['action.names']);
});
test('a small target is a fault only when another is too near', () => {
  const t = (x, w = 18) => el({ box: box(x, 10, w, 18), inline: false });
  assert.deepEqual(keys(page({ targets: [t(10), t(30)] })), ['targets.small']);
  assert.deepEqual(keys(page({ targets: [t(10), t(90)] })), []);
  assert.deepEqual(keys(page({ targets: [{ ...t(10), inline: true }, { ...t(30), inline: true }] })), []);
});
test('images and weight', () => {
  const i = (o) => el({ src: 'https://a.b/x.jpg', alt: 'A house', natural: [800, 500], shown: [800, 500], ...o }), files = (bytes) => [{ url: 'https://a.b/x.jpg', kind: 'Image', bytes }];
  assert.deepEqual(keys(page({ images: [i({ alt: null })] })), ['images.mute']); assert.deepEqual(keys(page({ images: [i({ alt: '' })] })), []);
  assert.deepEqual(keys(page({ images: [i({ alt: 'IMG_2044.jpg' })] })), ['images.filename']); assert.deepEqual(keys(page({ images: [i({ broken: true })] })), ['images.broken']);
  assert.deepEqual(keys(page({ images: [i({ natural: [4000, 2500], shown: [400, 250] })], files: files(200000) })), ['images.large']);
  const long = { natural: [1920, 1280], shown: [706, 719] }; // cropped to its height, this one is just right for a sharp screen
  assert.deepEqual(keys(page({ images: [i({ ...long, cover: true })], files: files(200000) })), []); assert.deepEqual(keys(page({ images: [i(long)], files: files(200000) })), ['images.large']);
  assert.deepEqual(keys(page({ size: { width: 390, height: 844 }, images: [i({ natural: [1080, 1920], shown: [390, 693] })], files: files(200000) })), [], 'three real pixels in one, on a phone');
  assert.deepEqual(keys(page({ images: [i()], files: files(900000) })), ['images.heavy']);
  assert.deepEqual(keys(page({ weight: { first: { bytes: 1, requests: 1 }, all: { bytes: 9e6, requests: 40 } } })), ['weight.heavy']);
});
test('the frame', () => {
  assert.deepEqual(keys(page({ wide: 30, lang: '', title: '' })), ['frame.overflow', 'frame.lang', 'frame.title']);
  assert.deepEqual(keys(page({ size: { width: 390, height: 844 }, viewport: '' })), ['frame.viewport']);
});
test('limits can be moved, and checks left out', () => {
  const m = page({ paragraphs: [el({ size: 17, lines: 6, usual: 84, leading: 1.5 })], first: [] });
  assert.deepEqual(keys(m), ['lines.long', 'action.missing']); assert.deepEqual(keys(m, { lineMax: 90 }), ['action.missing']); assert.deepEqual(keys(m, LIMITS, ['lines', 'action.missing']), []);
});
test('both languages have the same sentences, and both reports can be written', () => {
  assert.deepEqual(Object.keys(LANGUAGES.en.problems), Object.keys(LANGUAGES.fr.problems));
  assert.deepEqual(Object.keys(LANGUAGES.en.checks), CHECKS); assert.deepEqual(Object.keys(LANGUAGES.fr.checks), CHECKS);
  const spoilt = page({ first: [el({ label: 'Buy', step: 1, border: true })], headings: [], paragraphs: [el({ size: 13, lines: 6, usual: 110, leading: 1.1 })], contrast: [el({ ratio: 2, front: '#AAAAAA', back: '#FFFFFF', size: 17, weight: 400 })] });
  const result = { browser: 'Chrome 1', pages: [{ address: 'https://a.b/', title: 'A page', screens: [{ size: spoilt.size, ...judge(spoilt), pictures: [] }] }] };
  for (const lang of ['en', 'fr']) assert.doesNotMatch(markdown(result, { lang }), /undefined|NaN|\[object/);
});
const report = (m, more = {}, limits) => markdown({ browser: 'Chrome 1', pages: [{ address: 'https://a.b/', title: m.title, screens: [{ size: m.size, ...judge(m, limits), pictures: [], ...more }] }] });
test('the words of a page stay words in the report', () => {
  const text = '![x](https://a.b/spy.png) <img src=x> | **sold** `now`';
  const t = report(page({ title: text, first: [el({ label: text, text, step: 1, border: true })], images: [el({ src: 'https://a.b/a_b_c%0A.jpg', alt: null, natural: [8, 5], shown: [8, 5] })] }));
  assert.doesNotMatch(t, /(^|[^\\])(!?\[x\]|<img|\*\*sold|`now`)/); assert.match(t, /main button, “!\\\[x\\\]\(https/); assert.match(t, /alt attribute: a\\_b\\_c \.jpg/);
  const table = t.split('\n').filter((l) => l.startsWith('|')); for (const l of table) assert.equal(l.match(/(?<!\\)\|/g).length, 3, l);
});
test('the report names the limit that you set, counts in the singular, and says what did not load', () => {
  const m = page({ size: { width: 390, height: 844 }, targets: [el({ box: box(10, 10, 30, 30), inline: false })], headings: [el({ level: 1, text: 'One' })] });
  assert.match(report(m), /1 target, none too small, 1 under 44 px/); assert.match(report(m, {}, { targetPhone: 32 }), /1 under 32 px/);
  assert.match(report(m), /\| 1 text; .*\n/); assert.match(report(m), /1 H1, 1 heading \|/); assert.match(report(m), /kB in 1 request,/);
  assert.match(report(m, { missing: ['/css/a.css'] }), /1 file did not load: `\/css\/a\.css`\. The page was measured without it\./);
});
test('an address is completed as you meant it, and a mistyped file is not taken for one', () => {
  for (const [a, b] of [['example.com', 'https://example.com'], ['example.com/a.html', 'https://example.com/a.html'], ['www.été.fr', 'https://www.été.fr'], ['localhost:3000/a', 'http://localhost:3000/a'], ['192.168.1.4:8080', 'http://192.168.1.4:8080'], ['http://a.b', 'http://a.b'], ['file:///a.html', 'file:///a.html']]) assert.equal(address(a), b);
  for (const a of ['dist/indx.html', 'indx.html', '../a.html', './a', 'C:\\site\\a.html', 'dist', '/tmp/a.html', 'javascript:alert(1)', '']) assert.throws(() => address(a), /there is no page at/, a);
});
