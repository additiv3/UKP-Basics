// Game block: block.spiel selects src/games/<spiel>.js (exports mount(root, ctx)). Its title lives in content/labor.json.
import { h } from '../ui/dom.js';
import * as store from '../core/store.js';
import { recordGame } from '../core/progress.js';
import { toDay } from '../core/dates.js';
import { t } from '../core/i18n.js';

export async function gameCard(id, data, { showTitle = true } = {}) {
  const entry = data.labor.spiele.find((g) => g.id === id);
  let game;
  try {
    game = await import(`../games/${entry.id}.js`);
  } catch {
    return h('div', { class: 'hint' }, t('Spiel „{m}" konnte nicht geladen werden.', { m: id }));
  }
  const best = h('span', { class: 'chip' });
  const showBest = () => {
    const b = store.get().games[id]?.best ?? 0;
    best.textContent = b ? t('Bestwert {n}', { n: b }) : t('Noch kein Bestwert');
  };
  showBest();
  const body = h('div', { class: 'game' });
  game.mount(body, {
    record(score) {
      let res;
      store.mutate((s) => {
        res = recordGame(s, id, score, toDay());
      });
      showBest();
      return res;
    },
  });
  return h('div', { class: 'sim game-card' }, showTitle ? h('div', { class: 'sim-head' }, h('strong', { class: 'sim-title' }, entry.titel), best) : null, body);
}

export const render = (block, { data }) => gameCard(block.spiel, data);
