// Flashcard with SM-2 grading: Nochmal / Schwer / Gut / Leicht (quality 1/3/4/5).
// With `punkte` (key points) the card becomes an explain card: you explain in your own words first (optional text
// field, never stored), then tick the key points of the model answer you had; the ticks suggest a grade.
import { h } from '../ui/dom.js';
import { rich } from '../core/richtext.js';
import * as store from '../core/store.js';
import { review, GRADE } from '../core/sm2.js';
import { toDay } from '../core/dates.js';
import { scoreCard, isKnown, suggestGrade } from './scoring.js';
import { t } from '../core/i18n.js';
import { readUpButton } from '../ui/readup.js';

const GRADES = [
  ['Nochmal', GRADE.again],
  ['Schwer', GRADE.hard],
  ['Gut', GRADE.good],
  ['Leicht', GRADE.easy],
];

const intervalText = (days) => (days <= 0 ? t('heute') : days === 1 ? t('1 Tag') : t('{n} Tage', { n: days }));

export function render(block, ctx) {
  const flags = { known: isKnown(block.id) };
  const today = toDay();
  const points = Array.isArray(block.punkte) && block.punkte.length ? block.punkte : null;
  const draft = points
    ? h('textarea', { class: 'input explain-input', rows: 4, 'aria-label': t('Deine Erklärung'), placeholder: t('Erkläre in eigenen Worten, Stichworte reichen. Wird nicht gespeichert.') })
    : null;
  const ticks = points ? points.map(() => false) : [];
  let markSuggestion = () => {};
  const checklist = points
    ? h(
        'div',
        { class: 'explain-points' },
        h('p', { class: 'explain-points-title' }, t('Welche Kernpunkte hattest du?')),
        points.map((pt, i) =>
          h(
            'label',
            { class: 'explain-point' },
            h('input', { type: 'checkbox', onChange: (e) => { ticks[i] = e.target.checked; markSuggestion(); } }),
            h('span', { html: rich(pt) }),
          ),
        ),
      )
    : null;
  // block.extra = { label, text }: optional folded section on the answer side (e.g. the term in the other language)
  const extra = block.extra?.text ? h('details', { class: 'fc-extra' }, h('summary', {}, block.extra.label), h('div', { class: 'prose', html: rich(block.extra.text) })) : null;
  const back = h('div', { class: 'fc-back', hidden: true }, points ? h('p', { class: 'explain-points-title' }, t('Musterantwort')) : null, h('div', { class: 'prose', html: rich(block.hinten) }), checklist, extra, readUpButton(block.id, ctx, 'chip btn-chip read-up-chip'));
  const controls = h('div', { class: 'fc-controls' });
  const revealBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-primary',
      onClick: () => {
        back.hidden = false;
        revealBtn.remove();
        if (draft) draft.readOnly = true;
        showGrades();
      },
    },
    t('Antwort zeigen'),
  );

  function showGrades() {
    if (ctx.mode === 'lesson' && flags.known) {
      controls.append(h('p', { class: 'hint' }, t('Übung: Diese Karte ist schon in deiner Wiederholung.')));
      return;
    }
    const current = store.get().items[block.id] ?? null;
    const gradeRow = h(
      'div',
      { class: 'grades' },
      GRADES.map(([label, q]) =>
        h(
          'button',
          {
            type: 'button',
            class: `btn grade grade-${q}`,
            onClick: () => {
              const res = scoreCard(block.id, q, ctx, flags);
              const it = store.get().items[block.id];
              if (ctx.mode !== 'lesson') {
                ctx.onNext?.(q >= 3);
                return;
              }
              controls.replaceChildren(
                h('p', { class: 'verdict ok' }, t('Nächste Wiederholung: {when}', { when: it ? (it.int === 0 ? t('heute') : t('in {x}', { x: intervalText(it.int) })) : '–' }), res.xp ? h('span', { class: 'xp-chip' }, ` +${res.xp} XP`) : null),
              );
              ctx.onScored?.();
            },
          },
          h('span', { class: 'grade-label' }, t(label)),
          // a hit on a known card leaves the schedule alone in a practice round, so there is no interval to preview
          ctx.mode === 'practice' && flags.known ? null : h('span', { class: 'grade-int' }, intervalText(review(current, q, today).int)),
        ),
      ),
    );
    controls.append(gradeRow);
    if (points) {
      const note = h('p', { class: 'hint explain-suggest' }, t('Hake ab, was du hattest. Die App schlägt dann eine Bewertung vor.'));
      controls.prepend(note);
      markSuggestion = () => {
        const q = suggestGrade(ticks.filter(Boolean).length, points.length);
        for (const btn of gradeRow.querySelectorAll('.grade')) btn.classList.toggle('suggested', btn.classList.contains(`grade-${q}`));
        const name = GRADES.find(([, g]) => g === q)?.[0];
        note.textContent = t('Vorschlag: {g} ({n} von {m} Kernpunkten).', { g: t(name), n: ticks.filter(Boolean).length, m: points.length });
      };
    }
  }

  const tag = block.vok ? t('Vokabel') : points ? t('Erklären') : t('Karte');
  return h('div', { class: `flashcard ${block.vok ? 'vocab-card' : ''} ${points ? 'explain-card' : ''}` }, h('span', { class: 'quiz-tag' }, tag), h('div', { class: 'fc-front prose', html: rich(block.vorne) }), draft, back, revealBtn, controls);
}
