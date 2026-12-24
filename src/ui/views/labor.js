// Labor: all animations, all pictures, the games and the calculator.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { figureThumb } from '../figure.js';
import * as store from '../../core/store.js';
import { visit } from '../../core/device.js';
import { lessonsWith, passageHref } from '../../core/content.js';
import { simCard } from '../../blocks/sim.js';
import { gameCard } from '../../blocks/spiel.js';
import { supNum } from '../../sims/kit.js';
import { openCalculator, calcButton } from '../calculator.js';
import { langSwitch } from '../langswitch.js';
import { simTile, topicTile, lessonLink, pageTop } from '../tiles.js';
import { CONSTANTS, PREFIXES, formatResult } from '../../core/calc.js';
import { t, getLang } from '../../core/i18n.js';

/* ---------- animations ---------- */

const SIM_GROUPS = [
  { id: 'abtrag', label: 'Abtrag' },
  { id: 'strahl', label: 'Strahl und Puls' },
  { id: 'material', label: 'Licht im Material' },
  { id: 'anlage', label: 'Anlage und Messen' },
  { id: 'packaging', label: 'Packaging' },
];

const simList = ({ data }) =>
  SIM_GROUPS.map((g) =>
    h(
      'section',
      { class: 'sim-section' },
      h('h2', {}, t(g.label)),
      h('div', { class: 'tile-grid' }, data.labor.sims.filter((s) => s.gruppe === g.id).map((s) => simTile(s, t('Kapitel {k}', { k: s.kapitel.toUpperCase() })))),
    ),
  );

/** Page with one animation or game: way back and calculator above it, below it where to read on. */
const labPage = (section, card, ...more) => h('div', { class: 'page' }, pageTop(`#/labor/${section}`, t('Labor'), calcButton()), card, more);

export async function renderSimPage({ id }, app) {
  const { data } = app;
  const shows = (b) => b?.typ === 'sim' && b.modell === id;
  const card = await simCard(id, data);
  visit(`/labor/sim/${id}`);
  const topics = [...data.topics.values()].filter((x) => x.zeigen.some((b) => shows(data.blocks.get(b)?.block)));
  const lessons = lessonsWith(data, shows);
  return labPage(
    'sims',
    card,
    topics.length ? h('section', {}, h('h2', {}, t('Zum Thema')), h('div', { class: 'tile-grid' }, topics.map(topicTile))) : null,
    lessons.length ? h('section', { class: 'link-list' }, h('h2', {}, t('Genauer nachlesen')), lessons.map(lessonLink)) : null,
  );
}

/* ---------- pictures ---------- */

function gallery({ data }) {
  const seen = new Set();
  const figures = [...data.blocks.values()].filter(({ block: b }) => b.typ === 'bild' && !seen.has(b.figur ?? b.src) && seen.add(b.figur ?? b.src));
  const shot = (entry) => h('figure', { class: 'shot' }, figureThumb(entry.block), h('a', { class: 'shot-src', href: passageHref(entry) }, `${entry.chapter.id.toUpperCase()} · ${entry.lesson.titel}`));
  return data.index.stufen
    .map((stage) => ({ stage, shots: figures.filter((e) => data.index.kapitel.find((k) => k.id === e.chapter.id).stufe === stage.id) }))
    .filter((g) => g.shots.length)
    .map((g) => h('section', { class: 'sim-section' }, h('h2', {}, g.stage.titel), h('div', { class: 'shots' }, g.shots.map(shot))));
}

/* ---------- games ---------- */

const gameList = ({ data }) =>
  h(
    'div',
    { class: 'tile-grid' },
    data.labor.spiele.map((g) => {
      const best = store.get().games[g.id]?.best;
      return h(
        'a',
        { class: 'tile game', href: `#/labor/spiel/${g.id}` },
        h('span', { class: 'tile-ic', html: icon(g.icon, 22) }),
        h('strong', { class: 'tile-title' }, g.titel),
        h('span', { class: 'tile-kurz' }, g.kurz),
        h('span', { class: 'tile-foot' }, best ? t('Bestwert {n}', { n: best }) : t('Noch nicht gespielt')),
      );
    }),
  );

export const renderGamePage = async ({ id }, app) => labPage('spiele', await gameCard(id, app.data));

/* ---------- calculator ---------- */

const calcTab = () => [
  h('p', { class: 'lead' }, t('Wissenschaftlicher Taschenrechner mit Konstanten und SI-Vorsätzen, auch offline. In Rechenaufgaben übernimmst du das Ergebnis direkt in die Antwort.')),
  h('button', { type: 'button', class: 'btn btn-primary btn-wide', onClick: () => openCalculator(), html: `${icon('calc', 20)} ${t('Taschenrechner öffnen')}` }),
  h('h2', {}, t('Konstanten im Rechner')),
  h('div', { class: 'const-grid' }, CONSTANTS.map((c) => h('div', { class: 'const' }, h('span', { class: 'const-sym' }, c.sym), h('span', { class: 'const-name' }, t(c.name)), h('strong', { class: 'const-val' }, formatResult(Number(c.value), getLang() === 'en' ? '.' : ','))))),
  h('h2', {}, t('SI-Vorsätze')),
  h('div', { class: 'chips' }, PREFIXES.map(([p, e]) => h('span', { class: 'chip' }, `${p} = 10${supNum(e)}`))),
  h('p', { class: 'hint' }, t('Tipp: Rechenaufgaben zum Üben gibt es in der Rechenwerkstatt unter Spiele.')),
];

/* ---------- the tab ---------- */

const SECTIONS = [
  { id: 'sims', label: 'Animationen', body: simList },
  { id: 'bilder', label: 'Bilder', body: gallery },
  { id: 'spiele', label: 'Spiele', body: gameList },
  { id: 'rechner', label: 'Rechner', body: calcTab },
];

export async function render({ bereich }, app) {
  const open = SECTIONS.find((s) => s.id === bereich) ?? SECTIONS[0];
  return h(
    'div',
    { class: 'page' },
    h('div', { class: 'row-between' }, h('h1', {}, t('Labor')), langSwitch(app)),
    h('nav', { class: 'segmented wide', 'aria-label': t('Labor') }, SECTIONS.map((s) => h('a', { class: `seg ${s === open ? 'on' : ''}`, href: `#/labor/${s.id}`, 'aria-current': s === open ? 'page' : null }, t(s.label)))),
    open.body(app),
  );
}
