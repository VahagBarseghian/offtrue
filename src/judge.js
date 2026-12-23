/*
 * From measures to problems. No browser here: every rule can be read, tested, and changed.
 * A "fault" stops someone from reading or using the page. An "advice" is a loss of care that you may have chosen.
 */
export const LIMITS = {
  contrast: 4.5, contrastLarge: 3,   // WCAG 2.2, level AA
  families: 2,                       // typefaces that really draw the letters, code apart
  sizes: 8,                          // different text sizes
  textMin: 12, bodyMin: 16,          // pixels
  lineMax: 80, lineMin: 40,          // characters; the smallest is for wide screens only
  leadingMin: 1.3,                   // height of a line, in text sizes
  target: 24, targetPhone: 44,       // pixels
  edge: 6,                           // an edge this close to a common edge should be on it
  blanks: 14,                        // different blanks between neighbours
  imageKB: 400, pageKB: 3000,        // what is sent, compressed
};

const by = (list, f) => { const m = new Map(); for (const x of list) { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
const near = (v, k) => Math.round(v * k) / k;
/** An address as people read it: %C3%A9 is written é, and nothing in it can command a terminal. */
export const readable = (url) => { try { url = decodeURIComponent(url); } catch { /* it stays as it is */ } return url.replace(/[\x00-\x1f\x7f-\x9f]/g, ' '); };
const name = (url) => { try { return url.startsWith('data:') ? 'data:' : readable(new URL(url).pathname.split('/').pop()) || url; } catch { return url; } };
const kb = (b) => Math.round(b / 1024);

export function judge(m, limits = LIMITS, off = []) {
  const L = { ...LIMITS, ...limits }, phone = m.size.width < 600, problems = [], facts = { title: m.title, height: m.height };
  const add = (check, key, level, where, data = {}) => problems.push({ check, key, level, where, data });

  // Contrast: one problem for each pair of colours, however many times it occurs.
  const low = m.contrast.map((t) => ({ ...t, need: t.size >= 24 || (t.size >= 18.66 && t.weight >= 700) ? L.contrastLarge : L.contrast })).filter((t) => near(t.ratio, 100) < t.need);
  for (const [, group] of [...by(low, (t) => (t.flat === false ? t.id : `${t.front} ${t.back} ${t.need}`))].sort((a, b) => b[1].length - a[1].length)) {
    const worst = group.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    add('contrast', 'low', group.every((t) => t.quiet) ? 'advice' : 'fault', group, { ratio: near(worst.ratio, 100), need: worst.need, front: worst.front, back: worst.back, count: group.length });
  }
  facts.contrast = m.contrast.length ? { texts: m.contrast.length, worst: near(Math.min(...m.contrast.map((t) => t.ratio)), 100), unread: m.blind.length } : null;

  // Type.
  const prose = m.styles.filter((s) => !s.code), family = (s) => m.drawn[s.stack] ?? s.stack.split(',')[0].replace(/["']/g, '').trim();
  const families = [...by(prose, family)].map(([f, l]) => ({ family: f, chars: l.reduce((n, s) => n + s.chars, 0), first: l[0] })).sort((a, b) => b.chars - a.chars);
  const sizes = [...by(prose, (s) => near(s.size, 2))].map(([size, l]) => ({ size, chars: l.reduce((n, s) => n + s.chars, 0), count: l.length, first: l[0] })).sort((a, b) => b.size - a.size);
  facts.families = families.map((f) => f.family); facts.sizes = sizes.map((s) => s.size);
  if (families.length > L.families) add('type', 'families', 'fault', families.slice(L.families).map((f) => f.first), { count: families.length, most: L.families, list: facts.families });
  if (sizes.length > L.sizes) add('type', 'sizes', 'advice', sizes.filter((s) => s.count === 1).map((s) => s.first), { count: sizes.length, most: L.sizes, list: facts.sizes });
  const twins = sizes.slice(1).map((s, i) => [sizes[i], s]).filter(([a, b]) => a.size / b.size < 1.07 && a.size >= 12);
  if (twins.length) add('type', 'twins', 'advice', twins.map(([a, b]) => (a.chars < b.chars ? a : b).first), { list: twins.map(([a, b]) => [b.size, a.size]) });
  const tiny = prose.filter((s) => s.size < L.textMin);
  if (tiny.length) add('type', 'tiny', 'fault', tiny, { count: tiny.length, size: Math.min(...tiny.map((s) => s.size)), least: L.textMin });
  const body = [...by(m.paragraphs, (p) => near(p.size, 2))].map(([size, l]) => ({ size, l })).sort((a, b) => b.l.length - a.l.length)[0];
  facts.body = body?.size ?? null;
  if (body && body.size < L.bodyMin) add('type', 'body', 'advice', body.l.slice(0, 3), { size: body.size, least: L.bodyMin });

  // Lines.
  const long = m.paragraphs.filter((p) => p.usual > L.lineMax && (p.lines > 2 || p.usual > L.lineMax * 1.25)), brief = phone ? [] : m.paragraphs.filter((p) => p.lines > 4 && p.usual < L.lineMin && p.size < 24), tight = m.paragraphs.filter((p) => p.lines > 2 && near(p.leading, 100) < L.leadingMin && p.size < 24);
  const usual = m.paragraphs.filter((p) => p.lines > 2).map((p) => p.usual).sort((a, b) => a - b);
  facts.lines = usual.length ? { from: usual[0], to: usual.at(-1), usual: usual[usual.length >> 1] } : null;
  if (long.length) add('lines', 'long', 'fault', long, { count: long.length, longest: Math.max(...long.map((p) => p.usual)), most: L.lineMax });
  if (brief.length) add('lines', 'short', 'advice', brief, { count: brief.length, shortest: Math.min(...brief.map((p) => p.usual)), least: L.lineMin });
  if (tight.length) add('lines', 'tight', 'advice', tight, { count: tight.length, leading: near(Math.min(...tight.map((p) => p.leading)), 100), least: L.leadingMin });

  // Headings.
  const h1 = m.headings.filter((h) => h.level === 1), jumps = m.headings.filter((h, i) => i && h.level > m.headings[i - 1].level + 1), empty = m.headings.filter((h) => !h.text);
  facts.h1 = h1.length; facts.headings = m.headings.length;
  if (h1.length !== 1) add('headings', h1.length ? 'many' : 'none', 'fault', h1, { count: h1.length });
  if (empty.length) add('headings', 'empty', 'fault', empty, { count: empty.length });
  if (jumps.length) add('headings', 'jump', 'advice', jumps, { count: jumps.length, from: m.headings[m.headings.indexOf(jumps[0]) - 1].level, to: jumps[0].level });

  // Alignment: an edge that almost touches one that three elements or more already share.
  const columns = [...by(m.edges, (e) => Math.round(e.left))].map(([x, l]) => ({ x, l }));
  const common = columns.filter((c) => c.l.length + (columns.find((d) => d.x === c.x + 1)?.l.length ?? 0) >= 3);
  const astray = m.edges.map((e) => ({ e, to: common.filter((c) => Math.abs(c.x - e.left) <= L.edge).sort((a, b) => b.l.length - a.l.length)[0] }))
    .filter(({ e, to }) => !(e.size >= 32 && to && to.x > e.left && to.x - e.left <= e.size * 0.06)) // large letters are often moved out a little, so that their stems stand on the edge
    .filter(({ e, to }) => to && Math.abs(e.left - to.x) > 1.5 && columns.find((c) => c.x === Math.round(e.left)).l.length < 3 && to.l.some((o) => Math.abs(o.top - e.top) < m.size.height * 1.5));
  facts.edges = common.length;
  if (astray.length) add('alignment', 'astray', 'advice', astray.map(({ e }) => e), { count: astray.length, list: astray.map(({ e, to }) => ({ left: near(e.left, 10), common: to.x, others: to.l.length })) });

  // Blanks: neighbours of the same kind should be the same distance apart, and a heading belongs to what follows it.
  const odd = [];
  for (const [, group] of by(m.gaps, (g) => g.pair)) {
    if (group.length < 4) continue;
    const [usualGap, most] = [...by(group, (g) => Math.round(g.gap))].sort((a, b) => b[1].length - a[1].length)[0];
    if (most.length / group.length >= 0.6) odd.push(...group.filter((g) => Math.abs(g.gap - usualGap) > 1.5).map((g) => ({ ...g, usual: usualGap })));
  }
  const blanks = [...by(m.gaps.filter((g) => g.gap >= 4), (g) => Math.round(g.gap))].map(([g, l]) => ({ g, l })).sort((a, b) => a.g - b.g);
  facts.blanks = blanks.map((b) => b.g);
  if (odd.length) add('blanks', 'odd', 'advice', odd, { count: odd.length, list: odd.map((g) => ({ gap: Math.round(g.gap), usual: g.usual })) });
  if (m.heads.length) add('blanks', 'heading', 'advice', m.heads, { count: m.heads.length, above: m.heads[0].above, below: m.heads[0].below });
  if (blanks.length > L.blanks) add('blanks', 'many', 'advice', blanks.filter((b) => b.l.length === 1).map((b) => b.l[0]), { count: blanks.length, most: L.blanks, list: facts.blanks });

  // The main action, on the first screen.
  const full = m.first.filter((b) => b.filled && b.step >= 1.35), outlined = m.first.filter((b) => !full.includes(b) && b.border), labels = [...new Set(full.map((b) => b.label.toLowerCase()))];
  facts.action = full.length ? { kind: 'filled', labels: [...new Set(full.map((b) => b.label))] } : outlined.length ? { kind: 'outlined', labels: [outlined[0].label] } : { kind: 'none' };
  if (!full.length && outlined.length) add('action', 'outline', 'fault', outlined, { label: outlined[0].label });
  else if (!full.length) add('action', 'missing', 'advice', [], {});
  if (labels.length > 2) add('action', 'rivals', 'advice', full, { count: labels.length, list: full.map((b) => b.label) });
  const names = [...by(m.buttons.filter((b) => b.filled && /^http/.test(b.href)), (b) => b.href)].map(([href, l]) => ({ href, l, labels: [...new Set(l.map((b) => b.label))] })).filter((x) => x.labels.length > 1);
  if (names.length) add('action', 'names', 'advice', names.flatMap((x) => x.l), { list: names.map((x) => x.labels), count: names.length });

  // Targets. Too small only counts when a circle of 24 pixels around it would touch another target.
  const centre = (t) => [t.box.x + t.box.w / 2, t.box.y + t.box.h / 2];
  const crowded = (t) => m.targets.some((o) => { if (o === t) return false; const [x, y] = centre(t), dx = Math.max(o.box.x - x, 0, x - o.box.x - o.box.w), dy = Math.max(o.box.y - y, 0, y - o.box.y - o.box.h); return Math.hypot(dx, dy) < L.target / 2; });
  const free = m.targets.filter((t) => !t.inline), least = (t) => Math.min(t.box.w, t.box.h), small = free.filter((t) => least(t) < L.target - 0.5 && crowded(t)), thumb = phone ? free.filter((t) => !small.includes(t) && least(t) < L.targetPhone - 0.5) : [];
  facts.targets = { count: free.length, small: small.length, thumb: thumb.length, least: L.targetPhone };
  if (small.length) add('targets', 'small', 'fault', small, { count: small.length, least: L.target, w: Math.round(small[0].box.w), h: Math.round(small[0].box.h) });
  if (thumb.length) add('targets', 'thumb', 'advice', thumb, { count: thumb.length, of: free.length, least: L.targetPhone });

  // Images.
  const sent = new Map(m.files.map((f) => [f.url, f.bytes])), pictures = m.images.map((i) => ({ ...i, file: name(i.src), bytes: sent.get(i.src) ?? 0 }));
  const mute = pictures.filter((i) => i.alt === null && !i.silent), lazy = pictures.filter((i) => i.alt && /\.(jpe?g|png|webp|avif|gif|svg)$|^(img|dsc|image|photo|untitled)[-_ ]?\d*$/i.test(i.alt.trim())), broken = pictures.filter((i) => i.broken);
  if (mute.length) add('images', 'mute', 'fault', mute, { count: mute.length, list: mute.map((i) => i.file) });
  if (lazy.length) add('images', 'filename', 'fault', lazy, { count: lazy.length, list: lazy.map((i) => i.alt) });
  if (broken.length) add('images', 'broken', 'fault', broken, { count: broken.length, list: broken.map((i) => i.file) });
  const fine = phone ? 3 : 2; // real pixels in one pixel of the page, on a sharp screen
  const useful = (i) => fine * (i.cover ? Math.max(i.shown[0], (i.shown[1] * i.natural[0]) / i.natural[1]) : i.shown[0]); // a cropped image is wider than its frame
  const large = pictures.filter((i) => !i.vector && i.shown[0] > 8 && i.natural[0] > useful(i) * 1.25 && i.bytes > 60 * 1024);
  if (large.length) add('images', 'large', 'advice', large, { count: large.length, list: large.map((i) => ({ file: i.file, natural: i.natural, shown: i.shown, kb: kb(i.bytes) })), saved: kb(large.reduce((n, i) => n + i.bytes * (1 - Math.min(1, (useful(i) / i.natural[0]) ** 2)), 0)) });
  const heavy = m.files.filter((f) => f.kind === 'Image' && f.bytes > L.imageKB * 1024).sort((a, b) => b.bytes - a.bytes);
  if (heavy.length) add('images', 'heavy', 'fault', heavy.map((f) => pictures.find((i) => i.src === f.url)).filter(Boolean), { count: heavy.length, most: L.imageKB, list: heavy.map((f) => ({ file: name(f.url), kb: kb(f.bytes) })) });
  facts.images = { count: pictures.length, mute: mute.length };

  // Weight.
  const kinds = [...by(m.files, (f) => (/^image\//.test(f.mime) ? 'images' : /^(audio|video)\//.test(f.mime) ? 'films' : { Document: 'html', Stylesheet: 'css', Script: 'js', Image: 'images', Media: 'films', Font: 'fonts' }[f.kind] ?? 'other'))].map(([kind, l]) => ({ kind, count: l.length, kb: kb(l.reduce((n, f) => n + f.bytes, 0)) })).sort((a, b) => b.kb - a.kb);
  facts.weight = { first: kb(m.weight.first.bytes), all: kb(m.weight.all.bytes), requests: m.weight.all.requests, kinds };
  if (facts.weight.all > L.pageKB) add('weight', 'heavy', 'advice', [], { ...facts.weight, most: L.pageKB, list: [...m.files].sort((a, b) => b.bytes - a.bytes).slice(0, 5).map((f) => ({ file: name(f.url), kb: kb(f.bytes) })) });

  // The frame of the page.
  if (m.wide > 1) add('frame', 'overflow', 'fault', m.spill, { by: m.wide });
  if (!m.lang) add('frame', 'lang', 'fault', []);
  if (!m.title) add('frame', 'title', 'fault', []);
  if (phone && !/width/.test(m.viewport)) add('frame', 'viewport', 'fault', []);

  const kept = problems.filter((p) => !off.includes(p.check) && !off.includes(`${p.check}.${p.key}`));
  return { facts, problems: kept.sort((a, b) => (a.level === b.level ? 0 : a.level === 'fault' ? -1 : 1)) };
}
export const CHECKS = ['contrast', 'type', 'lines', 'headings', 'alignment', 'blanks', 'action', 'targets', 'images', 'weight', 'frame'];
