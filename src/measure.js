/*
 * What runs inside the page. It only measures; judge.js decides.
 * install() is sent once as text, so it may use nothing from outside itself.
 */
export function install(ignore) {
  const O = (window.__offtrue = { els: [], ids: new Map() });
  const skip = ignore.join(',');
  const css = (e) => getComputedStyle(e);
  const id = (e) => { if (!O.ids.has(e)) { O.ids.set(e, O.els.length); O.els.push(e); } return O.ids.get(e); };
  const clean = (t) => (t ?? '').replace(/[\s\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim(); // a page may hold signs that would command the terminal
  const short = (t, n = 60) => { t = clean(t); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const BLOCK = /^(block|flex|grid|list-item|table|table-cell|table-caption|flow-root|inline-block|inline-flex|inline-grid)$/;

  /* A name for an element that a person can find again. */
  const own = (e) => e.id && !/\d{4,}/.test(e.id) ? `#${CSS.escape(e.id)}` : e.localName + [...e.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join('');
  const path = (e) => {
    const last = own(e);
    if (last[0] === '#') return last;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const n = own(p);
      if (n[0] === '#' || /^(header|nav|main|footer|section|article|aside|form|figure|ul|ol|dl|table)/.test(n)) return `${n} ${last}`;
    }
    return last;
  };
  /* The words themselves, rather than the wide box that holds them. A picture or a button keeps its box. */
  const tight = (e) => {
    const r = e.getBoundingClientRect(), s = css(e);
    if (!e.innerText?.trim() || /^(button|input|select|textarea|img)$/.test(e.localName) || s.backgroundImage !== 'none' || colour(s.backgroundColor)[3] > 0.05 || parseFloat(s.borderTopWidth) > 0) return r;
    const g = document.createRange(); g.selectNodeContents(e);
    const t = g.getBoundingClientRect(); return t.width > 1 ? t : r;
  };
  const box = (r) => ({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
  const who = (e, r = e.getBoundingClientRect()) => ({ id: id(e), path: path(e), text: short(e.innerText || e.getAttribute('aria-label') || e.alt || (e instanceof SVGElement ? e.textContent : '')), box: box(r) });

  const out = (e) => skip && e.closest(skip);
  const hidden = (e) => { // there for a screen reader, or not there at all
    if (!e.checkVisibility({ visibilityProperty: true })) return true;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = css(p), r = p.getBoundingClientRect();
      if (s.clipPath === 'inset(50%)' || s.clipPath === 'inset(100%)' || /rect\((0px|1px)/.test(s.clip) || (s.overflow !== 'visible' && s.position === 'absolute' && r.width <= 2 && r.height <= 2)) return true;
    }
    return false;
  };
  const onPage = (r) => r.width > 1 && r.height > 1 && r.right > 0 && r.left < innerWidth && r.bottom + scrollY > 0;
  const seen = (e) => !hidden(e) && onPage(e.getBoundingClientRect());
  const opacity = (e) => { let o = 1; for (let p = e; p; p = p.parentElement) o *= +css(p).opacity; return o; };

  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), known = new Map();
  const colour = (c) => { // any CSS colour, as red, green, blue, and opacity
    if (!known.has(c)) { paint.canvas.width = paint.canvas.height = 1; paint.fillStyle = c; paint.fillRect(0, 0, 1, 1); const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data; known.set(c, [r, g, b, a / 255]); }
    return known.get(c);
  };

  const direct = (e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
  const withText = () => [...document.body.querySelectorAll('*')].filter((e) => !/^(script|style|noscript|template|title|option)$/.test(e.localName) && direct(e).length && !out(e));
  const rects = (nodes) => nodes.flatMap((n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1); });
  const blockOf = (e) => { while (e.parentElement && !BLOCK.test(css(e).display)) e = e.parentElement; return e; };
  const sized = (s) => ({ size: +parseFloat(s.fontSize).toFixed(1), weight: +s.fontWeight });

  /* The words on the screen at this moment, for the reading of contrast. */
  O.texts = () => withText().flatMap((e) => {
    const s = css(e), drawn = e instanceof SVGElement; // words in a drawing are painted with fill, not with color
    const o = opacity(e) * (drawn ? parseFloat(s.fillOpacity) : 1), c = colour(drawn ? s.fill : s.webkitTextFillColor ?? s.color);
    if (!e.checkVisibility({ visibilityProperty: true }) || o * c[3] < 0.05 && s.backgroundClip !== 'text') return [];
    const boxes = rects(direct(e)).filter((r) => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && r.width > 2);
    const clear = boxes.filter((r) => { const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit && (e.contains(hit) || hit.contains(e)); });
    if (!clear.length || hidden(e)) return [];
    let blend = s.backgroundClip === 'text' || drawn && /^(url|none|context)/.test(s.fill);
    for (let p = e; p && !blend; p = p.parentElement) blend = css(p).mixBlendMode !== 'normal' || /invert|contrast|brightness/.test(css(p).filter);
    return [{ ...who(e), ...sized(s), ...(drawn && { size: +(parseFloat(s.fontSize) * Math.hypot(e.getScreenCTM()?.a ?? 1, e.getScreenCTM()?.b ?? 0)).toFixed(1) }), colour: [c[0], c[1], c[2], c[3] * o], blend, quiet: !!e.closest('[aria-hidden=true]') || !!e.closest(':disabled'), boxes: clear.slice(0, 12).map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height })) }];
  });

  const sheet = new CSSStyleSheet();
  // Only the letters: a shape painted with currentColor is part of what is behind them, so color itself stays.
  sheet.replaceSync('*::marker{color:transparent!important}*,*::before,*::after,*::placeholder{-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important;transition:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}');
  O.hide = async (on) => {
    document.adoptedStyleSheets = on ? [...document.adoptedStyleSheets, sheet] : document.adoptedStyleSheets.filter((s) => s !== sheet);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };

  /* Buttons, real ones and links dressed as buttons, on the screen at this moment. */
  const dressed = (e) => {
    const s = css(e), r = e.getBoundingClientRect(), text = short(e.innerText || e.value || '');
    if (text.length < 2 || r.height < 24 || !seen(e)) return null;
    const border = ['Top', 'Right', 'Bottom', 'Left'].every((d) => parseFloat(s[`border${d}Width`]) >= 0.5 && s[`border${d}Style`] !== 'none' && colour(s[`border${d}Color`])[3] > 0.2) || /inset/.test(s.boxShadow);
    const filled = colour(s.backgroundColor)[3] > 0.05 || s.backgroundImage !== 'none';
    if (!(border || filled) || (parseFloat(s.paddingLeft) < 6 && s.display !== 'flex' && s.display !== 'inline-flex')) return null;
    return { ...who(e), label: text, border, filled, view: { x: r.left, y: r.top, w: r.width, h: r.height }, inView: r.top >= 0 && r.bottom <= innerHeight, href: e.href ?? '' };
  };
  const BUTTON = 'a[href],button,input[type=submit],input[type=button],[role=button]';
  O.buttons = () => [...document.querySelectorAll(BUTTON)].filter((e) => !out(e)).map(dressed).filter(Boolean);

  /* Lines are counted word by word. Some scripts put no space between words: there, sign by sign. A Chinese, Japanese, or Korean sign is twice as wide as a letter, and counts as two. */
  const ALONE = '\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}\\u3001-\\u303f\\uff00-\\uffef';
  const WORDS = new RegExp(`[${ALONE}]|[^\\s${ALONE}]+`, 'gu'), WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3001-\u303f\uff00-\uffef]/u, ONE = new RegExp(`^[${ALONE}]$`, 'u');
  const signs = (w) => [...w].reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), ONE.test(w) ? 0 : 1);

  /* Everything that does not move with the scroll. */
  O.layout = () => {
    const texts = withText().filter(seen), vertical = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;

    const styles = texts.filter((e) => !e.closest('svg')).map((e) => { // words inside a drawing follow its scale, not the page's
      const s = css(e); return { ...who(e), ...sized(s), stack: s.fontFamily, code: !!e.closest('code,pre,kbd,samp'), chars: direct(e).reduce((n, t) => n + clean(t.data).length, 0) }; });

    const blocks = new Map();
    for (const e of texts) { const b = blockOf(e); if (!blocks.has(b)) blocks.set(b, []); blocks.get(b).push(...direct(e)); }
    const paragraphs = [...blocks].flatMap(([e]) => {
      if (clean(e.textContent).length < 100 || e.closest('pre,code')) return [];
      const lines = []; let head = Infinity, foot = -Infinity, all = 0;
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode()) && all < 1500;) {
        if (blockOf(n.parentElement) !== e || hidden(n.parentElement)) continue;
        for (const w of n.data.matchAll(WORDS)) {
          const g = document.createRange(); g.setStart(n, w.index); g.setEnd(n, w.index + w[0].length);
          const r = g.getClientRects()[0]; if (!r) continue;
          const middle = (r.top + r.bottom) / 2; // a line is a height, whichever way it is read
          if (middle > foot || middle < head) { lines.push(0); head = r.top; foot = r.bottom; } else { head = Math.min(head, r.top); foot = Math.max(foot, r.bottom); }
          lines[lines.length - 1] += signs(w[0]); all += w[0].length;
        }
      }
      const s = css(e), size = parseFloat(s.fontSize);
      return lines.length < 2 ? [] : [{ ...who(e), size, lines: lines.length, longest: Math.max(...lines) - 1, usual: lines.slice(0, -1).sort((a, b) => a - b)[(lines.length - 1) >> 1] - 1, leading: (parseFloat(s.lineHeight) || size * 1.2) / size, align: s.textAlign }];
    });

    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter((e) => !out(e) && e.checkVisibility({ visibilityProperty: true }))
      .map((e) => ({ ...who(e), level: +(e.getAttribute('aria-level') ?? e.localName[1] ?? 2), text: short(e.textContent), silent: hidden(e) }));

    /* Left edges: only what starts a row or a column, never what is centred or pushed to the right. */
    const starts = (e, r) => {
      for (let a = e; a.parentElement && a !== document.body; a = a.parentElement) {
        const p = css(a.parentElement);
        if (/^(center|right|end)$/.test(css(a).textAlign) && a === e || css(a).position === 'fixed' || !/^(none|matrix\(1, 0, 0, 1,)/.test(css(a).transform.slice(0, 19)) || a.localName === 'td' || a.localName === 'th') return false;
        if (/grid/.test(p.display)) { // a last cell no wider than its words hangs from the right edge
          const cell = a.getBoundingClientRect(), end = a.parentElement.getBoundingClientRect().right - parseFloat(p.paddingRight);
          if (Math.abs(cell.right - end) < 1 && cell.left - 2 > a.parentElement.getBoundingClientRect().left + parseFloat(p.paddingLeft) && r.right - r.left > cell.width - 2) return false;
          continue;
        }
        if (/center|end|between|around|evenly/.test(p.justifyContent) && /flex/.test(p.display)) return false;
        for (let b = a.previousElementSibling; b; b = b.previousElementSibling) { const q = b.getBoundingClientRect(); if (q.width > 1 && !hidden(b) && vertical(q, r) && q.right <= r.left + 2) return false; }
      }
      return true;
    };
    const edges = [...blocks.keys()].map((e) => { const q = rects(blocks.get(e)); return q.length ? [e, { left: Math.min(...q.map((r) => r.left)), right: Math.max(...q.map((r) => r.right)), top: q[0].top, bottom: q.at(-1).bottom }] : null; })
      .concat([...document.querySelectorAll('img,video,canvas,input:not([type=hidden]),textarea,select')].filter((e) => !out(e) && seen(e)).map((e) => [e, e.getBoundingClientRect()]))
      .filter((x) => x && x[1].left > 1 && css(x[0]).direction !== 'rtl' && !x[0].closest('svg,button,[aria-hidden=true]') && !dressed(x[0].closest(BUTTON) ?? document.head) && starts(...x))
      .map(([e, r]) => ({ ...who(e), left: r.left, top: r.top + scrollY, size: e.localName === 'img' ? 0 : parseFloat(css(e).fontSize) }));

    /* Blanks between neighbours that follow one another down the page. */
    const gaps = [], heads = [];
    for (const p of [document.body, ...document.body.querySelectorAll('*')]) {
      if (p.closest('svg') || out(p)) continue;
      const kids = [...p.children].filter((k) => /^(static|relative)$/.test(css(k).position) && css(k).float === 'none' && !/^inline$/.test(css(k).display) && seen(k));
      kids.forEach((b, i) => {
        const a = kids[i - 1]; if (!a) return;
        const q = a.getBoundingClientRect(), r = b.getBoundingClientRect(), gap = r.top - q.bottom;
        if (gap < 0.5 || Math.min(q.right, r.right) - Math.max(q.left, r.left) < 4) return;
        gaps.push({ ...who(b), gap: +gap.toFixed(1), pair: `${own(p).replace(/^#.*/, '#')} ${a.localName} ${b.localName}`, from: q.bottom + scrollY });
        const next = kids[i + 1];
        if (/^h[1-6]$/.test(b.localName) && next) {
          const below = next.getBoundingClientRect().top - r.bottom, small = clean(a.innerText).length < 33 && parseFloat(css(a).fontSize) < parseFloat(css(b).fontSize);
          if (!small && below > 0.5 && below > gap + 1) heads.push({ ...who(b), above: Math.round(gap), below: Math.round(below) });
        }
      });
    }

    const targets = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=tab]')].filter((e) => !out(e) && !e.disabled && seen(e)).map((e) => {
      const all = [e, ...e.querySelectorAll('*'), ...(e.labels ?? [])].map((k) => k.getBoundingClientRect()).filter((r) => r.width && r.height);
      const r = { left: Math.min(...all.map((q) => q.left)), top: Math.min(...all.map((q) => q.top)), right: Math.max(...all.map((q) => q.right)), bottom: Math.max(...all.map((q) => q.bottom)) };
      for (const side of ['::before', '::after']) { // often an unseen layer makes a small link wide enough for a thumb
        const s = getComputedStyle(e, side); if (s.content === 'none' || s.position !== 'absolute' || s.pointerEvents === 'none') continue;
        const w = (parseFloat(s.width) - (r.right - r.left)) / 2, h = (parseFloat(s.height) - (r.bottom - r.top)) / 2;
        if (w > 0) { r.left -= w; r.right += w; } if (h > 0) { r.top -= h; r.bottom += h; }
      }
      const b = blockOf(e), inline = e.localName === 'a' && css(e).display === 'inline' && clean(b.textContent).length > clean(e.textContent).length + 3;
      return { ...who(e, { ...r, width: r.right - r.left, height: r.bottom - r.top }), inline };
    });

    const images = [...document.images].filter((e) => !out(e) && e.checkVisibility()).map((e) => {
      const r = e.getBoundingClientRect(), silent = /^(presentation|none)$/.test(e.getAttribute('role')) || !!e.closest('[aria-hidden=true]');
      return { ...who(e), src: e.currentSrc || e.src, alt: e.getAttribute('alt'), silent, broken: e.complete && !e.naturalWidth && !!e.currentSrc, natural: [e.naturalWidth, e.naturalHeight], shown: [Math.round(r.width), Math.round(r.height)], cover: css(e).objectFit === 'cover', vector: /\.svg($|\?)|^data:image\/svg/.test(e.currentSrc) };
    });

    const wide = document.documentElement.scrollWidth - innerWidth;
    const spill = wide > 1 ? [...document.body.querySelectorAll('*')].filter((e) => seen(e) && e.getBoundingClientRect().right > innerWidth + 1 && ![...e.children].some((k) => k.getBoundingClientRect().right > innerWidth + 1)).slice(0, 6).map((e) => who(e)) : [];

    return {
      title: clean(document.title), lang: document.documentElement.lang, viewport: document.querySelector('meta[name=viewport]')?.content ?? '',
      height: document.documentElement.scrollHeight, styles, paragraphs, headings, edges, gaps, heads, targets, images, wide, spill, buttons: O.buttons(),
    };
  };

  /* The numbered frames of a picture, for what is on the screen now. Drawn through properties, so that no page policy stops them. */
  O.mark = (marks) => {
    const root = document.createElement('div'), dress = (e, o) => { for (const [k, v] of Object.entries({ all: 'initial', position: 'fixed', 'box-sizing': 'border-box', ...o })) e.style.setProperty(k, v, 'important'); return e; };
    dress(root, { left: '0', top: '0', width: '0', height: '0', 'z-index': '2147483647', 'pointer-events': 'none' });
    root.popover = 'manual'; // above everything, dialogs included
    const used = [], frames = [];
    for (const m of [...marks].sort((a, b) => (a.level === b.level ? a.number - b.number : a.level === 'fault' ? 1 : -1))) {
      const e = O.els[m.id]; if (!e?.isConnected) continue;
      const { left, top, right, bottom } = tight(e);
      if (bottom < 4 || top > innerHeight - 4 || right - left < 1 || opacity(e) < 0.05) continue;
      const near = frames.find(({ m: n, r }) => n.number === m.number && Math.min(bottom, r.bottom) > Math.max(top, r.top) && left < r.right + 16 && right > r.left - 16); // small neighbours share one frame
      if (near) near.r = { left: Math.min(left, near.r.left), top: Math.min(top, near.r.top), right: Math.max(right, near.r.right), bottom: Math.max(bottom, near.r.bottom) };
      else frames.push({ m, r: { left, top, right, bottom } });
    }
    for (const { m, r } of frames) {
      const red = m.level === 'fault' ? '#C8102E' : '#0050B5', x = Math.max(1, r.left - 4), y = Math.max(1, r.top - 4);
      root.append(dress(document.createElement('div'), { left: `${x}px`, top: `${y}px`, width: `${Math.min(innerWidth - 1, r.right + 4) - x}px`, height: `${Math.min(innerHeight - 1, r.bottom + 4) - y}px`, border: `2px solid ${red}` }));
      const right = Math.min(innerWidth - 1, r.right + 4), left = x > 30, beside = left || right < innerWidth - 26, step = left ? -26 : beside ? 26 : -26;
      let tx = left ? x - 24 : beside ? right : right - 24, ty = beside ? y : Math.max(0, y - 22); // beside the frame when there is room, or else over its far corner, so that few words are covered
      while (used.some(([a, b]) => Math.abs(a - tx) < 25 && Math.abs(b - ty) < 23)) { if (tx + step >= 0 && tx + step <= innerWidth - 24) tx += step; else ty += 24; }
      used.push([tx, ty]);
      const tag = dress(document.createElement('div'), { left: `${tx}px`, top: `${ty}px`, 'min-width': '24px', height: '22px', padding: '0 4px', background: red, color: '#fff', font: '700 14px/22px Helvetica, Arial, sans-serif', 'text-align': 'center' });
      tag.textContent = m.number; root.append(tag);
    }
    document.documentElement.append(root); root.showPopover?.();
    root.style.setProperty('display', 'block', 'important');
    O.unmark = () => root.remove();
    return used.length;
  };
}
