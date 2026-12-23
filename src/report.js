/* The report that a person reads. Markdown, so that it also reads well on GitHub. */
import { LANGUAGES, spaced } from './words.js';
import { CHECKS } from './judge.js';

/* The words of the page are shown as they are: they cannot become a link, a picture, or a table of the report. */
const plain = (v) => (typeof v === 'string' ? v.replace(/[\\`*_[\]<>|~&]/g, '\\$&').replace(/\s+/g, ' ') : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v);
const code = (t) => '`' + t.replace(/`/g, '’') + '`';

/** `pictures` gives, for a page and a screen, the names of the pictures that were saved. */
export function markdown(result, { lang = 'en', date = new Date(), pictures = () => [] } = {}) {
  const w = LANGUAGES[lang]; if (!w) throw new Error(`no words in "${lang}"; there are en and fr`);
  const t = [], say = (x = '') => t.push(lang === 'fr' ? spaced(x) : x);
  const day = new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long' }).format(date), named = (z) => `${z.width} × ${z.height}`;
  for (const [n, page] of result.pages.entries()) {
    if (n) say();
    say(`# ${w.title}${lang === 'fr' ? ' : ' : ': '}${plain(page.title || page.address)}`); say();
    say(/^https?:\/\//.test(page.address) ? `<${page.address}>` : code(page.address)); say();
    const kinds = new Map();
    for (const s of page.screens) for (const p of s.problems) { const k = p.check + p.key + (p.key === 'low' ? p.data.front + p.data.back : ''); if (kinds.get(k) !== 'fault') kinds.set(k, p.level); }
    const levels = [...kinds.values()], faults = levels.filter((l) => l === 'fault').length;
    say(w.count(faults, levels.length - faults) + ' ' + w.legend); say();
    say(w.read(day, result.browser, page.screens.map((s) => named(s.size)).join(lang === 'fr' ? ' et ' : ' and '))); say();

    say(`## ${w.measured}`); say();
    say(`| | ${page.screens.map((s) => `${named(s.size)}`).join(' | ')} |`); say(`| --- |${' --- |'.repeat(page.screens.length)}`);
    for (const c of CHECKS) say(`| ${w.checks[c]} | ${page.screens.map(({ facts }) => { const f = plain(facts); return w.facts[c]({ contrast: f.contrast, type: f, lines: f.lines, headings: f, alignment: f.edges, blanks: f.blanks, action: f.action, targets: f.targets, images: f.images, weight: f.weight, frame: f.height }[c]); }).join(' | ')} |`);
    const missing = [...new Set(page.screens.flatMap((s) => s.missing ?? []))];
    if (missing.length) { say(); say(w.missing(missing.map(code))); }
    for (const [i, s] of page.screens.entries()) {
      if (!s.problems.length) continue;
      say(); say(`## ${w.screen} ${named(s.size)}`);
      const saved = pictures(n, i);
      if (saved.length) { say(); say(w.picture); }
      s.problems.forEach((p, k) => {
        const [what, why, how] = w.problems[`${p.check}.${p.key}`](plain(p.data));
        say(); say(`### ${k + 1}. ${what}`); say();
        say(`*${w.levels[p.level]}, ${w.checks[p.check].toLowerCase()}.* ${why} ${how}`);
        const seen = new Map();
        for (const e of p.where) { const l = `${code(e.path)}${e.text ? ` ${lang === 'fr' ? `« ${plain(e.text)} »` : `“${plain(e.text)}”`}` : ''}`; seen.set(l, (seen.get(l) ?? 0) + 1); }
        if (seen.size) { say(); [...seen].slice(0, 5).forEach(([l, c]) => say(`- ${l}${c > 1 ? ` (${c} ×)` : ''}`)); if (seen.size > 5) say(`- ${w.more(seen.size - 5)}`); }
      });
      if (saved.length) { say(); saved.forEach((f) => { say(`![${w.screen} ${named(s.size)}](${encodeURI(f)})`); say(); }); t.pop(); }
    }
    say(); say(w.limits);
  }
  return t.join('\n') + '\n';
}

/** The same content for another program, without the pictures. */
export const json = (result) => JSON.stringify({ ...result, pages: result.pages.map((p) => ({ ...p, screens: p.screens.map(({ pictures, ...s }) => ({ ...s, pictures: pictures.length })) })) }, null, 2) + '\n';
