import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../src/core/store.js';
import { scoreItem, weakIds, weakness } from '../src/core/progress.js';
import { GRADE } from '../src/core/sm2.js';
import { suggestGrade, scoreQuizAnswer, scoreCard } from '../src/blocks/scoring.js';
import { parsePack, PACK_FORMAT } from '../src/core/pack.js';

test('weak spots: only items with a lapse that are not mature, weakest first', () => {
  const s = store.defaultState();
  scoreItem(s, 'k01.q01', GRADE.good, '2026-12-01', 0); // never wrong
  scoreItem(s, 'k01.q02', GRADE.again, '2026-12-01', 0); // wrong once, last answer wrong
  scoreItem(s, 'k01.q03', GRADE.again, '2026-12-01', 0);
  scoreItem(s, 'k01.q03', GRADE.good, '2026-12-01', 0); // wrong, then right
  scoreItem(s, 'k01.q04', GRADE.again, '2026-12-01', 0);
  scoreItem(s, 'k01.q04', GRADE.again, '2026-12-01', 0); // wrong twice
  assert.equal(weakness(s.items['k01.q01']), 0);
  assert.deepEqual(weakIds(s), ['k01.q04', 'k01.q02', 'k01.q03']);
  s.items['k01.q03'].int = 30; // mature again: no longer a weak spot
  assert.deepEqual(weakIds(s), ['k01.q04', 'k01.q02']);
});

test('practice round: new questions enter the repetition, known ones keep their schedule unless they are missed', () => {
  store.init();
  const ctx = { mode: 'practice' };
  const item = (id) => store.get().items[id];
  assert.deepEqual(scoreQuizAnswer('k01.q01', true, ctx, 1, {}), { xp: 10, counted: true });
  assert.deepEqual(scoreCard('k01.c01', GRADE.easy, ctx, {}), { xp: 5, counted: true });
  assert.ok(item('k01.q01').due && item('k01.c01').due);
  const before = { ...item('k01.q01') };
  assert.deepEqual(scoreQuizAnswer('k01.q01', true, ctx, 1, { known: true }), { xp: 1, counted: false });
  assert.deepEqual(item('k01.q01'), before);
  assert.equal(scoreQuizAnswer('k01.q01', false, ctx, 1, { known: true }).counted, true);
  assert.equal(item('k01.q01').lapses, 1);
});

test('explain cards suggest a grade from the ticked key points', () => {
  assert.equal(suggestGrade(3, 3), GRADE.good);
  assert.equal(suggestGrade(2, 3), GRADE.hard);
  assert.equal(suggestGrade(1, 3), GRADE.again);
  assert.equal(suggestGrade(0, 0), null);
});

const pack = (over = {}) =>
  JSON.stringify({
    format: PACK_FORMAT,
    stufe: { id: 'P', titel: 'Dein Labor' },
    kapitel: [{ id: 'p01', titel: 'T', ziele: ['z'], lektionen: [{ id: 'p01.l01', titel: 'L', blocks: [{ id: 'p01.q01', typ: 'karte', vorne: 'a', hinten: 'b' }] }] }],
    ...over,
  });

test('content packs: format, stage and id prefixes are checked', () => {
  assert.equal(parsePack(pack()).kapitel[0].id, 'p01');
  assert.throws(() => parsePack('{'), /kein gültiges JSON/);
  assert.throws(() => parsePack(pack({ format: 'x' })), /kein Inhaltspaket/);
  assert.throws(() => parsePack(pack({ stufe: { id: 'p1', titel: 'x' } })), /Etappe/);
  const bad = JSON.parse(pack());
  bad.kapitel[0].lektionen[0].blocks[0].id = 'k01.q01'; // would collide with a public id
  assert.throws(() => parsePack(JSON.stringify(bad)), /ungültig/);
  bad.kapitel[0].id = 'k99';
  assert.throws(() => parsePack(JSON.stringify(bad)), /Kapitel-ID/);
});
