// Start page: search over everything, last visited, the pinned topics, animations and all chapters at a glance.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../../core/i18n.js';
import * as store from '../../core/store.js';
import { recent } from '../../core/device.js';
import { shortTitle, passageHref } from '../../core/content.js';
import { langSwitch } from '../langswitch.js';
import { openCalculator } from '../calculator.js';
import { searchBox } from '../search.js';
import { topicTile, simTile, sectionHead } from '../tiles.js';
import { APP_VERSION } from '../../version.js';

const RECENT = 4;
const SIMS = 10;

/** Pages for looking things up that are not chapters. */
const REFERENCE = [
  { href: '#/formeln', label: 'Formeln', icon: 'sigma' },
  { href: '#/glossar', label: 'Glossar', icon: 'book' },
  { href: '#/konstanten', label: 'Konstanten', icon: 'list' },
  { href: '#/normen', label: 'Normen', icon: 'ruler' },
  { href: '#/quellen', label: 'Quellen', icon: 'quote' },
];

const referenceNav = () =>
  h(
    'nav',
    { class: 'reference', 'aria-label': t('Nachschlagen') },
    REFERENCE.map((r) => h('a', { href: r.href, html: `${icon(r.icon, 17)}${t(r.label)}` })),
    h('button', { type: 'button', onClick: () => openCalculator(), html: `${icon('calc', 17)}${t('Rechner')}` }),
  );

/** Topics on the start page: the own choice, else the suggestion of content/themen.json. */
export const pinnedTopics = (data) => (store.get().settings.pins ?? data.startTopics).map((id) => data.topics.get(id)).filter(Boolean);

/** A visited page with its current title: { icon, kicker?, title, href }, or null if it no longer exists. */
function visited({ path, block }, data) {
  const [, area, id, sub] = path.split('/');
  if (area === 'kapitel') {
    const entry = data.lessons.get(sub);
    return entry && { icon: 'book', kicker: id.toUpperCase(), title: entry.lesson.titel, href: passageHref({ ...entry, block: data.blocks.get(block)?.block }) };
  }
  if (area === 'thema') {
    const x = data.topics.get(id);
    return x && { icon: x.icon, title: x.titel, href: `#${path}` };
  }
  const s = data.labor.sims.find((x) => x.id === sub);
  return s && { icon: s.icon, title: s.titel, href: `#${path}` };
}

function recentRow(data) {
  const items = recent().map((r) => visited(r, data)).filter(Boolean).slice(0, RECENT);
  if (!items.length) return null;
  return h(
    'nav',
    { class: 'recent', 'aria-label': t('Zuletzt') },
    h('span', { class: 'recent-label' }, t('Zuletzt')),
    items.map((r) => h('a', { class: 'recent-item', href: r.href }, h('span', { html: icon(r.icon, 16) }), r.kicker ? h('b', {}, r.kicker) : null, h('span', { class: 'recent-title' }, r.title))),
  );
}

/** Animations: those of the pinned topics first, then the others. */
function simRow(data) {
  const models = pinnedTopics(data).flatMap((x) => x.zeigen.map((id) => data.blocks.get(id)?.block)).filter((b) => b?.typ === 'sim').map((b) => b.modell);
  const sims = [...new Set([...models, ...data.labor.sims.map((s) => s.id)])].map((id) => data.labor.sims.find((s) => s.id === id));
  return h('div', { class: 'tile-row' }, sims.slice(0, SIMS).map((s) => simTile(s)));
}

function chapterChips(data) {
  return data.index.stufen.map((stage) =>
    h(
      'section',
      { class: 'chapter-chips', dataset: { stage: stage.id } },
      h('h3', {}, stage.titel),
      data.index.kapitel.filter((k) => k.stufe === stage.id && data.chapters.has(k.id)).map((k) => h('a', { class: 'chapter-chip', href: `#/kapitel/${k.id}`, title: k.titel }, h('b', {}, k.id.toUpperCase()), shortTitle(k))),
    ),
  );
}

export async function render(_params, app) {
  const { data } = app;
  const pinned = pinnedTopics(data);
  const overview = h(
    'div',
    { class: 'home-body' },
    recentRow(data),
    referenceNav(),
    sectionHead(t('Das Wichtigste'), { href: '#/themen', label: t('Anpassen') }),
    pinned.length ? h('div', { class: 'tile-grid' }, pinned.map(topicTile)) : h('p', { class: 'hint' }, t('Noch kein Thema ausgewählt. Tippe bei einem Thema auf den Stern.')),
    h('a', { class: 'btn btn-ghost btn-wide more-topics', href: '#/themen' }, t('Alle {n} Themen', { n: data.topics.size })),
    sectionHead(t('Animationen'), { href: '#/labor', label: t('Alle {n}', { n: data.labor.sims.length }) }),
    simRow(data),
    sectionHead(t('Alle Kapitel ({n})', { n: data.chapters.size }), { href: '#/kapitel', label: t('Roter Faden') }),
    chapterChips(data),
    h('p', { class: 'hint center' }, `UKP-Basics ${APP_VERSION}`),
  );
  return h(
    'div',
    { class: 'page home' },
    h(
      'header',
      { class: 'hm-top' },
      h('img', { src: 'assets/brand/mark.svg', alt: '', width: 40, height: 40 }),
      h('span', { class: 'brand-name' }, 'UKP', h('b', {}, '-Basics')),
      h('span', { class: 'grow' }),
      langSwitch(app),
      h('a', { class: 'icon-btn', href: '#/einstellungen', 'aria-label': t('Einstellungen'), html: icon('gear', 22) }),
    ),
    searchBox(app, overview),
    overview,
  );
}
