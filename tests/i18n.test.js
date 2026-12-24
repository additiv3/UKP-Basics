// Every German UI string in the code and every free-text source in the content needs an English entry in src/i18n/en.js.
// Static scan: literals in t('…'), t(x ? '…' : '…'), note('…'), subhead('…'), label/title fields, error messages, the tasks of
// simulations and lists of words (const NAMES = { a: 'Wort' }).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import EN from '../src/i18n/en.js';

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const LIT = "'((?:[^'\\\\\\n]|\\\\.)*)'";
const PATTERNS = [
  new RegExp(`\\bt\\(\\s*${LIT}`, 'g'),
  new RegExp(`\\b(?:note|subhead)\\(\\s*${LIT}`, 'g'),
  /\bnew Error\('([^' ]+ [^']*)'/g,
  new RegExp(`\\bt\\([^()'?]*\\?\\s*${LIT}`, 'g'),
  new RegExp(`\\bt\\([^()'?]*\\?\\s*'[^']*'\\s*:\\s*${LIT}`, 'g'),
  new RegExp(`\\b(?:label|titel|kurz|text|value|hinweis|lead|xlabel|ylabel|tip)\\s*:\\s*${LIT}`, 'g'),
];
const unescape = (s) => s.replace(/\\(['"\\])/g, '$1');
// symbols, units and formulas look the same in both languages
const needsWords = (s) => !s.startsWith('<') && /[A-Za-zÄÖÜäöüß]{3}/.test(s.replace(/\$[^$]*\$/g, ''));
const SAME = new Set(['UKP', 'UKP-Basics', 'Vocabulary', 'Gauss']);

test('UI strings in the code have an English entry', () => {
  const missing = [];
  for (const file of walk('src').filter((f) => f.endsWith('.js') && !f.includes('i18n'))) {
    const src = readFileSync(file, 'utf8');
    const found = PATTERNS.flatMap((re) => [...src.matchAll(re)].map((m) => m[1]));
    const tasks = /export const aufgaben = \[([\s\S]*?)\n\];/.exec(src);
    if (tasks) found.push(...[...tasks[1].matchAll(new RegExp(`^\\s*${LIT},?$`, 'gm'))].map((m) => m[1]));
    for (const [, list] of src.matchAll(/\bconst [A-Z_]+ = [[{]([^\]}]*)[\]}];/g)) found.push(...[...list.matchAll(/(?:^|[:,[]\s*)'([A-ZÄÖÜ][^'\\\n]{2,})'/g)].map((m) => m[1]));
    for (const raw of new Set(found)) {
      const key = unescape(raw);
      if (needsWords(key) && !SAME.has(key) && EN[key] === undefined) missing.push(`${file}: ${key}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('the English texts hold nothing that is not used any more', () => {
  const src = walk('src').filter((f) => f.endsWith('.js') && !f.includes('i18n')).map((f) => readFileSync(f, 'utf8')).join('\n');
  const content = [...walk('content/chapters'), 'content/glossar.json', 'content/themen.json'].map((f) => readFileSync(f, 'utf8')).join('\n');
  const used = (key) => unescape(src).includes(key) || content.includes(JSON.stringify(key).slice(1, -1));
  assert.deepEqual(Object.keys(EN).filter((key) => !used(key)), []);
});

test('free-text sources in the content have an English entry', () => {
  const ids = new Set(JSON.parse(readFileSync('content/quellen.json', 'utf8')).quellen.map((q) => q.id));
  const refs = new Set();
  const collect = (x) => {
    if (Array.isArray(x)) x.forEach(collect);
    else if (x && typeof x === 'object') {
      if (typeof x.quelle === 'string') refs.add(x.quelle);
      Object.values(x).forEach(collect);
    }
  };
  for (const file of [...walk('content/chapters'), 'content/glossar.json', 'content/themen.json']) collect(JSON.parse(readFileSync(file, 'utf8')));
  assert.deepEqual([...refs].filter((r) => !ids.has(r) && EN[r] === undefined), []);
});
