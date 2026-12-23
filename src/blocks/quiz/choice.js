// Multiple choice: one tap answers a question with one right option, several right options need "Prüfen".
import { h, shuffled } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';

export function buildChoice(block, { onChange, submit }) {
  const multi = Array.isArray(block.richtig);
  const correctSet = new Set(multi ? block.richtig : [block.richtig]);
  const idxs = block.optionen.map((_, i) => i);
  const order = block.fest ? idxs : shuffled(idxs);
  const selected = new Set();
  let locked = false;
  const buttons = order.map((idx) =>
    h(
      'button',
      {
        type: 'button',
        class: 'opt',
        dataset: { idx },
        'aria-pressed': multi ? 'false' : null,
        onClick: (e) => {
          if (locked) return;
          const btn = e.currentTarget;
          if (!multi) {
            selected.add(idx);
            submit();
            return;
          }
          if (selected.has(idx)) selected.delete(idx);
          else selected.add(idx);
          btn.classList.toggle('sel', selected.has(idx));
          btn.setAttribute('aria-pressed', String(selected.has(idx)));
          onChange();
        },
      },
      h('span', { html: inline(block.optionen[idx]) }),
    ),
  );
  const el = h('div', {}, multi ? h('p', { class: 'hint' }, t('Mehrere Antworten möglich.')) : null, h('div', { class: 'opts', role: multi ? 'group' : 'radiogroup' }, buttons));
  return {
    el,
    needsCheck: multi,
    canCheck: () => selected.size > 0,
    evaluate: () => selected.size === correctSet.size && [...selected].every((i) => correctSet.has(i)),
    mark() {
      locked = true;
      for (const b of buttons) {
        const i = Number(b.dataset.idx);
        b.disabled = true;
        if (correctSet.has(i)) b.classList.add('ok');
        else if (selected.has(i)) b.classList.add('bad');
      }
    },
  };
}
