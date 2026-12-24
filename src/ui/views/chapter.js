// Chapter page: all lessons first, then the chapter at a glance (statements, formulas, animations, pictures), practice,
// what it is good for, its neighbours in the path and the literature.
import { h, append } from '../dom.js';
import { icon } from '../icons.js';
import { inline, rich } from '../../core/richtext.js';
import * as store from '../../core/store.js';
import { chapterStats, lessonSeen } from '../../core/progress.js';
import { chapterMeta, passageHref } from '../../core/content.js';
import { t } from '../../core/i18n.js';
import { langSwitch } from '../langswitch.js';
import { chapterSources } from '../../core/citations.js';
import { sourceRows } from '../sources.js';
import { formulaBox } from '../formula.js';
import { figureView } from '../figure.js';
import { pageTop, simTile, readingTime } from '../tiles.js';

const chapterChip = (k) => h('a', { class: 'chip link', href: `#/kapitel/${k.id}` }, `${k.id.toUpperCase()} ${k.titel}`);

/** Folded section; its content is built when it is opened for the first time. */
function fold(name, title, count, build) {
  const box = h('div', { class: 'fold-body' });
  const el = h('details', { class: 'fold', onToggle: async () => el.open && !box.firstChild && append(box, [await build()]) }, h('summary', {}, h('span', { class: 'fold-ic', html: icon(name, 20) }), h('strong', {}, title), count ? h('span', { class: 'fold-n' }, String(count)) : null, h('span', { class: 'chev', html: icon('down', 18) })), box);
  return el;
}

/** Link below an excerpt to the passage it comes from. */
const source = (entry) => h('a', { class: 'fcard-src', href: passageHref(entry) }, entry.lesson.titel, h('span', { html: icon('chevron', 14) }));

function atAGlance(chapter, data) {
  const all = chapter.lektionen.flatMap((lesson) => lesson.blocks.map((block) => ({ chapter, lesson, block })));
  const of = (typ) => all.filter((e) => e.block.typ === typ);
  const once = (list, key) => [...new Map(list.map((e) => [key(e.block), e])).values()];
  const notes = of('merke');
  const formulas = of('formel').filter((e) => e.block.titel);
  const figures = once(of('bild'), (b) => b.figur ?? b.src);
  const sims = once(of('sim'), (b) => b.modell).map((e) => data.labor.sims.find((s) => s.id === e.block.modell)).filter(Boolean);
  const folds = [
    notes.length ? fold('bulb', t('Kernaussagen'), notes.length, () => notes.map((e) => h('div', { class: 'glance' }, h('div', { class: 'prose', html: rich(e.block.inhalt) }), source(e)))) : null,
    formulas.length ? fold('sigma', t('Formeln'), formulas.length, () => formulas.map((e) => h('div', { class: 'glance' }, h('strong', { html: inline(e.block.titel) }), formulaBox(e.block.latex), source(e)))) : null,
    figures.length ? fold('image', t('Bilder'), figures.length, async () => (await Promise.all(figures.map((e) => figureView(e.block)))).map((fig, i) => h('div', { class: 'glance' }, fig, source(figures[i])))) : null,
  ].filter(Boolean);
  if (!folds.length && !sims.length) return null;
  return h('section', {}, h('h2', {}, t('Auf einen Blick')), sims.length ? h('div', { class: 'tile-row' }, sims.map((s) => simTile(s))) : null, folds);
}

function lessonRow(chapter, l, i, state) {
  const live = l.blocks.some((b) => b.typ === 'sim' || b.typ === 'spiel');
  return h(
    'a',
    { class: `lesson-row ${lessonSeen(state, l.id) ? 'done' : ''}`, href: `#/kapitel/${chapter.id}/${l.id}` },
    h('span', { class: 'node small', html: lessonSeen(state, l.id) ? icon('check', 18) : String(i + 1) }),
    h(
      'span',
      { class: 'lesson-body' },
      h('strong', {}, l.titel),
      l.kurz ? h('span', { class: 'lesson-kurz', html: inline(l.kurz) }) : null,
      h('small', {}, readingTime(l), live ? h('span', { class: 'tag-live', html: `${icon('bolt', 11)} ${t('interaktiv')}` }) : null),
    ),
    h('span', { class: 'chev', html: icon('chevron', 18) }),
  );
}

