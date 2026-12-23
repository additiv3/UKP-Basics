// Put items into the right order: drag handles or arrow buttons.
import { h, shuffled, clear } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { icon } from '../../ui/icons.js';
import { t } from '../../core/i18n.js';
import { sortable } from '../../ui/board.js';

export function buildSort(block) {
  const n = block.items.length;
  let order = shuffled(block.items.map((_, i) => i));
  while (n > 1 && order.every((v, i) => v === i)) order = shuffled(order);
  let locked = false;
  const list = h('ol', { class: 'sortlist' });
  let result = null; // per-position correctness after marking
  const move = (pos, d) => {
    [order[pos], order[pos + d]] = [order[pos + d], order[pos]];
    draw();
  };
  sortable(list, (next) => {
    order = next;
    draw();
  });
  function draw() {
    clear(list);
    order.forEach((idx, pos) => {
      const li = h(
        'li',
        { class: result ? (result[pos] ? 'ok' : 'bad') : null, dataset: { idx } },
        locked ? null : h('span', { class: 'drag-handle', dataset: { handle: '1' }, 'aria-hidden': 'true', html: icon('drag', 20) }),
        h('span', { class: 'sort-label', html: inline(block.items[idx]) }),
        locked
          ? null
          : h(
              'span',
              { class: 'sort-btns' },
              h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('Nach oben'), disabled: pos === 0, onClick: () => move(pos, -1), html: icon('up') }),
              h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('Nach unten'), disabled: pos === n - 1, onClick: () => move(pos, 1), html: icon('down') }),
            ),
      );
      list.append(li);
    });
  }
  draw();
  const el = h('div', { class: 'sort' }, h('p', { class: 'hint' }, t('Ziehe an den Punkten oder nutze die Pfeile.')), block.oben ? h('p', { class: 'sort-end' }, `▲ ${block.oben}`) : null, list, block.unten ? h('p', { class: 'sort-end' }, `▼ ${block.unten}`) : null);
  return {
    el,
    needsCheck: true,
    canCheck: () => true,
    evaluate: () => order.every((v, i) => v === i),
    mark() {
      locked = true;
      result = order.map((v, i) => v === i);
      draw();
      if (!result.every(Boolean)) {
        el.append(h('div', { class: 'right-answer block' }, t('Richtige Reihenfolge:'), ' ', h('ol', {}, block.items.map((tx) => h('li', { html: inline(tx) })))));
      }
    },
  };
}
