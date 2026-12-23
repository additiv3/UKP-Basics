// Tiles into slots: match pairs.
import { h, shuffled } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';
import { createBoard } from '../../ui/board.js';

/** Matching: drag or tap the answer tiles into the slots next to each term. */
export function buildMatch(block, { onChange }) {
  const rights = [...new Set(block.paare.map((p) => p[1]))];
  const tiles = shuffled(rights).map((r) => ({ id: r, html: inline(r) }));
  const board = createBoard({ tiles, slots: block.paare.map((_, i) => `r${i}`), onChange });
  const rows = block.paare.map(([left], i) => ({ el: h('div', { class: 'match-row' }, h('span', { class: 'match-left', html: inline(left) }), board.slot(`r${i}`, 'wide')), i }));
  return {
    el: h('div', { class: 'match board' }, h('p', { class: 'hint' }, t('Tippe eine Kachel an oder ziehe sie in das passende Feld.')), rows.map((r) => r.el), board.pool),
    needsCheck: true,
    canCheck: () => board.full(),
    evaluate: () => block.paare.every((p, i) => board.values()[`r${i}`] === p[1]),
    mark() {
      board.lock();
      const vals = board.values();
      rows.forEach((r, i) => {
        const ok = vals[`r${i}`] === block.paare[i][1];
        board.mark(`r${i}`, ok);
        if (!ok) r.el.append(h('span', { class: 'right-answer' }, t('Richtig: {a}', { a: block.paare[i][1] })));
      });
    },
  };
}
