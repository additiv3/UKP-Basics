import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, migrate } from '../src/core/store.js';
import { addXp, completeLesson, markRead, lessonSeen, levelInfo, scoreItem, streak, totalXp, dueIds, chapterStatus, recordGame, XP } from '../src/core/progress.js';
import { buildExport, mergeStates, parseImport } from '../src/core/exportimport.js';

test('level thresholds follow 1 + floor(sqrt(xp/40))', () => {
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(39).level, 1);
  assert.equal(levelInfo(40).level, 2);
  assert.equal(levelInfo(160).level, 3);
  assert.ok(levelInfo(100).fraction > 0 && levelInfo(100).fraction < 1);
});

test('streak counts consecutive days, stays alive until the end of today', () => {
  const s = defaultState();
  addXp(s, '2026-10-12', 10, 1);
  addXp(s, '2026-10-13', 10, 1);
  assert.equal(streak(s, '2026-10-13'), 2);
  assert.equal(streak(s, '2026-10-14'), 2); // yesterday active, today not yet
  assert.equal(streak(s, '2026-10-15'), 0); // gap
  addXp(s, '2026-10-14', 5, 1);
  assert.equal(streak(s, '2026-10-14'), 3);
});

test('scoring an item updates SM-2 state and XP; lessons award XP once', () => {
  const s = defaultState();
  scoreItem(s, 'k01.q01', 4, '2026-10-14', XP.quizFirst);
  assert.equal(s.items['k01.q01'].due, '2026-10-15');
  assert.equal(totalXp(s), 10);
  assert.deepEqual(dueIds(s, '2026-10-14'), []);
  assert.deepEqual(dueIds(s, '2026-10-15'), ['k01.q01']);
  assert.equal(completeLesson(s, 'k01.l01', '2026-10-14'), true);
  assert.equal(completeLesson(s, 'k01.l01', '2026-10-14'), false);
  assert.equal(totalXp(s), 10 + XP.lesson);
});

test('chapter status: planned, open, running, done; nothing is ever locked', () => {
  const s = defaultState();
  const ch = (id, lessons) => ({ id, lektionen: lessons.map((l) => ({ id: l, blocks: [] })) });
  const chapters = new Map([
    ['k01', ch('k01', ['k01.l01', 'k01.l02'])],
    ['k02', ch('k02', ['k02.l01'])],
  ]);
  const status = (id, voraussetzungen = []) => chapterStatus(s, { id, voraussetzungen }, chapters);
  assert.equal(status('k03'), 'geplant');
  assert.equal(status('k01'), 'offen');
  assert.equal(status('k02', ['k01']), 'offen'); // builds on k01, which nobody has opened yet
  markRead(s, 'k01.l01', '2026-10-14');
  assert.equal(status('k01'), 'laeuft');
  completeLesson(s, 'k01.l02', '2026-10-14'); // reading and answering both count
  assert.equal(status('k01'), 'fertig');
});

test('reading a lesson is noted once and pays no XP', () => {
  const s = defaultState();
  assert.equal(markRead(s, 'k01.l01', '2026-10-14'), true);
  assert.equal(markRead(s, 'k01.l01', '2026-10-20'), false);
  assert.equal(s.read['k01.l01'], '2026-10-14');
  assert.equal(totalXp(s), 0);
  assert.equal(lessonSeen(s, 'k01.l01'), true);
  assert.equal(lessonSeen(s, 'k01.l02'), false);
});

test('read lessons survive export and import, merging keeps the earlier date; files from before 0.11 still work', () => {
  const [a, b] = [defaultState(), defaultState()];
  markRead(a, 'k01.l01', '2026-10-14');
  markRead(b, 'k01.l01', '2026-10-12');
  markRead(b, 'k01.l02', '2026-10-13');
  const m = mergeStates(a, parseImport(JSON.stringify(buildExport(b, '0.11.0'))));
  assert.deepEqual(m.read, { 'k01.l01': '2026-10-12', 'k01.l02': '2026-10-13' });
  const old = buildExport(a, '0.10.0');
  delete old.data.read;
  assert.deepEqual(parseImport(JSON.stringify(old)).read, {});
});

