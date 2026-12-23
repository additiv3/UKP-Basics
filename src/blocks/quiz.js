// Quiz block: question card, hint, check, feedback and repeat. The answer widgets are in blocks/quiz/, one module per kind (block.art).
// Each builder(block, { onChange, submit }) returns a widget: { el, needsCheck, canCheck(), evaluate(), mark(correct) }.
import { h, clear, append } from '../ui/dom.js';
import { rich } from '../core/richtext.js';
import { icon } from '../ui/icons.js';
import { t } from '../core/i18n.js';
import { plotFigure } from '../ui/plotfig.js';
import { readUpButton } from '../ui/readup.js';
import { scoreQuizAnswer, isKnown } from './scoring.js';
import { buildChoice } from './quiz/choice.js';
import { buildMatch } from './quiz/match.js';
import { buildCloze } from './quiz/cloze.js';
import { buildSort } from './quiz/sort.js';
import { buildNumber } from './quiz/number.js';
import { buildFormula } from './quiz/formula.js';

const BUILDERS = { 'multiple-choice': buildChoice, zuordnung: buildMatch, luecke: buildCloze, sortieren: buildSort, zahl: buildNumber, rechenweg: buildFormula };

export function render(block, ctx) {
  const build = BUILDERS[block.art];
  if (!build) return h('div', {}, `Unknown quiz type “${block.art}”`);

  const flags = { known: isKnown(block.id), firstCounted: false, retryPaid: false };
  let attempt = 0;
  let widget;
  const question = h('div', { class: 'quiz-q prose', html: rich(block.frage) });
  const holder = h('div');
  const checkBtn = h('button', { type: 'button', class: 'btn btn-primary', onClick: () => submit() }, t('Prüfen'));
  const giveUpBtn = h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => submit(true) }, t('Lösung zeigen'));
  const hintBox = h('div', { class: 'hint-box prose small', hidden: true, html: block.tipp ? rich(block.tipp) : '' });
  const hintBtn = block.tipp
    ? h('button', { type: 'button', class: 'chip btn-chip hint-btn', html: `${icon('bulb', 16)} ${t('Tipp')}`, onClick: () => { hintBox.hidden = !hintBox.hidden; } })
    : null;
  const feedback = h('div', { class: 'quiz-feedback', 'aria-live': 'polite' });
  const tag = block.art === 'rechenweg' || block.art === 'zahl' ? t('Rechnen') : t('Frage');
  const figure = block.plot ? plotFigure(block.plot) : null;
  const root = h('div', { class: `quiz art-${block.art}` }, h('div', { class: 'quiz-top' }, h('span', { class: 'quiz-tag' }, block.plot ? t('Diagramm lesen') : tag), hintBtn), question, figure, hintBox, holder, feedback);

  const refreshCheck = () => {
    checkBtn.disabled = !widget.canCheck();
  };

  function mount() {
    widget = build(block, { onChange: refreshCheck, submit });
    clear(holder).append(widget.el);
    if (widget.needsCheck) {
      holder.append(h('div', { class: 'quiz-actions' }, checkBtn, attempt === 0 || block.art !== 'multiple-choice' ? giveUpBtn : null));
      refreshCheck();
    } else if (block.art === 'multiple-choice') {
      holder.append(h('div', { class: 'quiz-actions' }, giveUpBtn));
    }
    clear(feedback);
  }

  function submit(giveUp = false) {
    if (!giveUp && widget.needsCheck && !widget.canCheck()) return;
    attempt += 1;
    const correct = giveUp ? false : widget.evaluate();
    widget.mark(correct);
    checkBtn.parentElement?.remove();
    holder.querySelector('.quiz-actions')?.remove();
    const res = scoreQuizAnswer(block.id, correct, ctx, attempt, flags);
    const practice = ctx.mode === 'lesson' && flags.known && attempt === 1;
    clear(feedback);
    append(feedback, [
      h('p', { class: `verdict ${correct ? 'ok' : 'bad'}` }, correct ? t('Richtig!') : giveUp ? t('Lösung angezeigt.') : t('Nicht ganz.'), res.xp ? h('span', { class: 'xp-chip' }, ` +${res.xp} XP`) : null),
      practice ? h('p', { class: 'hint' }, t('Übung: Diese Frage ist schon in deiner Wiederholung.')) : null,
      block.erklaerung ? h('div', { class: 'prose small explanation', html: rich(block.erklaerung) }) : null,
    ]);
    const session = ctx.mode !== 'lesson';
    append(feedback, [
      h('div', { class: 'quiz-actions' }, [
        session ? h('button', { type: 'button', class: 'btn btn-primary', onClick: () => ctx.onNext?.(correct) }, t('Weiter')) : null,
        !session && !correct ? h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => mount() }, t('Nochmal versuchen')) : null,
        correct ? null : readUpButton(block.id, ctx),
      ]),
    ]);
    ctx.onScored?.();
  }

  mount();
  return root;
}
