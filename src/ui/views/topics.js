// Topics: one page per topic with the short answer, formula, picture and animation, and links to read on.
// The list shows all topics by group; the stars choose the ones on the start page.
import { h, toast } from '../dom.js';
import { icon } from '../icons.js';
import { rich } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';
import * as store from '../../core/store.js';
import { visit } from '../../core/device.js';
import { lessonItemIds } from '../../core/progress.js';
import { renderBlocks } from '../../blocks/registry.js';
import { langSwitch } from '../langswitch.js';
import { topicTile, lessonLink, pageTop } from '../tiles.js';
import { pinnedTopics } from './home.js';

/* ---------- choice for the start page ---------- */

const isPinned = (data, id) => pinnedTopics(data).some((x) => x.id === id);

function togglePin(data, id) {
  const now = pinnedTopics(data).map((x) => x.id);
  store.mutate((s) => {
    s.settings.pins = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
  });
  return !now.includes(id);
}

function pinButton(data, x) {
  const btn = h('button', {
    type: 'button',
    class: 'pin',
    onClick: () => {
      toast(togglePin(data, x.id) ? t('Steht jetzt auf der Startseite.') : t('Von der Startseite genommen.'));
      draw();
    },
  });
  function draw() {
    const on = isPinned(data, x.id);
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? t('{x} von der Startseite nehmen', { x: x.titel }) : t('{x} auf die Startseite', { x: x.titel }));
    btn.innerHTML = icon('star', 20);
  }
  draw();
  return btn;
}

export async function renderList(_params, app) {
  const { data } = app;
  return h(
    'div',
    { class: 'page' },
    pageTop('#/', t('Start'), langSwitch(app)),
    h('h1', {}, t('Themen')),
    h('p', { class: 'lead' }, t('Jedes Thema auf einer Seite: Erklärung, Formel, Bild und Animation. Der Stern legt fest, was auf der Startseite steht.')),
    data.topicGroups.map((g) => h('section', {}, h('h2', {}, g.titel), h('div', { class: 'tile-grid' }, g.topics.map((x) => h('div', { class: 'pinned-tile' }, topicTile(x), pinButton(data, x)))))),
  );
}

/* ---------- one topic ---------- */

const KINDS = { formel: 'Formel', bild: 'Bild', sim: 'Animation', spiel: 'Spiel', rechner: 'Rechner' };

/** Headings above the shown blocks: a formula or picture is named by its title, the rest by its kind. */
const blockHead = (b) => (b.typ === 'formel' && b.titel ? b.titel : b.typ === 'text' || b.typ === 'merke' || b.typ === 'sim' || b.typ === 'spiel' || b.typ === 'bild' ? null : t(KINDS[b.typ] ?? ''));

/** Jump marks: Formel · Bild · Animation, only what the page has. */
function jumps(blocks, els) {
  const first = Object.keys(KINDS).map((typ) => [typ, els[blocks.findIndex((b) => b.typ === typ)]]).filter(([, el]) => el);
  if (first.length < 2) return null;
  return h('nav', { class: 'chips jumps', 'aria-label': t('Auf dieser Seite') }, first.map(([typ, el]) => h('button', { type: 'button', class: 'chip btn-chip', onClick: () => el.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, t(KINDS[typ]))));
}

export async function renderTopic({ id }, app) {
  const { data } = app;
  const x = data.topics.get(id);
  if (!x) return h('div', { class: 'page' }, pageTop('#/', t('Start')), h('p', {}, t('Thema nicht gefunden.')));
  visit(`/thema/${id}`);
  const blocks = x.zeigen.map((bid) => data.blocks.get(bid)?.block).filter(Boolean);
  const answer = { id, typ: 'text', inhalt: x.inhalt, quelle: x.quelle, verifiziert: x.verifiziert, fluenz: x.fluenz };
  const [answerEl, ...els] = await renderBlocks([answer, ...blocks], { data, mode: 'lesson' });
  const parts = els.map((el, i) => {
    const head = blockHead(blocks[i]);
    return h('section', { class: 'topic-part' }, head ? h('h2', {}, head) : null, el);
  });
  const lessons = x.lektionen.map((l) => data.lessons.get(l)).filter(Boolean);
  const questions = lessonItemIds(lessons.map((e) => e.lesson)).length;
  const chips = (list, href) => h('div', { class: 'chips' }, list.map((y) => h('a', { class: `chip link ${href === 'glossar' ? 'gl' : ''}`, href: `#/${href}/${y.id}` }, y.titel ?? y.name)));
  const terms = (x.begriffe ?? []).map((b) => data.terms.get(b)).filter(Boolean);
  const related = (x.siehe ?? []).map((s) => data.topics.get(s)).filter(Boolean);
  return h(
    'div',
    { class: 'page topic-page', dataset: { stage: x.stufe } },
    pageTop('#/', t('Start'), langSwitch(app), pinButton(data, x)),
    h('p', { class: 'kicker' }, data.topicGroups.find((g) => g.id === x.gruppe).titel),
    h('h1', {}, x.titel),
    h('p', { class: 'lead' }, x.kurz),
    jumps(blocks, parts),
    answerEl,
    parts,
    x.praxis ? h('div', { class: 'callout praxis' }, h('strong', { class: 'callout-title' }, t('Im Labor')), h('div', { class: 'prose', html: rich(x.praxis) })) : null,
    h('section', { class: 'link-list' }, h('h2', {}, t('Genauer nachlesen')), lessons.map(lessonLink)),
    questions ? h('a', { class: 'btn btn-ghost btn-wide', href: `#/ueben/${id}` }, h('span', { html: icon('review', 18) }), t('Fragen dazu üben')) : null,
    terms.length ? h('section', {}, h('h2', {}, t('Begriffe')), chips(terms, 'glossar')) : null,
    related.length ? h('section', {}, h('h2', {}, t('Verwandte Themen')), chips(related, 'thema')) : null,
  );
}
