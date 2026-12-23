// Number answers with unit, tolerance and pocket calculator.
import { h } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { icon } from '../../ui/icons.js';
import { num, parseNumber } from '../../core/format.js';
import { t } from '../../core/i18n.js';
import { openCalculator } from '../../ui/calculator.js';

const SUP_DIGITS = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
const SI_PREFIX = { f: -15, p: -12, n: -9, µ: -6, m: -3, k: 3, M: 6, G: 9, T: 12 };

/**
 * Factors by which the stored answer may also be given. A unit like "·10⁻¹⁹ J" or "MW" is convenient to read,
 * but the pocket calculator returns the plain SI value, so that is accepted as well.
 */
export function answerScales(einheit) {
  const out = [1];
  const u = String(einheit ?? '').trim();
  const sci = /^[·×*]\s*10(⁻)?([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(u);
  if (sci) out.push(10 ** ((sci[1] ? -1 : 1) * Number([...sci[2]].map((c) => SUP_DIGITS[c]).join(''))));
  const pre = /^([fpnµmkMGT])(W|J|m|s|Hz|Pa|rad|eV)$/.exec(u);
  if (pre) out.push(10 ** SI_PREFIX[pre[1]]);
  return out;
}

/** Number input with calculator, minus and exponent helpers (iOS decimal pad has neither). */
export function numberField(block, { onChange, submit }) {
  const input = h('input', {
    type: 'text',
    inputmode: 'decimal',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    class: 'input',
    'aria-label': t('Antwort'),
    placeholder: t('Zahl eingeben'),
    onInput: () => onChange(),
    onKeydown: (e) => {
      if (e.key === 'Enter' && !Number.isNaN(parseNumber(input.value))) submit();
    },
  });
  const insert = (txt) => {
    const a = input.selectionStart ?? input.value.length;
    const b = input.selectionEnd ?? a;
    input.value = input.value.slice(0, a) + txt + input.value.slice(b);
    input.focus();
    input.setSelectionRange(a + txt.length, a + txt.length);
    onChange();
  };
  const tools = h(
    'div',
    { class: 'num-tools' },
    h('button', { type: 'button', class: 'chip btn-chip', 'aria-label': t('Minuszeichen'), onClick: () => insert('-') }, '−'),
    h('button', { type: 'button', class: 'chip btn-chip', 'aria-label': t('Zehnerpotenz'), onClick: () => insert('e') }, '×10ⁿ'),
    h('button', { type: 'button', class: 'chip btn-chip calc-open', onClick: () => openCalculator({ onUse: (v) => { input.value = v; onChange(); } }), html: `${icon('calc', 16)} ${t('Taschenrechner')}` }),
  );
  const tol = block.toleranz ?? 0.05;
  return {
    el: h('div', { class: 'number-field' }, h('div', { class: 'number-answer' }, input, block.einheit ? h('span', { class: 'unit', html: inline(block.einheit) }) : null), tools),
    valid: () => !Number.isNaN(parseNumber(input.value)),
    correct: () => {
      const v = parseNumber(input.value);
      return answerScales(block.einheit).some((f) => Math.abs(v - block.antwort * f) <= tol * Math.abs(block.antwort * f));
    },
    lock(ok) {
      input.disabled = true;
      input.classList.add(ok ? 'ok' : 'bad');
      tools.remove();
    },
    solution: () => h('p', { class: 'right-answer', html: t('Richtig: {a}', { a: `${num(block.antwort)}${block.einheit ? ` ${inline(block.einheit)}` : ''}${tol > 0 ? ` ${t('(Toleranz ±{p} %)', { p: Math.round(tol * 100) })}` : ''}` }) }),
  };
}

export function buildNumber(block, hooks) {
  const field = numberField(block, hooks);
  return {
    el: field.el,
    needsCheck: true,
    canCheck: field.valid,
    evaluate: field.correct,
    mark(correct) {
      field.lock(correct);
      if (!correct) field.el.after(field.solution());
    },
  };
}
