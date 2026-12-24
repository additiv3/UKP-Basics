// The red thread: all chapters in the suggested order, by stage. Nothing is locked.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../../core/i18n.js';
import * as store from '../../core/store.js';
import { chapterStatus, chapterStats, lessonSeen } from '../../core/progress.js';
import { passageHref } from '../../core/content.js';
import { langSwitch } from '../langswitch.js';
import { readingTime } from '../tiles.js';

const STATUS_LABEL = { geplant: 'Bald verfügbar', laeuft: 'Angefangen', fertig: 'Gelesen' };

function chapterRow(meta, data, state) {
  const status = chapterStatus(state, meta, data.chapters);
  const chapter = data.chapters.get(meta.id);
  const stats = chapter ? chapterStats(state, chapter) : null;
  const minutes = chapter ? chapter.lektionen.reduce((a, l) => a + (l.minuten ?? 0), 0) : 0;
  const note = [STATUS_LABEL[status] && t(STATUS_LABEL[status]), meta.privat && t('privat')].filter(Boolean).join(' · ');
  return h(
    'a',
    { class: `tl-item status-${status}`, href: `#/kapitel/${meta.id}` },
    h('span', { class: 'tl-node', html: status === 'fertig' ? icon('check', 20) : meta.id.slice(1) }),
    h(
      'span',
      { class: 'tl-card' },
      h('strong', { class: 'chapter-title' }, meta.titel),
      h('span', { class: 'chapter-kurz' }, meta.kurz),
      stats
        ? h(
            'span',
            { class: 'tl-meta' },
            stats.seen ? h('span', { class: 'progress', role: 'progressbar', 'aria-valuenow': Math.round(stats.fraction * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span', { class: 'progress-fill', style: `width:${Math.round(stats.fraction * 100)}%` })) : null,
            h('small', {}, stats.seen ? t('{d}/{n} Lektionen', { d: stats.seen, n: stats.lessons }) : t('{n} Lektionen · ca. {m} min', { n: stats.lessons, m: minutes })),
          )
        : h('small', {}, note),
    ),
  );
}

/** Where to read on: the first unread lesson of a chapter you have started, else the first unread one. */
function nextLesson(data, state) {
  const open = [...data.lessons.values()].filter(({ lesson }) => !lessonSeen(state, lesson.id));
  const started = open.find(({ chapter }) => chapter.lektionen.some((l) => lessonSeen(state, l.id)));
  return started ?? open[0] ?? null;
}

export async function render(_params, app) {
  const { data } = app;
  const state = store.get();
  const next = nextLesson(data, state);
  const stages = data.index.stufen.map((stage) => ({ ...stage, metas: data.index.kapitel.filter((k) => k.stufe === stage.id) }));
  const sections = stages.map((stage) =>
    h(
      'section',
      { class: 'tl-stage', dataset: { stage: stage.id } },
      h('div', { class: 'tl-head' }, h('span', { class: 'stage-id' }, stage.id), h('div', {}, h('h2', {}, stage.titel), h('p', { class: 'stage-desc' }, stage.beschreibung))),
      h('div', { class: 'tl-list' }, stage.metas.map((m) => chapterRow(m, data, state))),
    ),
  );
  return h(
    'div',
    { class: 'page' },
    h('div', { class: 'row-between' }, h('h1', {}, t('Kapitel')), langSwitch(app)),
    h('p', { class: 'lead' }, t('Der rote Faden vom Thema bis zur Forschung. Alles ist offen, die Reihenfolge ist nur ein Vorschlag.')),
    next
      ? h(
          'a',
          { class: 'hm-continue', href: passageHref(next), dataset: { stage: data.index.kapitel.find((k) => k.id === next.chapter.id).stufe } },
          h('span', { class: 'play', html: icon('book', 22) }),
          h('span', { class: 'continue-body' }, h('small', {}, `${t('Als Nächstes am roten Faden')} · ${next.chapter.id.toUpperCase()}`), h('strong', {}, next.lesson.titel), h('small', {}, [next.chapter.titel, readingTime(next.lesson)].filter(Boolean).join(' · '))),
          h('span', { class: 'chev', html: icon('chevron', 18) }),
        )
      : null,
    h('nav', { class: 'chips scroll stage-nav', 'aria-label': t('Etappen') }, stages.map((stage, i) => h('button', { type: 'button', class: 'chip btn-chip', dataset: { stage: stage.id }, onClick: () => sections[i].scrollIntoView({ behavior: 'smooth', block: 'start' }) }, h('b', {}, stage.id), ` ${stage.titel}`))),
    sections,
  );
}
