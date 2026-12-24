// Review session over all due items (SM-2). Items answered wrong come back later in the same session.
// Practice sessions (weak spots, one topic, chapter or lesson) use the same runner in mode 'practice' (see blocks/scoring.js).
import { h, append, shuffled } from '../dom.js';
import { icon } from '../icons.js';
import * as store from '../../core/store.js';
import { dueIds, totalXp, weakIds, weakness, lessonItemIds, lessonDone, completeLesson, interleave, XP } from '../../core/progress.js';
import { chapterMeta } from '../../core/content.js';
import { toDay, diffDays } from '../../core/dates.js';
import { renderBlock } from '../../blocks/registry.js';
import { t } from '../../core/i18n.js';
import { calcButton } from '../calculator.js';
import { pageTop } from '../tiles.js';

const MAX_REQUEUE = 2;

/**
 * Run a card/question session in `page`. ids: item ids in order; backHref: where the round was started;
 * more: { href, label } of the main button after the round; onEnd(): called before the summary, may return an extra line.
 */
export async function runSession(app, page, ids, { backHref = '#/ueben', kicker, more: moreLink, after, onEnd, mode = 'review', title } = {}) {
  const { data } = app;
  const today = toDay();
  const queue = [...ids];
  const total = queue.length;
  const xpStart = totalXp(store.get());
  const requeued = new Map();
  let done = 0;
  let correctFirst = 0;
  const firstSeen = new Set();

  const fill = h('div', { class: 'progress-fill' });
  const count = h('span', { class: 'topbar-count' });
  const stage = h('div', { class: 'review-stage' });
  page.append(h('header', { class: 'topbar' }, h('a', { class: 'back', href: backHref, 'aria-label': t('Beenden'), html: icon('back', 22) }), h('div', { class: 'progress grow' }, fill), count, calcButton()), stage);

  async function show() {
    fill.style.width = `${Math.round((done / total) * 100)}%`;
    count.textContent = `${Math.min(done + 1, total)}/${total}`;
    if (!queue.length) return summary();
    const id = queue[0];
    const entry = data.items.get(id);
    const ctx = {
      data,
      mode,
      onNext: (correct) => {
        queue.shift();
        if (!firstSeen.has(id)) {
          firstSeen.add(id);
          if (correct) correctFirst += 1;
        }
        if (!correct && (requeued.get(id) ?? 0) < MAX_REQUEUE) {
          requeued.set(id, (requeued.get(id) ?? 0) + 1);
          queue.push(id);
        } else {
          done += 1;
        }
        show();
      },
    };
    const meta = h('p', { class: 'kicker' }, kicker ?? `${entry.chapter.titel} · ${entry.lesson.titel}`);
    stage.replaceChildren(meta, await renderBlock(entry.block, ctx));
    window.scrollTo(0, 0);
  }

  function summary() {
    const gained = totalXp(store.get()) - xpStart;
    const extra = onEnd?.(); // may add points, shown on a line of their own
    const more = dueIds(store.get(), today).filter((id) => data.items.has(id)).length;
    fill.style.width = '100%';
    count.textContent = '';
    stage.replaceChildren(
      h(
        'div',
        { class: 'empty' },
        h('span', { class: 'empty-icon', html: icon('star', 40) }),
        h('h2', {}, title ?? t('Runde geschafft')),
        h('p', {}, t('{n} von {total} gleich gewusst', { n: correctFirst, total }), h('span', { class: 'xp-chip' }, ` +${gained} XP`)),
        extra,
        moreLink ? h('a', { class: 'btn btn-primary', href: moreLink.href, onClick: () => app.rerender() }, moreLink.label) : null,
        !moreLink && more && mode === 'review' ? h('a', { class: 'btn btn-primary', href: '#/wiederholen', onClick: () => app.rerender() }, t('Weitere {n} wiederholen', { n: Math.min(more, store.get().settings.reviewBatch) })) : null,
        h('a', { class: `btn ${moreLink || (more && mode === 'review') ? 'btn-ghost' : 'btn-primary'} back-btn`, href: backHref }, t('Zurück')),
        after,
      ),
    );
  }

  await show();
}

/** Weak spots that still exist in the loaded content (a removed pack leaves its items in the progress). */
export const weakCount = (state, data) => weakIds(state).filter((id) => data.items.has(id)).length;

function weakLink(n) {
  return n
    ? h('a', { class: 'btn btn-ghost', href: '#/wiederholen/schwach' }, t('Schwachstellen üben ({n})', { n }))
    : null;
}

