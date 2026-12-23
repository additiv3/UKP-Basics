// Tasks of a simulation, one at a time: first the question, then try it out, then the answer on demand.
// A task is one string "question? (answer.)"; the answer is the last pair of brackets.
import { h, append, clear } from './dom.js';
import { icon } from './icons.js';
import { inline } from '../core/richtext.js';
import { t } from '../core/i18n.js';

/** 'Double F: what happens? (It sinks.)' -> { ask, answer }; answer is '' when the text does not end with a bracket. */
export function splitTask(text) {
  const s = text.trim();
  if (!s.endsWith(')')) return { ask: s, answer: '' };
  let depth = 0;
  for (let i = s.length - 1; i >= 0; i -= 1) {
    if (s[i] === ')') depth += 1;
    else if (s[i] === '(') depth -= 1;
    if (!depth) return { ask: s.slice(0, i).trim(), answer: s.slice(i + 1, -1).trim() };
  }
  return { ask: s, answer: '' };
}

export function tryCards(tasks) {
  const el = h('section', { class: 'try', 'aria-label': t('Probier aus') });
  let i = 0;
  let open = false;

  function draw() {
    const { ask, answer } = splitTask(t(tasks[i]));
    append(clear(el), [
      h('div', { class: 'try-head' }, h('span', { html: icon('flask', 17) }), h('strong', {}, t('Probier aus')), tasks.length > 1 ? h('span', { class: 'try-n' }, `${i + 1}/${tasks.length}`) : null),
      h('p', { class: 'try-ask', html: inline(ask) }),
      open ? h('p', { class: 'try-answer', html: inline(answer) }) : null,
      h(
        'div',
        { class: 'try-row' },
        answer ? h('button', { type: 'button', class: 'try-btn', 'aria-expanded': open, onClick: () => { open = !open; draw(); } }, open ? t('Lösung verbergen') : t('Lösung zeigen')) : null,
        tasks.length > 1 ? h('button', { type: 'button', class: 'try-btn', onClick: () => { i = (i + 1) % tasks.length; open = false; draw(); } }, t('Nächste Aufgabe')) : null,
      ),
    ]);
  }
  draw();
  return el;
}
