import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { inline, rich, sub, tex } from '../src/core/richtext.js';
import { setLang } from '../src/core/i18n.js';

// without KaTeX (as here) a formula is rendered as <code>latex</code>
test('markup: bold, italics, code, glossary link, escaping', () => {
  assert.equal(inline('**fett** und *kursiv*'), '<strong>fett</strong> und <em>kursiv</em>');
  assert.equal(inline('Schlüssel `autor_2024*a*`'), 'Schlüssel <span class="unit"><code>autor_2024*a*</code></span>');
  assert.equal(inline('[[tgv|Glasdurchkontakt]]'), '<a class="gl" href="#/glossar/tgv">Glasdurchkontakt</a>');
  assert.equal(inline('a < b & c'), 'a &lt; b &amp; c');
});

const unit = (before, latex, after = '') => `<span class="unit">${before}<code>${latex}</code>${after}</span>`;

test('bold and italics may contain formulas and code', () => {
  assert.equal(inline('**$F$ ist die Mittelfluenz**'), `<strong>${unit('', 'F')} ist die Mittelfluenz</strong>`);
  assert.equal(inline('*mit `code` darin*'), `<em>mit ${unit('', 'code')} darin</em>`);
  assert.equal(inline('$a*b$ und $c*d$'), `${unit('', 'a*b')} und ${unit('', 'c*d')}`);
});

test('brackets and punctuation stay with the formula they touch', () => {
  assert.equal(inline('Fokus ($w_0$), dann $F$.'), `Fokus ${unit('(', 'w_0', '),')} dann ${unit('', 'F', '.')}`);
  assert.equal(inline('der $1/e^2$-Radius'), `der ${unit('', '1/e^2', '-')}Radius`);
  assert.equal(inline('"$x$"'), unit('&quot;', 'x', '&quot;'));
});

test('paragraphs, lists and indices in labels', () => {
  assert.equal(rich(['eins', '- a\n- b']), '<p>eins</p><ul><li>a</li><li>b</li></ul>');
  assert.equal(sub('F_th in J/cm²'), 'F<sub>th</sub> in J/cm²');
});

const inEnglish = (fn) => {
  setLang('en');
  try {
    return fn();
  } finally {
    setLang('de');
  }
};

test('formulas follow the language: decimal separator and words', () => {
  assert.equal(tex('K_\\text{Gauß}\\approx0.441'), 'K_\\text{Gauß}\\approx0{,}441');
  assert.equal(inEnglish(() => tex('K_\\text{Gauß}\\approx0{,}441')), 'K_\\text{Gauss}\\approx0.441');
  assert.equal(inEnglish(() => tex('P_\\mathrm{ges}')), 'P_\\mathrm{tot}');
});

test('no German word is left in an English formula', () => {
  // names, abbreviations and words that read the same in both languages; anything new belongs here or into FORMULA_WORDS
  const SAME = new Set('max min avg peak sech rep out opt top bot mod unmod seq spot eff mrad DNP PB BPP MRR Str Via Plasma Rate kHz MHz THz'.split(' '));
  const latex = [];
  const collect = (o) => {
    if (Array.isArray(o)) o.forEach(collect);
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) k === 'latex' ? latex.push(v) : collect(v);
  };
  for (const f of readdirSync('content/chapters')) collect(JSON.parse(readFileSync(`content/chapters/${f}`, 'utf8')));
  collect(JSON.parse(readFileSync('content/referenz.json', 'utf8')));
  const words = inEnglish(() => latex.map(tex)).flatMap((l) => [...l.matchAll(/\\(?:text|mathrm)\{([^{}]*)\}/g)].flatMap((m) => m[1].match(/[A-Za-zÄÖÜäöüß]{3,}/g) ?? []));
  const english = /^(edge|area|track|focus|tot|crit|Gauss|avalanche|photoionization|recombination|mean|fluence)$/;
  assert.ok(latex.length > 60);
  assert.deepEqual([...new Set(words)].filter((w) => !SAME.has(w) && !english.test(w)), []);
});

test('no content text shows raw markup', () => {
  const skip = new Set(['latex', 'id', 'figur', 'src', 'f', 'plot', 'doi', 'url', 'quelle', 'refs']);
  const bad = [];
  const walk = (o, where, key) => {
    if (typeof o === 'string') {
      const text = inline(o).replace(/<code>.*?<\/code>/gs, '');
      if (/\*\*|`|\[\[|\]\]|\$|(^|\s)\*\S/.test(text)) bad.push(`${where} ${key}: ${o.slice(0, 80)}`);
    } else if (Array.isArray(o)) o.forEach((x) => walk(x, where, key));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!skip.has(k)) walk(v, o.id ?? where, k);
  };
  for (const dir of ['content/chapters', 'content/en/chapters'])
    for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url))) walk(JSON.parse(readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8')), f, '');
  for (const f of ['content/glossar.json', 'content/en/glossar.json']) walk(JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), f, '');
  assert.deepEqual(bad, []);
});
