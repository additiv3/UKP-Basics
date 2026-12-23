// Interactive simulation block. block.modell selects src/sims/<modell>.js (exports meta, formel, aufgaben, mount).
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { formulaBox } from '../ui/formula.js';
import { tryCards } from '../ui/trycards.js';
import { t } from '../core/i18n.js';

async function loadSim(modell) {
  if (!/^[a-z0-9-]+$/.test(modell) || modell === 'kit') throw new Error('invalid model');
  return import(`../sims/${modell}.js`);
}

/** Full simulation card: title, formula, canvas + controls, experiment tasks. */
export async function simCard(modell, { titel, showTitle = true } = {}) {
  let mod;
  try {
    mod = await loadSim(modell);
  } catch {
    return h('div', { class: 'hint' }, t('Simulation „{m}" konnte nicht geladen werden.', { m: modell }));
  }
  const body = h('div', { class: 'sim-body' });
  mod.mount(body);
  return h(
    'div',
    { class: 'sim' },
    showTitle ? h('strong', { class: 'sim-title' }, titel ?? t(mod.meta.titel)) : null,
    ...[].concat(mod.formel ?? []).map((f) => formulaBox(f, 'small')),
    mod.aufgaben?.length ? tryCards(mod.aufgaben) : null,
    body,
  );
}

export async function render(block) {
  return simCard(block.modell, { titel: block.titel });
}
