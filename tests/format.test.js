import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plainNum, parseNumber, sci } from '../src/core/format.js';
import { setLang } from '../src/core/i18n.js';
import { zoomAt } from '../src/ui/panzoom.js';
import { bestPassage, readingBlocks } from '../src/core/readup.js';

test('plainNum: no thousands separator that could be read as a decimal sign', () => {
  assert.equal(plainNum(1030, 4), '1030');
  assert.equal(plainNum(50000), '50\u202f000');
  assert.equal(plainNum(-0.25), '−0,25');
  setLang('en');
  assert.equal(plainNum(-0.25), '−0.25');
  assert.equal(plainNum(50000), '50\u202f000');
  setLang('de');
});

test('numbers shown by the app can be typed back in', () => {
  for (const x of [1030, 50000, 0.0125, -3.5, 1.2e13]) assert.equal(parseNumber(Math.abs(x) < 1e6 ? plainNum(x, 6) : String(x)), x);
  assert.equal(parseNumber('37 000'), 37000);
  assert.ok(sci(1.2e13).includes('10'));
});

test('zoomAt: the point under the finger stays where it is', () => {
  const from = { s: 1.5, x: -40, y: 12 };
  const to = zoomAt(from, 3, 120, 200);
  const under = (v) => [(120 - v.x) / v.s, (200 - v.y) / v.s];
  under(from).forEach((v, i) => assert.ok(Math.abs(v - under(to)[i]) < 1e-9));
});

test('bestPassage: points to a reading block of the lesson for every question', () => {
  const index = JSON.parse(readFileSync(new URL('../content/index.json', import.meta.url), 'utf8'));
  let checked = 0;
  for (const k of index.kapitel.filter((x) => x.datei)) {
    const chapter = JSON.parse(readFileSync(new URL(`../content/${k.datei}`, import.meta.url), 'utf8'));
    for (const lesson of chapter.lektionen) {
      const n = readingBlocks(lesson).length;
      if (!n) continue;
      for (const q of lesson.blocks.filter((b) => b.typ === 'quiz' || b.typ === 'karte')) {
        const i = bestPassage(lesson, q);
        assert.ok(Number.isInteger(i) && i >= 0 && i < n, `${q.id}: ${i}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 500);
});
