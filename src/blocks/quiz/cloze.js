// Cloze text with gaps and a choice of words per gap.
import { h, clear } from '../../ui/dom.js';
import { inline } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';

/** Cloze: tap a gap, then tap the word. */
export function buildCloze(block, { onChange }) {
  const parts = block.text.split('___');
  const choice = Array(block.luecken.length).fill(null);
  let active = 0;
  let locked = false;
  const gapEls = block.luecken.map((_, i) => h('button', { type: 'button', class: 'gap', onClick: () => { if (!locked) { active = i; draw(); } } }));
  const options = h('div', { class: 'gap-options', role: 'group' });
  function draw() {
    gapEls.forEach((el, i) => {
      el.textContent = choice[i] ?? '…';
      el.classList.toggle('filled', choice[i] != null);
      el.classList.toggle('active', !locked && i === active);
    });
    clear(options);
    if (locked) return;
    block.luecken[active].optionen.forEach((o) =>
      options.append(
        h('button', { type: 'button', class: `chip btn-chip tilebtn ${choice[active] === o ? 'on' : ''}`, onClick: () => {
          choice[active] = o;
          const next = choice.findIndex((c) => c == null);
          if (next >= 0) active = next;
          draw();
          onChange();
        } }, o),
      ),
    );
  }
  draw();
  return {
    el: h('div', { class: 'cloze-wrap' }, h('p', { class: 'cloze' }, parts.flatMap((p, i) => [h('span', { html: inline(p) }), gapEls[i]])), options),
    needsCheck: true,
    canCheck: () => choice.every((c) => c != null),
    evaluate: () => block.luecken.every((g, i) => choice[i] === g.optionen[g.richtig]),
    mark() {
      locked = true;
      block.luecken.forEach((g, i) => {
        const right = g.optionen[g.richtig];
        const ok = choice[i] === right;
        gapEls[i].disabled = true;
        gapEls[i].classList.add(ok ? 'ok' : 'bad');
        if (!ok) gapEls[i].after(h('span', { class: 'right-answer' }, ` → ${right}`));
      });
      draw();
    },
  };
}
