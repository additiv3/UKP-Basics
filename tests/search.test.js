import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches, searchable, rank, suggest, plainText, snippet } from '../src/core/search.js';

test('search ignores case, accents and the order of the words', () => {
  const text = searchable('García-Lechuga et al. 2023: Wavelength-Independent Performance');
  assert.ok(matches(text, 'garcia 2023'));
  assert.ok(matches(text, 'WAVELENGTH garcía'));
  assert.ok(!matches(text, 'garcia 2024'));
});

test('an empty query and stray blanks match everything', () => {
  assert.ok(matches(searchable('Rückseitenabtrag'), ''));
  assert.ok(matches(searchable('Rückseitenabtrag'), ' rück '));
});

test('umlauts, indices and Greek letters can be typed the easy way', () => {
  const text = searchable('Überlapp, Strahlqualität M², Radius w₀, Eindringtiefe δ');
  for (const q of ['ueberlapp', 'uberlapp', 'qualitaet', 'm2', 'w0', 'delta', 'δ']) assert.ok(matches(text, q), q);
  assert.ok(matches(searchable('Steuerung'), 'steuerung')); // "ue" that is no umlaut
});

const entry = (title, { tags = '', text = '', weight } = {}) => ({ name: title, title: searchable(title), tags: searchable(tags), text: searchable(text), weight });
const names = (list, q) => rank(list, q).map((x) => x.entry.name);

test('ranking: whole title, whole word, compound with this head, start of a word, tag, text', () => {
  const list = [entry('Krater', { text: 'über der Schwelle' }), entry('Liu', { tags: 'Schwelle' }), entry('Schwellenjäger'), entry('Ablationsschwelle'), entry('Die Schwelle messen'), entry('Schwelle')];
  assert.deepEqual(names(list, 'schwelle'), ['Schwelle', 'Die Schwelle messen', 'Ablationsschwelle', 'Schwellenjäger', 'Liu', 'Krater']);
  assert.deepEqual(names(list, 'schwelle messen'), ['Die Schwelle messen']);
  assert.deepEqual(names(list, 'fluenz'), []);
  assert.deepEqual(names(list, '  '), []);
});

test('typos: the closest known word is suggested, known words stay', () => {
  const list = [entry('Ablationsschwelle'), entry('Schwelle messen'), entry('Rauheit'), entry('Chirp')];
  assert.equal(suggest(list, 'schwlele messen'), 'schwelle messen');
  assert.equal(suggest(list, 'rauhiet'), 'rauheit');
  assert.equal(suggest(list, 'rauheit'), null);
  assert.equal(suggest(list, 'xyzxyz'), null);
});

test('content markup becomes plain text; formulas become what you would type', () => {
  const name = (id) => ({ fluenz: 'Fluenz' })[id];
  assert.equal(plainText('Die [[fluenz]] $F_\\mathrm{th}$ ist **wichtig**, siehe [[fluenz|hier]].', name), 'Die Fluenz Fth ist wichtig, siehe hier.');
  assert.equal(plainText('$F=\\frac{E}{\\pi w_0^2}$'), 'F=E/π w02');
  assert.equal(plainText('- eins\n- *zwei*'), 'eins zwei');
});

test('snippet: a window around the hit, marked with its original spelling', () => {
  const text = `${'x '.repeat(100)}Die Wärmediffusionslänge wächst mit der Wurzel der Zeit. ${'y '.repeat(100)}`;
  const runs = snippet(text, 'warmediffusionslange');
  assert.deepEqual(runs.filter(([, hit]) => hit).map(([s]) => s), ['Wärmediffusionslänge']);
  assert.ok(runs.map(([s]) => s).join('').length < 200);
  assert.equal(snippet(text, 'fehlt'), null);
});
