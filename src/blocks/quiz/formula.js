// "Rechenweg": build the formula from tiles, then calculate the value.
import { h, shuffled } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';
import { createBoard } from '../../ui/board.js';
import { numberField } from './number.js';

/**
 * Template syntax: text with $latex$, [] = slot, {{ upper // lower }} = stacked fraction.
 * makeSlot(i) returns the element for the i-th slot.
 */
function renderTemplate(src, makeSlot) {
  let n = 0;
  const inlineParts = (text) => {
    const out = [];
    text.split('[]').forEach((seg, i, all) => {
      if (seg) out.push(h('span', { class: 'tpl-text', html: inline(seg) }));
      if (i < all.length - 1) out.push(makeSlot(n++));
    });
    return out;
  };
  const row = h('div', { class: 'tpl' });
  const re = /\{\{(.+?)\/\/(.+?)\}\}/g;
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    row.append(...inlineParts(src.slice(last, m.index)));
    row.append(h('span', { class: 'frac' }, h('span', { class: 'frac-num' }, ...inlineParts(m[1])), h('span', { class: 'frac-den' }, ...inlineParts(m[2]))));
    last = m.index + m[0].length;
  }
  row.append(...inlineParts(src.slice(last)));
  return { el: row, slots: n };
}

export function buildFormula(block, hooks) {
  const correct = block.richtig;
  const tiles = shuffled([...correct, ...(block.ablenker ?? [])].map((text, i) => ({ id: `t${i}`, text, html: inline(text) })));
  const textOf = new Map(tiles.map((tl) => [tl.id, tl.text]));
  const slotIds = correct.map((_, i) => `s${i}`);
  const board = createBoard({ tiles, slots: slotIds, onChange: hooks.onChange });
  const tpl = renderTemplate(block.vorlage, (i) => board.slot(`s${i}`));
  const field = block.antwort !== undefined ? numberField(block, hooks) : null;
  const groups = block.tausch ?? [];
  const swapOf = (i) => groups.find((g) => g.includes(i));

  const formulaOk = () => {
    const v = board.values();
    const got = slotIds.map((s) => textOf.get(v[s]));
    return correct.every((c, i) => {
      const g = swapOf(i);
      if (!g) return got[i] === c;
      if (g[0] !== i) return true; // checked together with the group leader
      return [...g.map((j) => correct[j])].sort().join('\u0001') === g.map((j) => got[j]).sort().join('\u0001');
    });
  };

  const el = h(
    'div',
    { class: 'board rechenweg' },
    block.gegeben?.length ? h('div', { class: 'given' }, h('span', { class: 'given-label' }, t('Gegeben')), block.gegeben.map((g) => h('span', { class: 'chip given-chip', html: inline(g) }))) : null,
    h('p', { class: 'hint' }, t('Baue die Formel: Tippe die Bausteine an oder ziehe sie in die Felder.')),
    tpl.el,
    board.pool,
    field ? h('div', { class: 'calc-step' }, h('p', { class: 'hint' }, t('Dann rechnen (mit dem Taschenrechner):')), field.el) : null,
  );
  return {
    el,
    needsCheck: true,
    canCheck: () => board.full() && (!field || field.valid()),
    evaluate: () => formulaOk() && (!field || field.correct()),
    mark() {
      board.lock();
      const okFormula = formulaOk();
      const v = board.values();
      slotIds.forEach((s, i) => {
        const g = swapOf(i);
        const ok = g ? g.map((j) => correct[j]).includes(textOf.get(v[s])) : textOf.get(v[s]) === correct[i];
        board.mark(s, ok);
      });
      if (!okFormula) {
        const solved = renderTemplate(block.vorlage, (i) => h('span', { class: 'slot filled ok' }, h('span', { class: 'tile-chip', html: inline(correct[i]) })));
        el.append(h('div', { class: 'right-answer block' }, t('Richtige Formel:'), solved.el));
      }
      if (field) {
        const okNum = field.correct();
        field.lock(okNum);
        if (!okNum) el.append(field.solution());
      }
    },
  };
}
