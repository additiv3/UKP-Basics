import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route, match, pathOf } from '../src/core/router.js';

test('addresses: fixed parts win in the order they were registered, parameters are decoded', () => {
  route('/labor/sim/:id', 'sim', 'labor');
  route('/labor/:bereich', 'labor', 'labor');
  route('/kapitel/:id/:lektion', 'lesson', 'kapitel');
  assert.deepEqual(match('/labor/sim/gauss'), { view: 'sim', tab: 'labor', params: { id: 'gauss' } });
  assert.deepEqual(match('/labor/bilder').params, { bereich: 'bilder' });
  assert.deepEqual(match('/kapitel/k07/k07.l02').params, { id: 'k07', lektion: 'k07.l02' });
  assert.equal(match('/gibt/es/hier/nicht'), null);
});

test('the path of an address leaves the query out', () => {
  assert.equal(pathOf('#/kapitel/k07/k07.l02?b=k07.l02.b04'), '/kapitel/k07/k07.l02');
  assert.equal(pathOf('#/'), '/');
  assert.equal(pathOf(''), '/');
});
