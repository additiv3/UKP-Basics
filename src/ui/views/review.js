// Review session over all due items (SM-2). Items answered wrong come back later in the same session.
// Practice sessions (weak spots, one chapter) use the same runner in mode 'practice' (see blocks/scoring.js).
import { h, append, shuffled } from '../dom.js';
import { icon } from '../icons.js';
import * as store from '../../core/store.js';
import { dueIds, totalXp, weakIds, weakness, chapterItemIds, interleave } from '../../core/progress.js';
import { chapterMeta } from '../../core/content.js';
import { toDay, diffDays } from '../../core/dates.js';
import { renderBlock } from '../../blocks/registry.js';
import { t } from '../../core/i18n.js';
import { calcButton } from '../calculator.js';

const MAX_REQUEUE = 2;

/**
 * Run a card/question session in `page`. ids: item ids in order. again(): optional "more" link target after the summary.
 */
export async function runSession(app, page, ids, { backHref = '#/', kicker, moreHref, moreLabel, after, mode = 'review', title } = {}) {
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
        moreHref ? h('a', { class: 'btn btn-primary', href: moreHref, onClick: () => app.rerender() }, moreLabel) : null,
        !moreHref && more && mode === 'review' ? h('a', { class: 'btn btn-primary', href: '#/wiederholen', onClick: () => app.rerender() }, t('Weitere {n} wiederholen', { n: Math.min(more, store.get().settings.reviewBatch) })) : null,
        h('a', { class: moreHref || more ? 'btn btn-ghost' : 'btn btn-primary', href: backHref }, backHref === '#/' ? t('Zum Lernpfad') : t('Zurück')),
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
      h('h1', {}, t('Wiederholen')),
      h(
        'div',
        { class: 'empty' },
        h('span', { class: 'empty-icon', html: icon('check', 40) }),
        h('p', {}, seenAny ? t('Heute ist nichts mehr fällig.') : t('Hier erscheinen deine Fragen und Karten, sobald du Lektionen bearbeitet hast.')),
        future.length ? h('p', { class: 'hint' }, t('Nächste Wiederholung: {when}.', { when: days === 1 ? t('morgen') : t('in {n} Tagen', { n: days }) })) : null,
        weak ? h('p', { class: 'hint' }, t('Zeit für deine Schwachstellen: Fragen, die du schon einmal falsch hattest und noch nicht sicher kannst.')) : null,
        weak ? h('a', { class: 'btn btn-primary', href: '#/wiederholen/schwach' }, t('Schwachstellen üben ({n})', { n: weak })) : null,
        h('a', { class: weak ? 'btn btn-ghost' : 'btn btn-primary', href: '#/' }, t('Weiter lernen')),
        h('a', { class: 'btn btn-ghost', href: '#/vokabeln' }, t('Vokabeln üben')),
      ),
    ]);
    return page;
  }

  await runSession(app, page, queue, { after: weakLink(weak) });
  return page;
}

const practiceNote = () => h('p', { class: 'hint center' }, t('Übungsrunde: Fehler kommen in die Wiederholung zurück, richtige Antworten verschieben deinen Plan nicht.'));

/** Weak spots across all chapters, weakest first, independent of the schedule. */
export async function renderWeak(_params, app) {
  const { data } = app;
  const state = store.get();
  const ids = weakIds(state).filter((id) => data.items.has(id)).slice(0, state.settings.reviewBatch);
  const page = h('div', { class: 'page review' });
  if (!ids.length) {
    append(page, [
      h('h1', {}, t('Schwachstellen')),
      h('div', { class: 'empty' }, h('span', { class: 'empty-icon', html: icon('check', 40) }), h('p', {}, t('Keine Schwachstellen. Alles, was du falsch hattest, sitzt inzwischen oder ist schon gefestigt.')), h('a', { class: 'btn btn-primary', href: '#/wiederholen' }, t('Zur Wiederholung'))),
    ]);
    return page;
  }
  await runSession(app, page, ids, { backHref: '#/wiederholen', mode: 'practice', title: t('Schwachstellen-Runde geschafft'), after: practiceNote() });
  return page;
}

/** Practise one chapter: its shaky items first, then the rest it has seen, then new ones; capped at the batch size. */
export async function renderChapterPractice({ id }, app) {
  const { data } = app;
  const chapter = data.chapters.get(id);
  const page = h('div', { class: 'page review', dataset: { stage: chapterMeta(data, id)?.stufe ?? '' } });
  if (!chapter) {
    append(page, [h('h1', {}, t('Kapitel nicht gefunden.')), h('a', { class: 'btn btn-primary', href: '#/' }, t('Zum Lernpfad'))]);
    return page;
  }
  const state = store.get();
  const all = chapterItemIds(chapter).filter((i) => data.items.has(i));
  const weak = all.filter((i) => weakness(state.items[i]) > 0).sort((a, b) => weakness(state.items[b]) - weakness(state.items[a]));
  const seen = shuffled(all.filter((i) => state.items[i]?.seen && !weak.includes(i)));
  const fresh = all.filter((i) => !state.items[i]?.seen);
  const ids = [...weak, ...seen, ...fresh].slice(0, state.settings.reviewBatch);
  await runSession(app, page, ids, { backHref: `#/kapitel/${id}`, mode: 'practice', kicker: `${id.toUpperCase()} · ${chapter.titel}`, title: t('Kapitelrunde geschafft'), after: practiceNote() });
  return page;
}
