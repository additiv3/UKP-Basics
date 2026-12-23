// Last page of a lesson: overview of the questions (right, wrong, open), "Lektion abschließen", and the recap of the
// key statements and formulas, folded so that you try to recall them first.
import { h, append, clear } from '../dom.js';
import { icon } from '../icons.js';
import * as store from '../../core/store.js';
import { completeLesson, lessonDone, levelInfo, totalXp, XP } from '../../core/progress.js';
import { toDay } from '../../core/dates.js';
import { rich, inline } from '../../core/richtext.js';
import { formulaBox } from '../formula.js';
import { t } from '../../core/i18n.js';

/** Key statements (merke) and formulas of the collection, or null if the lesson has none. */
function recap(lesson) {
  const notes = lesson.blocks.filter((b) => b.typ === 'merke');
  const formulas = lesson.blocks.filter((b) => b.typ === 'formel' && b.sammlung);
  if (!notes.length && !formulas.length) return null;
  return h(
    'details',
    { class: 'recap' },
    h('summary', {}, h('span', { html: icon('bulb', 20) }), h('span', { class: 'grow' }, h('strong', {}, t('Das nimmst du mit')), h('small', {}, t('Erst selbst überlegen, dann aufklappen.'))), h('span', { class: 'chev', html: icon('down', 18) })),
    notes.map((b) => h('div', { class: 'prose recap-note', html: rich(b.inhalt) })),
    formulas.map((b) => h('div', { class: 'recap-formula' }, b.titel ? h('strong', { html: inline(b.titel) }) : null, formulaBox(b.latex))),
  );
}

/**
 * items: questions and cards of the lesson, goTo(block): jump to the page of a question, links(): buttons for
 * after the lesson, onDone(): called once when the lesson was completed. Returns { el, draw }.
 */
export function finishPage({ lesson, items, goTo, links, onDone }) {
  const el = h('div', { class: 'finish-page' });
  const state = (b) => {
    const it = store.get().items[b.id];
    return !it?.seen ? 'open' : it.rep === 0 ? 'again' : 'done';
  };

  function overview() {
    const states = items.map(state);
    const dots = items.map((b, i) =>
      h(
        'button',
        { type: 'button', class: `q-dot ${states[i]} ${b.typ === 'karte' ? 'card' : ''}`, onClick: () => goTo(b), 'aria-label': t('Zu Frage {n}', { n: i + 1 }) },
        states[i] === 'open' ? String(i + 1) : h('span', { html: icon(states[i] === 'done' ? 'check' : 'review', 16) }),
      ),
    );
    return [h('div', { class: 'q-overview' }, dots), states.includes('again') ? h('p', { class: 'hint again-note' }, h('span', { html: icon('review', 14) }), ` ${t('kommt bald wieder dran')}`) : null];
  }

  function complete() {
    const before = levelInfo(totalXp(store.get())).level;
    store.mutate((s) => completeLesson(s, lesson.id, toDay()));
    const after = levelInfo(totalXp(store.get()));
    el.classList.add('celebrate');
    append(clear(el), [
      h('div', { class: 'finish-badge ok pop', html: icon('star', 36) }),
      h('h2', {}, t('Geschafft!'), h('span', { class: 'xp-chip' }, ` +${XP.lesson} XP`)),
      after.level > before ? h('p', { class: 'levelup' }, `Level ${after.level}: ${after.title}`) : null,
      h('p', { class: 'hint' }, t('Deine Fragen und Karten sind jetzt in der Wiederholung.')),
      h('div', { class: 'finish-actions' }, links()),
      recap(lesson),
    ]);
    onDone();
  }

  function draw() {
    if (el.classList.contains('celebrate')) return;
    if (lessonDone(store.get(), lesson.id)) {
      append(clear(el), [h('div', { class: 'finish-badge ok', html: icon('check', 34) }), h('h2', {}, t('Lektion abgeschlossen')), overview(), h('div', { class: 'finish-actions' }, links()), recap(lesson)]);
      return;
    }
    const open = items.filter((b) => state(b) === 'open').length;
    append(clear(el), [
      h('div', { class: `finish-badge ${open ? '' : 'ok'}`, html: icon(open ? 'target' : 'star', 34) }),
      h('h2', {}, open ? t('Fast geschafft') : t('Alles beantwortet')),
      h('p', { class: 'hint' }, open ? t(open === 1 ? 'Noch {n} Frage offen. Tippe darauf, um hinzuspringen.' : 'Noch {n} Fragen offen. Tippe darauf, um hinzuspringen.', { n: open }) : t('Schließe die Lektion ab, damit die Fragen in die Wiederholung kommen.')),
      overview(),
      h('button', { type: 'button', class: 'btn btn-primary btn-wide', disabled: open > 0, onClick: complete }, t('Lektion abschließen')),
      open ? null : recap(lesson),
    ]);
  }

  return { el, draw };
}
