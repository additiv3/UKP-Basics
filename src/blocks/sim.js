// Interactive simulation block: block.modell selects src/sims/<modell>.js (exports formel, aufgaben, mount).
// Its title and short text live in content/labor.json.
import { h } from '../ui/dom.js';
import { formulaBox } from '../ui/formula.js';
import { tryCards } from '../ui/trycards.js';
import { t } from '../core/i18n.js';

/** Full simulation card: title, formula, tasks to try, canvas and controls. */
export async function simCard(modell, data, { titel, showTitle = true } = {}) {
  const entry = data.labor.sims.find((s) => s.id === modell);
  let sim;
  try {
    sim = await import(`../sims/${entry.id}.js`);
  } catch {
    return h('div', { class: 'hint' }, t('Simulation „{m}" konnte nicht geladen werden.', { m: modell }));
  }
  const body = h('div', { class: 'sim-body' });
  sim.mount(body);
  return h(
    'div',
    { class: 'sim' },
    showTitle ? h('strong', { class: 'sim-title' }, titel ?? entry.titel) : null,
    [sim.formel ?? []].flat().map((f) => formulaBox(f, 'small')),
    sim.aufgaben?.length ? tryCards(sim.aufgaben) : null,
    body,
  );
}

export const render = (block, { data }) => simCard(block.modell, data, { titel: block.titel });