/** The neighbours in the path: what this chapter builds on and which chapters build on it. */
function context(meta, data) {
  const before = (meta.voraussetzungen ?? []).map((id) => chapterMeta(data, id)).filter(Boolean);
  const after = data.index.kapitel.filter((k) => k.voraussetzungen?.includes(meta.id));
  const row = (label, list) => (list.length ? h('div', { class: 'context-row' }, h('span', { class: 'hint' }, label), h('div', { class: 'chips' }, list.map(chapterChip))) : null);
  return [row(t('Baut auf:'), before), row(t('Führt weiter zu:'), after)];
}

export async function render({ id }, app) {
  const { data } = app;
  const meta = chapterMeta(data, id);
  const top = pageTop('#/kapitel', t('Kapitel'), langSwitch(app));
  if (!meta) return h('div', { class: 'page' }, top, h('p', {}, t('Kapitel nicht gefunden.')));
  const chapter = data.chapters.get(id);
  if (!chapter) {
    return h(
      'div',
      { class: 'page' },
      top,
      h('h1', {}, meta.titel),
      h('p', { class: 'lead' }, meta.kurz),
      h('div', { class: 'callout' }, h('strong', { class: 'callout-title' }, t('Bald verfügbar')), h('p', {}, t('Dieses Kapitel ist geplant. Geplante Lektionen:')), h('ul', {}, (meta.lektionen_geplant ?? []).map((l) => h('li', {}, l)))),
    );
  }

  const state = store.get();
  const stats = chapterStats(state, chapter);
  return h(
    'div',
    { class: 'page chapter', dataset: { stage: meta.stufe } },
    top,
    h('p', { class: 'kicker' }, [meta.id.toUpperCase(), data.index.stufen.find((s) => s.id === meta.stufe).titel, meta.privat ? t('privat') : null].filter(Boolean).join(' · ')),
    h('h1', {}, chapter.titel),
    h('p', { class: 'lead', html: inline(chapter.einleitung ?? meta.kurz) }),
    h('div', { class: 'lesson-list' }, chapter.lektionen.map((l, i) => lessonRow(chapter, l, i, state))),
    // practice the questions and cards of the chapter out of schedule (shaky ones first), e.g. before a talk or a lab day
    stats.items ? h('a', { class: 'btn btn-ghost btn-wide', href: `#/ueben/${id}` }, h('span', { html: icon('review', 18) }), t('Fragen zum Kapitel üben ({n})', { n: stats.items })) : null,
    atAGlance(chapter, data),
    meta.bezug ? h('div', { class: 'callout bezug' }, h('strong', { class: 'callout-title' }, t('Wofür du das brauchst')), h('p', { html: inline(meta.bezug) })) : null,
    context(meta, data),
    h('section', {}, h('h2', {}, t('Das kannst du danach')), h('ul', { class: 'goals' }, chapter.ziele.map((z) => h('li', { html: inline(z) })))),
    literature(chapter, data),
  );
}

/** Recommended reading first, everything else the chapter cites behind a tap. */
function literature(chapter, data) {
  const all = chapterSources(chapter, data.sources);
  if (!all.size) return null;
  const tips = chapter.weiterlesen ?? [];
  const rest = [...all].filter((id) => !tips.includes(id)).sort((a, b) => data.sources.get(a).kurz.localeCompare(data.sources.get(b).kurz));
  return h('section', {}, h('h2', {}, t('Literatur')), tips.length ? sourceRows(tips, data) : null, rest.length ? h('details', { class: 'more-sources' }, h('summary', {}, t('Außerdem zitiert ({n})', { n: rest.length })), sourceRows(rest, data)) : null);
}