test('progress of version 0.10 (with locks, without reading marks) is taken over', () => {
  const old = {
    schema: 1,
    profile: { created: '2026-11-20', lastExport: null },
    days: { '2026-12-23': { xp: 120, n: 14 } },
    items: {},
    lessons: { 'k07.l01': { done: '2026-12-20' } },
    unlocked: ['k07'],
    games: { liuplot: { best: 7, plays: 3 } },
    settings: { dailyGoal: 60, reviewBatch: 25, lang: 'en' },
  };
  const s = migrate(old);
  assert.equal(totalXp(s), 120);
  assert.equal(lessonSeen(s, 'k07.l01'), true);
  assert.equal(s.games.liuplot.best, 7);
  assert.deepEqual(s.settings, { dailyGoal: 60, reviewBatch: 25, lang: 'en', modus: 'lesen', pins: null });
  assert.equal('unlocked' in s, false);
});

test('export round-trips and import rejects foreign or broken files', () => {
  const s = defaultState();
  scoreItem(s, 'k01.q01', 4, '2026-10-14', 10);
  const text = JSON.stringify(buildExport(s, '0.1.0'));
  const back = parseImport(text);
  assert.equal(back.items['k01.q01'].due, '2026-10-15');
  assert.throws(() => parseImport('{nope'), /JSON/);
  assert.throws(() => parseImport(JSON.stringify({ app: 'Other', schema: 1, data: {} })), /UKP-Basics/);
  assert.throws(() => parseImport(JSON.stringify({ app: 'UKP-Basics', schema: 99, data: {} })), /neueren/);
  const bad = JSON.parse(text);
  bad.data.items.broken = { ef: 'x' };
  assert.equal(parseImport(JSON.stringify(bad)).items.broken, undefined);
});

test('merge keeps the more recently reviewed item and the larger day totals', () => {
  const a = defaultState();
  const b = defaultState();
  scoreItem(a, 'q1', 4, '2026-10-10', 10);
  scoreItem(b, 'q1', 5, '2026-10-12', 10);
  scoreItem(b, 'q2', 4, '2026-10-12', 10);
  const m = mergeStates(a, b);
  assert.equal(m.items.q1.last, '2026-10-12');
  assert.ok(m.items.q2);
  assert.equal(m.days['2026-10-10'].xp, 10);
  assert.equal(m.days['2026-10-12'].xp, 20);
});

test('game results pay XP only for points above the previous best', () => {
  const s = defaultState();
  const first = recordGame(s, 'zahlenblitz', 10, '2026-10-14', 2);
  assert.deepEqual([first.best, first.newBest, first.xp], [10, true, 20]);
  const worse = recordGame(s, 'zahlenblitz', 6, '2026-10-14', 2);
  assert.deepEqual([worse.best, worse.newBest, worse.xp], [10, false, 0]);
  const better = recordGame(s, 'zahlenblitz', 12, '2026-10-14', 2);
  assert.equal(better.xp, 4);
  assert.equal(s.games.zahlenblitz.plays, 3);
  assert.equal(totalXp(s), 24);
});

test('game bests survive export, import and merge', () => {
  const a = defaultState();
  recordGame(a, 'schwellenjaeger', 15, '2026-10-14');
  const b = defaultState();
  recordGame(b, 'schwellenjaeger', 20, '2026-10-13');
  recordGame(b, 'zahlenblitz', 7, '2026-10-13');
  const restored = parseImport(JSON.stringify(buildExport(b, '0.2.0')));
  assert.equal(restored.games.schwellenjaeger.best, 20);
  const merged = mergeStates(a, restored);
  assert.equal(merged.games.schwellenjaeger.best, 20);
  assert.equal(merged.games.zahlenblitz.best, 7);
});
