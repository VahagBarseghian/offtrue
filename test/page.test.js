/* The whole way, with a real browser. Skipped when none is installed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { clean, findBrowser } from '../src/browser.js';
import { check } from '../src/check.js';

const skip = !findBrowser() && 'no browser is installed', root = fileURLToPath(new URL('..', import.meta.url));
const run = (...args) => spawnSync(process.execPath, ['bin/offtrue.js', ...args], { cwd: root, encoding: 'utf8', timeout: 180000 });

test('the page with mistakes: each one is found, in the two languages', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-'));
  try {
    const r = run('examples/reading-room/index.html', '--out', out, '--json', '--lang', 'fr');
    assert.equal(r.status, 1, r.stderr);
    const { screens: [wide, phone] } = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8')).pages[0], keys = (s) => s.problems.map((p) => `${p.check}.${p.key}`);
    // The page asks for three typefaces. A machine that has fewer draws it with fewer, and that is what is counted.
    assert.equal(keys(wide).includes('type.families'), wide.facts.families.length > 2, String(wide.facts.families));
    for (const k of ['contrast.low', 'type.twins', 'type.tiny', 'lines.long', 'headings.many', 'alignment.astray', 'blanks.odd', 'blanks.heading', 'action.outline', 'targets.small', 'images.mute', 'images.filename']) assert.ok(keys(wide).includes(k), k);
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
const small = { sizes: [{ width: 800, height: 600 }], wait: 0, pictures: false };
const html = (body, head = '') => `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>A page</title>${head}<style>body{color:#111;background:#fff}</style><h1>A page</h1>${body}</html>`;

test('a page in a folder with spaces and accents: what it needs is found, what is hidden stays hidden, and what is missing is said', { skip }, async () => {
  const home = mkdtempSync(join(tmpdir(), 'offtrue été ')), site = join(home, '.sortie 100%', 'pagé');
  try {
    mkdirSync(site, { recursive: true }); writeFileSync(join(site, '.env'), 'KEY=1'); writeFileSync(join(site, 'é #1.css'), 'h1{font-size:51px}');
    writeFileSync(join(site, 'à lire.html'), html('<img src="no%20such.jpg" alt="Nothing"><script>onload=async()=>{document.title=(await fetch(".env")).status}</script>', '<link rel="stylesheet" href="%C3%A9%20%231.css">'));
    const { pages: [p] } = await check(join(site, 'à lire.html'), small);
    assert.equal(p.address, 'à lire.html'); assert.ok(p.screens[0].facts.sizes.includes(51)); assert.equal(p.title, '404');
    assert.deepEqual(p.screens[0].missing.sort(), ['/.env', '/no such.jpg']);
    await assert.rejects(check(site, small), /holds no index\.html/);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test('a page that asks, moves away, never answers, or is not a page', { skip, timeout: 120000 }, async () => {
  const server = createServer((q, a) => {
    const say = (body, type = 'text/html') => a.writeHead(200, { 'content-type': type }).end(body);
    if (q.url === '/asks') say(html('<p>\x1b[31mRed</p><button style="border:1px solid;padding:20px">\x1b]0;Owned</button><script>alert("Hello");confirm("Sure?")</script>'));
    else if (q.url === '/moves') say(html('<p>Soon</p><script>setInterval(()=>window.__offtrue&&(location.href="/asks"),20)</script>')); else if (q.url === '/data') say('{}', 'application/json'); else if (q.url !== '/never') a.writeHead(q.url === '/gone' ? 410 : 404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const at = `127.0.0.1:${server.address().port}`;
  try {
    const asks = (await check(`${at}/asks`, small)).pages[0].screens[0];
    assert.deepEqual(asks.facts.action.labels, [']0;Owned']); assert.doesNotMatch(JSON.stringify(asks), /\\u001b/);
    await assert.rejects(check(`${at}/moves`, small), /went to another page/);
    await assert.rejects(check(`${at}/data`, small), /is not a page: it is application\/json/); await assert.rejects(check(`${at}/gone`, small), /answered 410/);
    await assert.rejects(check(`${at}/never`, { ...small, patience: 700 }), /did not answer within 2 seconds/);
    await assert.rejects(check(`${at}/asks`, { ...small, ignore: ['.fine', 'p['] }), /ignore: "p\[" is not a selector/);
  } finally { server.close(); server.closeAllConnections(); }
});
/* The limits are wide: the letters, and so their width, depend on the fonts of the computer. */
test('lines are counted in every script: from right to left, without spaces, with raised figures, and in columns', { skip }, async () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'scripts.html'), p = (lang, text, times, style = 'width:400px') => `<p lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="line-height:1.6;${style}">${text.repeat(times)}</p>`;
  try {
    writeFileSync(file, html(p('zh', '本域名供文档示例使用，无需事先获得许可。', 12, 'width:480px') + p('ar', 'هذا النطاق مخصص للاستخدام في أمثلة التوثيق دون الحاجة إلى إذن. ', 7) + p('th', 'โดเมนนี้มีไว้สำหรับใช้ในตัวอย่างเอกสารโดยไม่ต้องขออนุญาต', 9) + p('en', 'A line may hold a raised figure<sup>2</sup> or a lowered one<sub>3</sub>. ', 9) + p('en', 'Words that run from the foot of one column to the head of the next. ', 14, 'width:760px;columns:2;column-gap:24px')));
    const { screens: [s] } = (await check(file, small)).pages[0];
    assert.deepEqual(s.problems.filter((q) => q.key === 'short'), []); assert.ok(s.facts.lines.from >= 40 && s.facts.lines.to <= 160, JSON.stringify(s.facts.lines));
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('when it is stopped in the middle, the browser closes and its profile is deleted', { skip }, async () => {
  const profiles = () => readdirSync(tmpdir()).filter((f) => /^offtrue-[A-Za-z\d]{6}$/.test(f)), before = profiles(), halt = new AbortController();
  setTimeout(() => halt.abort(), 2500);
  await assert.rejects(check('demo/index.html', { ...small, wait: 60000, signal: halt.signal }));
  assert.deepEqual(profiles().filter((f) => !before.includes(f)), []);
});
test('a profile that the browser still holds is tried again, and named if it stays', async () => {
  let n = 0; await clean('x', { pause: 1, remove: () => { if (++n < 20) throw new Error('busy'); } }); assert.equal(n, 20);
  const said = once(process, 'warning'); await clean('/tmp/x', { tries: 2, pause: 1, remove: () => { throw new Error('busy'); } }); assert.match((await said)[0].message, /\/tmp\/x could not be deleted/);
});
test('a second report leaves none of the pictures of the first', { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'page.html');
  try {
    writeFileSync(file, html('<p style="color:#bbb">Pale words.</p>')); writeFileSync(join(out, '800x600-2.jpg'), 'mine');
    assert.equal(run(file, '--out', out, '--at', '800x600,800x600', '--wait', '0').status, 1); assert.ok(existsSync(join(out, '800x600.jpg')));
    writeFileSync(file, html('<p>Dark words.</p>')); assert.equal(run(file, '--out', out, '--at', '800x600', '--wait', '0').status, 0);
    assert.deepEqual(readdirSync(out).sort(), ['800x600-2.jpg', 'page.html', 'report.md']);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('the command explains itself when something is wrong, before it opens a browser', () => {
  assert.equal(run('--help').status, 0);
  const page = 'demo/index.html';
  for (const [args, m] of [[[page, '--at', 'big'], /not a screen/], [[page, '--lang', 'xx'], /--lang/], [[page, '--fail-on', 'x'], /--fail-on/], [['--nonsense'], /nonsense/], [[page, '--wait', 'abc'], /--wait/], [[page, '--out', 'README.md'], /is a file/], [[page, '--config', 'none.json'], /cannot be read/], [['demo/indx.html'], /no page at demo\/indx\.html/], [[page, '--browser', 'nowhere'], /no browser at/]]) {
    const r = run(...args); assert.equal(r.status, 2, args.join(' ')); assert.match(r.stderr, /^offtrue: /); assert.match(r.stderr, m);
  }
  const out = mkdtempSync(join(tmpdir(), 'offtrue-test-')), file = join(out, 'offtrue.json');
  try {
    for (const [text, m] of [['{', /cannot be read/], ['null', /an object/], ['[]', /an object/], ['{"at":["390x844"]}', /"at" is written like/], ['{"ignore":".advert"}', /"ignore" is written like/], ['{"off":["weigth"]}', /"weigth" is unknown/], ['{"off":["type.twin"]}', /"type\.twin" is unknown; there are type\.families/], ['{"limits":{"sizes":"6"}}', /"sizes" is a number/], ['{"limits":[6]}', /"limits" is written like/], ['{"limit":{}}', /"limit" is unknown/]]) {
      writeFileSync(file, text); const r = run(page, '--config', file); assert.equal(r.status, 2, text); assert.match(r.stderr, m);
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
