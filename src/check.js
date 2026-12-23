/* Opens the page at each size, reads it from top to bottom, and hands the measures to judge.js. */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { openBrowser } from './browser.js';
import { install } from './measure.js';
import { readPng } from './png.js';
import { textContrast, fill } from './colour.js';
import { judge, readable, LIMITS } from './judge.js';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
/* A page on this computer is served to the browser, because modules do not load from a bare file. */
const inside = (folder, f) => { const r = relative(folder, f); return r.split(/[\\/]/)[0] !== '..' && !isAbsolute(r); };
async function serve(path) {
  const full = resolve(path), folder = statSync(full).isDirectory(), root = folder ? full : inside(process.cwd(), full) ? process.cwd() : dirname(full);
  if (folder && !existsSync(join(full, 'index.html'))) throw new Error(`${path} holds no index.html; name the page`);
  const way = relative(root, full).split(/[\\/]/);
  const server = createServer((q, a) => {
    try {
      let f = resolve(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
      if (!inside(root, f) || relative(root, f).split(/[\\/]/).some((s) => /^\.(?!well-known$)/.test(s) && !way.includes(s))) throw 0; // nothing above the folder, and no hidden file: the scripts of the page could read it
      if (statSync(f).isDirectory()) f = join(f, 'index.html');
      const body = readFileSync(f);
      a.writeHead(200, { 'content-type': (TYPES[extname(f).toLowerCase()] ?? 'application/octet-stream') + (/\.(html|css|m?js|svg)$/i.test(f) ? '; charset=utf-8' : ''), 'content-length': body.length }).end(body);
    } catch { a.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const at = folder ? '' : relative(root, full).replace(/\\/g, '/');
  return { url: `http://127.0.0.1:${server.address().port}/${at.split('/').map(encodeURIComponent).join('/')}`, name: folder ? basename(full) + '/' : at, close: () => { server.close(); server.closeAllConnections(); } };
}
/** What someone typed, as an address. A page on this computer is found before this. */
export function address(a) {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(a)) return a;
  const host = a.split(/[/?#]/)[0], here = /^(localhost|\d+(\.\d+){3}|\[[\d:a-f]+\])(:\d+)?$/i.test(host);
  if (!here && !/^[\p{L}\d-]+(\.[\p{L}\d-]+)+(:\d+)?$/u.test(host) || /^[^/]+\.(x?html?|svg|php)$/i.test(a)) throw new Error(`there is no page at ${a}, and it is not an address`);
  return `${here ? 'http' : 'https'}://${a}`; // a server on your own desk rarely has a certificate
}

const settle = () => new Promise((r) => { const go = () => requestAnimationFrame(() => requestAnimationFrame(r)); if (document.fonts?.status === 'loading') document.fonts.ready.then(go); else go(); });
/* Entrances are brought to their end; endless movements are held where they are. */
const still = () => { for (const a of document.getAnimations()) { if (a.timeline !== document.timeline) continue; try { if (a.effect.getComputedTiming().endTime === Infinity) a.pause(); else a.finish(); } catch { a.pause(); } } };

async function read(browser, url, size, o) {
  const page = await browser.page(size), files = new Map(), loading = new Set();
  let quiet = Date.now(), status = 0, kind = '';
  try {
    page.on('Network.requestWillBeSent', (p) => { quiet = Date.now(); loading.add(p.requestId); if (!p.request.url.startsWith('data:')) files.set(p.requestId, { url: p.request.url, kind: p.type ?? 'Other', bytes: 0 }); });
    page.on('Network.responseReceived', (p) => { const f = files.get(p.requestId); if (f) { f.kind = p.type; f.status = p.response.status; f.mime = p.response.mimeType; } if (p.type === 'Document' && !status) { status = p.response.status; kind = p.response.mimeType; } });
    page.on('Network.dataReceived', (p) => { const f = files.get(p.requestId); if (f) f.bytes += p.encodedDataLength; });
    const over = (p) => { quiet = Date.now(); loading.delete(p.requestId); const f = files.get(p.requestId); if (f && p.encodedDataLength) f.bytes = Math.max(f.bytes, p.encodedDataLength); };
    page.on('Network.loadingFinished', over); page.on('Network.loadingFailed', (p) => { const f = files.get(p.requestId); if (f && !p.canceled && p.errorText !== 'net::ERR_ABORTED') f.failed = true; over(p); });
    page.on('Page.javascriptDialogOpening', () => page.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})); // a page that asks something would wait for ever
    const calm = async (ms, most) => { const t = Date.now(); while (Date.now() - t < most && (Date.now() - quiet < ms || (loading.size && Date.now() - t < most / 2))) await wait(80, null, { signal: o.signal }); };

    let late;
    const { errorText } = await Promise.race([page.send('Page.navigate', { url }), new Promise((_, no) => { late = setTimeout(() => no(new Error(`${url} did not answer within ${Math.round((o.patience * 3) / 1000)} seconds`)), o.patience * 3); })]).finally(() => clearTimeout(late));
    if (errorText && status < 400) throw new Error(`${url} did not open: ${errorText}`);
    if (status < 400) await calm(500, o.patience);
    if (status >= 400) throw new Error(`${url} answered ${status}`);
    if (kind && !/html/.test(kind)) throw new Error(`${url} is not a page: it is ${kind}`);
    const bad = await page.run((l) => l.find((s) => { try { document.createDocumentFragment().querySelector(s); } catch { return true; } }), o.ignore);
    if (bad !== undefined) throw new Error(`ignore: "${bad}" is not a selector`);
    await wait(o.wait, null, { signal: o.signal });
    const first = { bytes: sum(files), requests: files.size };
    await page.run(settle);
    await page.run(install, o.ignore);

    const photograph = async (how) => { // a busy computer sometimes refuses the first time
      for (let n = 0; ; n++) try { return Buffer.from((await page.send('Page.captureScreenshot', how)).data, 'base64'); } catch (e) { if (n === 4 || /browser closed/.test(e.message)) throw e; await wait(400 * (n + 1)); }
    };
    const shoot = async () => readPng(await photograph({ format: 'png', optimizeForSpeed: true }));
    const best = new Map(), blind = new Map(), looked = [];
    let first0 = [];
    const look = async (y, pause) => {
      const end = await page.run((to) => { scrollTo({ top: to, behavior: 'instant' }); return { at: scrollY, over: scrollY + innerHeight >= document.documentElement.scrollHeight - 1 }; }, y);
      await wait(pause); await calm(100, 2500); await page.run(still); await page.run(settle);
      let texts = await page.run(() => __offtrue.texts()); const buttons = looked.length ? [] : await page.run(() => __offtrue.buttons().filter((b) => b.inView));
      looked.push(end.at);
      for (let turn = 0; texts.length || (buttons.length && !turn); turn++) {
        await page.run(() => __offtrue.hide(true)); const picture = await shoot(); await page.run(() => __offtrue.hide(false));
        if (buttons.length && !turn) first0 = buttons.map((b) => ({ ...b, step: fill(picture, b.view) }));
        /* Words that moved or faded while the picture was taken have another ground than the one it shows: they get one more turn. */
        const after = new Map((await page.run(() => __offtrue.texts())).map((t) => [t.id, t])), restless = new Set();
        for (const t of texts) {
          if (t.blend) { blind.set(t.id, t); continue; }
          if (!stayed(t, after.get(t.id))) { blind.set(t.id, t); restless.add(t.id); continue; }
          const c = textContrast(picture, t.colour, t.boxes);
          if (c && !(best.get(t.id)?.ratio >= c.ratio)) best.set(t.id, { ...t, ...c, at: end.at }); // each text is judged at its best moment
        }
        if (!restless.size || turn) break;
        await wait(400); await page.run(still); await page.run(settle);
        texts = (await page.run(() => __offtrue.texts())).filter((t) => restless.has(t.id));
      }
      return end.over;
    };
    /* Down the page, a little less than a screen at a time, as a reader would go. */
    for (let n = 0; n < o.screens; n++) if (await look(Math.round(n * size.height * 0.7), 150)) break;
    /* A text that is low because it was on its way in or out, or because something moved behind it, gets a second look: from closer by, and with more time. */
    const faint = new Set([...best.values()].filter((t) => t.ratio < o.limits.contrast && (t.colour[3] < 0.98 || !t.flat)).flatMap((t) => [-0.45, -0.3, -0.15, 0.15, 0.3, 0.45].map((k) => Math.max(0, Math.round((t.at + k * size.height) / 40) * 40))));
    for (const y of [...faint].sort((a, b) => a - b).slice(0, 24)) await look(y, 700);
    await page.run(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(200); await page.run(still); await page.run(settle);
    const layout = await page.run(() => __offtrue.layout());

    /* The fonts that really draw the letters, not only those that the style sheet asks for. */
    const drawn = new Map();
    await page.send('DOM.getDocument', { depth: 0 });
    for (const stack of new Set(layout.styles.map((s) => s.stack))) for (const s of layout.styles.filter((t) => t.stack === stack).sort((a, b) => b.chars - a.chars).slice(0, 3)) try {
      const { result } = await page.send('Runtime.evaluate', { expression: `__offtrue.els[${s.id}]` });
      const { nodeId } = await page.send('DOM.requestNode', { objectId: result.objectId });
      const { fonts } = await page.send('CSS.getPlatformFontsForNode', { nodeId });
      const main = fonts.sort((a, b) => b.glyphCount - a.glyphCount)[0];
      if (main && !drawn.has(stack)) drawn.set(stack, main.familyName);
    } catch { /* the element has left the page */ }

    const m = {
      ...layout, size, contrast: [...best.values()], blind: [...blind.values()].filter((b) => !best.has(b.id)), first: first0, drawn: Object.fromEntries(drawn),
      files: [...files.values()], weight: { first, all: { bytes: sum(files), requests: files.size } },
    };
    const found = judge(m, o.limits, o.off);

    /* Pictures of the places where something is wrong, as the visitor sees them, scroll position included. */
    const marks = [], views = [], pictures = [], H = size.height, last = Math.max(0, layout.height - H);
    found.problems.forEach((p, i) => p.where.filter((w) => w.box?.w > 0).slice(0, 8).forEach((w) => marks.push({ number: i + 1, level: p.level, id: w.id, at: w.at, ...w.box })));
    for (const { y, h, at } of [...marks].sort((a, b) => a.y - b.y)) { // from the top, as few pictures as will hold them all
      const fits = (v) => y >= v + 4 && y + h <= v + H - 4;
      if (!views.some((v) => fits(v) && (at === undefined || Math.abs(v - at) < H * 0.15))) views.push(Math.round(at ?? Math.min(last, y + h < H ? 0 : Math.max(0, y - Math.min(H * 0.12, 120)))));
    }
    if (o.pictures) for (const y of views.slice(0, o.most).sort((a, b) => a - b)) {
      await page.run((to) => scrollTo({ top: to, behavior: 'instant' }), y); await wait(250); await page.run(still); await page.run(settle);
      const shown = await page.run((k) => __offtrue.mark(k), marks);
      if (shown) pictures.push({ scroll: y, data: await photograph({ format: 'jpeg', quality: 80 }) });
      await page.run(() => __offtrue.unmark());
    }
    /* The browser asks for an icon on its own: a page without one lacks nothing. */
    const missing = [...new Set([...files.values()].filter((f) => (f.status >= 400 || f.failed) && !f.url.endsWith('/favicon.ico')).map((f) => readable(f.url.startsWith(new URL(url).origin + '/') ? new URL(f.url).pathname : f.url)))];
    return { size, ...found, missing, pictures };
  } catch (e) {
    if (/__offtrue|context was destroyed|find context/.test(e.message)) throw new Error(`${url} went to another page while it was being read; name that page instead`);
    throw e;
  } finally { await page.close().catch(() => {}); }
}
const stayed = (a, b) => !!b && a.colour.every((v, i) => Math.abs(v - b.colour[i]) < (i === 3 ? 0.02 : 3)) && Math.abs(a.boxes[0].x - b.boxes[0].x) < 3 && Math.abs(a.boxes[0].y - b.boxes[0].y) < 3;
const sum = (files) => [...files.values()].reduce((n, f) => n + f.bytes, 0);

/**
 * Checks one page or several. Returns { browser, pages: [{ address, title, screens: [{ size, facts, problems, missing, pictures }] }] }.
 * Options: sizes, limits, off, ignore, wait, browser, pictures, and signal, an AbortSignal that closes the browser at once.
 */
export async function check(addresses, options = {}) {
  const o = { sizes: [{ width: 1440, height: 900 }, { width: 390, height: 844 }], off: [], ignore: [], wait: 300, patience: 20000, screens: 60, pictures: true, most: 8, ...options, limits: { ...LIMITS, ...options.limits } };
  const wanted = [addresses].flat().map((a) => (existsSync(a) ? { path: a } : { url: address(a) })); // a mistyped name is said before the browser opens
  const browser = await openBrowser(o.browser), pages = [], halt = () => browser.close();
  o.signal?.addEventListener('abort', halt);
  try {
    for (const a of wanted) {
      o.signal?.throwIfAborted();
      const local = a.path ? await serve(a.path) : null, url = local?.url ?? a.url, screens = [];
      try { for (const size of o.sizes) screens.push(await read(browser, url, size, o)); } finally { local?.close(); }
      pages.push({ address: local?.name ?? url, title: screens[0].facts.title, screens });
    }
  } finally { o.signal?.removeEventListener('abort', halt); await browser.close(); }
  return { browser: browser.name, pages };
}
