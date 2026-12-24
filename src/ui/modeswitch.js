// How lessons open: as one page to read, or page by page with the questions in between. The choice is kept.
import { h } from './dom.js';
import { t } from '../core/i18n.js';
import * as store from '../core/store.js';
import { setQuery } from '../core/router.js';

const MODES = [
  { id: 'lesen', label: 'Lesen' },
  { id: 'fragen', label: 'Mit Fragen' },
];

export const lessonMode = () => (store.get().settings.modus === 'fragen' ? 'fragen' : 'lesen');

export function modeSwitch(app) {
  const now = lessonMode();
  const choose = (id) => () => {
    if (id === now) return;
    store.mutate((s) => {
      s.settings.modus = id;
    });
    setQuery({ b: app.passage()?.id }); // the other view opens at the same passage
    app.rerender();
  };
  return h('div', { class: 'segmented mode-switch', role: 'group', 'aria-label': t('Ansicht der Lektion') }, MODES.map((m) => h('button', { type: 'button', class: `seg ${m.id === now ? 'on' : ''}`, 'aria-pressed': String(m.id === now), onClick: choose(m.id) }, t(m.label))));
}
