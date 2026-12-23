#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const HELP = `offtrue <address, page, or folder> [more of them] [options]

  --lang en|fr          the language of the report (en)
  --at 1440x900,390x844 the screens to look from
  --out offtrue-report  the folder for the report and the pictures
  --json                write report.json as well
  --config offtrue.json limits, checks to leave out, elements to ignore
  --fail-on fault       when to end in failure: fault, advice, or never
  --wait 300            milliseconds to give the page once it has loaded
  --no-pictures         words only
  --browser <path>      which browser to use; Chrome, Edge, or Chromium is found on its own
  --help                this text

  offtrue https://example.com --lang fr
  offtrue dist/index.html --at 390x844 --fail-on never
`;
const stop = (m, code = 2) => { process.stderr.write(`offtrue: ${m}\n`); process.exit(code); };
if (+process.versions.node.split('.')[0] < 22) stop('Node 22 or later is needed');

let o, addresses;
try {
  ({ values: o, positionals: addresses } = parseArgs({
    allowPositionals: true, allowNegative: true,
    options: {
      lang: { type: 'string', default: 'en' }, at: { type: 'string' }, out: { type: 'string', default: 'offtrue-report' }, config: { type: 'string' }, 'fail-on': { type: 'string', default: 'fault' },
      wait: { type: 'string', default: '300' }, browser: { type: 'string' }, json: { type: 'boolean' }, pictures: { type: 'boolean', default: true }, help: { type: 'boolean', short: 'h' },
    },
  }));
} catch (e) { stop(e.message); }
if (o.help || !addresses.length) { process.stdout.write(HELP); process.exit(0); }
if (!['en', 'fr'].includes(o.lang)) stop('--lang is en or fr');
if (!['fault', 'advice', 'never'].includes(o['fail-on'])) stop('--fail-on is fault, advice, or never');

let config = {};
const file = o.config ?? (existsSync('offtrue.json') ? 'offtrue.json' : null);
if (file) try { config = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { stop(`${file} cannot be read: ${e.message}`); }
const { LIMITS, CHECKS } = await import('../src/judge.js');
for (const k of Object.keys(config)) if (!['limits', 'off', 'ignore', 'at'].includes(k)) stop(`${file}: "${k}" is unknown; there are limits, off, ignore, and at`);
for (const k of Object.keys(config.limits ?? {})) if (!(k in LIMITS)) stop(`${file}: the limit "${k}" is unknown; there are ${Object.keys(LIMITS).join(', ')}`);
for (const k of config.off ?? []) if (!CHECKS.includes(k.split('.')[0])) stop(`${file}: the check "${k}" is unknown; there are ${CHECKS.join(', ')}`);

const sizes = (o.at ?? config.at ?? '1440x900,390x844').split(',').map((s) => { const m = s.trim().match(/^(\d{3,4})x(\d{3,4})$/); if (!m) stop(`"${s}" is not a screen; write it 1440x900`); return { width: +m[1], height: +m[2] }; });

try {
  const { check } = await import('../src/check.js'), { markdown, json } = await import('../src/report.js');
  const result = await check(addresses, { sizes, limits: config.limits, off: config.off ?? [], ignore: config.ignore ?? [], wait: +o.wait || 0, browser: o.browser, pictures: o.pictures });
  mkdirSync(o.out, { recursive: true });
  const saved = result.pages.map((p, n) => p.screens.map((s) => s.pictures.map((k, i) => {
    const name = `${result.pages.length > 1 ? `${n + 1}-` : ''}${s.size.width}x${s.size.height}${s.pictures.length > 1 ? `-${i + 1}` : ''}.jpg`;
    writeFileSync(join(o.out, name), k.data); return name;
  })));
  const report = markdown(result, { lang: o.lang, pictures: (n, i) => saved[n][i] });
  writeFileSync(join(o.out, 'report.md'), report);
  if (o.json) writeFileSync(join(o.out, 'report.json'), json(result));

  const { LANGUAGES, spaced } = await import('../src/words.js'), w = LANGUAGES[o.lang], tidy = o.lang === 'fr' ? spaced : (t) => t;
  let faults = 0, advice = 0;
  for (const p of result.pages) for (const s of p.screens) {
    process.stdout.write(`\n${p.address}  ${s.size.width} x ${s.size.height}\n`);
    for (const k of s.problems) { if (k.level === 'fault') faults++; else advice++; process.stdout.write(tidy(`  ${k.level === 'fault' ? 'x' : '-'} ${w.problems[`${k.check}.${k.key}`](k.data)[0]}\n`)); }
    if (!s.problems.length) process.stdout.write(`  ${w.none}\n`);
  }
  process.stdout.write(`\n${resolve(o.out, 'report.md')}\n`);
  process.exitCode = (o['fail-on'] !== 'never' && faults) || (o['fail-on'] === 'advice' && advice) ? 1 : 0;
} catch (e) { stop(e.message); }
