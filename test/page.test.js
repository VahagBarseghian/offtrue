/* The whole way, with a real browser. Skipped when none is installed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findBrowser } from '../src/browser.js';

const skip = !findBrowser() && 'no browser is installed', root = fileURLToPath(new URL('..', import.meta.url));
const run = (...args) => spawnSync(process.execPath, ['bin/offtrue.js', ...args], { cwd: root, encoding: 'utf8', timeout: 180000 });

test('the page with mistakes: each one is found, in the two languages', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-'));
  try {
    const r = run('examples/reading-room/index.html', '--out', out, '--json', '--lang', 'fr');
    assert.equal(r.status, 1, r.stderr);
    const { screens: [wide, phone] } = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages[0], keys = (s) => s.problems.map((p) => `${p.check}.${p.key}`);
    for (const k of ['contrast.low', 'type.families', 'type.twins', 'type.tiny', 'lines.long', 'headings.many', 'alignment.astray', 'blanks.odd', 'blanks.heading', 'action.outline', 'targets.small', 'images.mute', 'images.filename']) assert.ok(keys(wide).includes(k), k);
    assert.ok(keys(phone).includes('frame.overflow'));
    assert.match(readFileSync(join(out, 'report.md'), 'utf8'), /Le bouton principal, «\u00a0Reserve a table\u00a0», n’est qu’un contour/);
    assert.ok(readdirSync(out).filter((f) => /^1440x900.*\.jpg$/.test(f) && readFileSync(join(out, f)).length > 20000).length >= 2);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('the same page put right, and our own demonstration, have nothing to correct', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-'));
  try { const r = run('examples/reading-room/corrected.html', 'demo/index.html', '--fail-on', 'advice', '--out', out, '--no-pictures'); assert.equal(r.status, 0, r.stdout + r.stderr); } finally { rmSync(out, { recursive: true, force: true }); }
});
test('words in a drawing are read by the colour that paints them', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'drawing.html');
  try {
    writeFileSync(file, `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>A drawing</title><body style="color:#111;background:#fff"><h1>A drawing</h1>
<svg viewBox="0 0 400 100" width="800" height="200" style="color:#101416"><rect width="400" height="100" fill="currentColor"/><text x="10" y="30" fill="#FFF4E2">Cream on ink</text><text x="10" y="60" fill="#555">Grey on ink</text></svg></body></html>`);
    run(file, '--out', out, '--json', '--no-pictures', '--at', '1000x700');
    const faint = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages[0].screens[0].problems.filter((p) => p.check === 'contrast').flatMap((p) => p.where);
    assert.deepEqual(faint.map((w) => w.text), ['Grey on ink']);
    assert.ok(Math.abs(faint[0].size - 32) < 0.5, 'the size on the screen, not in the drawing');
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('a small link with an unseen layer is large enough, and one without is not', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'links.html');
  try {
    writeFileSync(file, `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Two links</title><style>body{color:#111;background:#fff}a{display:inline-block;position:relative;line-height:44px;margin:0 60px;color:inherit}.wide::before{content:'';position:absolute;inset-block:0;left:50%;width:44px;transform:translateX(-50%)}</style><h1>Two links</h1><a class="wide" href="#a">A</a><a href="#b">B</a></html>`);
    run(file, '--out', out, '--json', '--no-pictures', '--at', '390x844');
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages[0].screens[0].problems.filter((p) => p.check === 'targets').flatMap((p) => p.where).map((w) => w.text), ['B']);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('words whose ground goes away while the picture is taken are not judged on what is left', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'card.html');
  try {
    writeFileSync(file, `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>A card</title><style>body{color:#fff;background:#3a2a1a}#card{background:#fff4e2;color:#101416;padding:24px}#card.gone{opacity:0}</style><h1>A card</h1><div id="card"><p>These words are on paper.</p></div><script>const p=document.querySelector('p');(function go(){if(getComputedStyle(p).webkitTextFillColor==='rgba(0, 0, 0, 0)')card.className='gone';requestAnimationFrame(go)})()</script></html>`);
    run(file, '--out', out, '--json', '--no-pictures', '--at', '1440x900');
    const [screen] = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages[0].screens;
    assert.deepEqual(screen.problems.filter((p) => p.check === 'contrast'), []);
    assert.equal(screen.facts.contrast.unread, 1);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('the command explains itself when something is missing', () => {
  assert.equal(run('--help').status, 0);
  for (const args of [['a.html', '--at', 'big'], ['a.html', '--lang', 'xx'], ['a.html', '--fail-on', 'x'], ['--nonsense']]) { const r = run(...args); assert.equal(r.status, 2); assert.match(r.stderr, /^offtrue: /); }
});
