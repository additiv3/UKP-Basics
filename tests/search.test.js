import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches, searchable } from '../src/core/search.js';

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