export async function render(_params, app) {
  const { data } = app;
  const today = toDay();
  const state = store.get();
  const valid = dueIds(state, today).filter((id) => data.items.has(id));
  const queue = interleave(valid.slice(0, state.settings.reviewBatch), (id) => data.items.get(id).chapter.id);
  const page = h('div', { class: 'page review' });
  const weak = weakCount(state, data);

  if (!queue.length) {
    const future = Object.values(state.items)
      .filter((it) => it.due > today)
      .map((it) => it.due)
      .sort();
    const seenAny = Object.keys(state.items).length > 0;
    const days = future.length ? diffDays(today, future[0]) : 0;
    append(page, [
      pageTop('#/ueben', t('Üben')),
      h('h1', {}, t('Wiederholen')),
      h(
        'div',
        { class: 'empty' },
        h('span', { class: 'empty-icon', html: icon('check', 40) }),
        h('p', {}, seenAny ? t('Heute ist nichts mehr fällig.') : t('Hier kommen Fragen und Karten zurück, die du schon einmal beantwortet hast.')),
        future.length ? h('p', { class: 'hint' }, t('Nächste Wiederholung: {when}.', { when: days === 1 ? t('morgen') : t('in {n} Tagen', { n: days }) })) : null,
        weak ? h('p', { class: 'hint' }, t('Zeit für deine Schwachstellen: Fragen, die du schon einmal falsch hattest und noch nicht sicher kannst.')) : null,
        weak ? h('a', { class: 'btn btn-primary', href: '#/wiederholen/schwach' }, t('Schwachstellen üben ({n})', { n: weak })) : null,
        h('a', { class: weak ? 'btn btn-ghost' : 'btn btn-primary', href: '#/ueben' }, t('Frei üben')),
        h('a', { class: 'btn btn-ghost', href: '#/vokabeln' }, t('Vokabeln üben')),
      ),
    ]);
    return page;
  }

  await runSession(app, page, queue, { after: weakLink(weak) });
  return page;
}

const practiceNote = () => h('p', { class: 'hint center' }, t('Neue Fragen und Fehler kommen in die Wiederholung. Was du schon kanntest, bleibt in seinem Plan.'));

/** Weak spots across all chapters, weakest first, independent of the schedule. */
export async function renderWeak(_params, app) {
  const { data } = app;
  const state = store.get();
  const ids = weakIds(state).filter((id) => data.items.has(id)).slice(0, state.settings.reviewBatch);
  const page = h('div', { class: 'page review' });
  if (!ids.length) {
    append(page, [
      pageTop('#/ueben', t('Üben')),
      h('h1', {}, t('Schwachstellen')),
      h('div', { class: 'empty' }, h('span', { class: 'empty-icon', html: icon('check', 40) }), h('p', {}, t('Keine Schwachstellen. Alles, was du falsch hattest, sitzt inzwischen oder ist schon gefestigt.')), h('a', { class: 'btn btn-primary', href: '#/wiederholen' }, t('Zur Wiederholung'))),
    ]);
    return page;
  }
  await runSession(app, page, ids, { mode: 'practice', title: t('Schwachstellen-Runde geschafft'), after: practiceNote() });
  return page;
}

/** What /ueben/:id stands for: a topic, a chapter or a single lesson. */
function practiceSet(id, data) {
  const chapter = data.chapters.get(id);
  if (chapter) return { name: `${id.toUpperCase()} · ${chapter.titel}`, lessons: chapter.lektionen, stage: chapterMeta(data, id).stufe, backHref: `#/kapitel/${id}` };
  const entry = data.lessons.get(id);
  if (entry) return { name: entry.lesson.titel, lessons: [entry.lesson], stage: chapterMeta(data, entry.chapter.id).stufe, backHref: `#/kapitel/${entry.chapter.id}/${id}` };
  const topic = data.topics.get(id);
  return topic ? { name: topic.titel, lessons: topic.lektionen.map((l) => data.lessons.get(l)?.lesson).filter(Boolean), stage: topic.stufe, backHref: `#/thema/${id}` } : null;
}

/** Practise a topic, chapter or lesson: shaky items first, then new ones, then the rest it has seen; capped at the batch size. */
export async function renderPractice({ id }, app) {
  const { data } = app;
  const set = practiceSet(id, data);
  const all = set ? lessonItemIds(set.lessons) : [];
  if (!all.length) return h('div', { class: 'page' }, pageTop('#/ueben', t('Üben')), h('p', {}, t('Hier gibt es keine Fragen.')));
  const page = h('div', { class: 'page review', dataset: { stage: set.stage } });
  const state = store.get();
  const single = set.lessons.length === 1; // a single lesson keeps its order and is asked completely
  const rank = (i) => weakness(state.items[i]);
  const weak = all.filter((i) => rank(i) > 0).sort((a, b) => rank(b) - rank(a));
  const fresh = all.filter((i) => !state.items[i]?.seen);
  const seen = shuffled(all.filter((i) => state.items[i]?.seen && !weak.includes(i)));
  const ids = single ? all : [...weak, ...fresh, ...seen].slice(0, state.settings.reviewBatch);
  await runSession(app, page, ids, { backHref: set.backHref, mode: 'practice', kicker: set.name, after: practiceNote(), onEnd: () => finishLessons(set.lessons) });
  return page;
}

/** A lesson whose questions are all answered now counts as done, wherever they were asked. */
function finishLessons(lessons) {
  const { items } = store.get();
  const done = lessons.filter((l) => !lessonDone(store.get(), l.id) && lessonItemIds([l]).every((id) => items[id]?.seen));
  if (!done.length) return null;
  store.mutate((s) => done.forEach((l) => completeLesson(s, l.id, toDay())));
  return h('p', { class: 'levelup' }, t(done.length === 1 ? 'Lektion abgeschlossen: {x}' : 'Lektionen abgeschlossen: {x}', { x: done.map((l) => l.titel).join(', ') }), h('span', { class: 'xp-chip' }, ` +${done.length * XP.lesson} XP`));
}
