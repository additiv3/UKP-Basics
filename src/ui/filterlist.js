// Search field above a list: shows the entries that contain every word typed.
import { h } from './dom.js';
import { matches, searchable } from '../core/search.js';

/** entries: [{ text, el, … }]. Returns { el: [field, list, note], only(fits) } where fits(entry) adds a second filter. */
export function filterList(entries, { placeholder, label, none, cls }) {
  const items = entries.map((x) => ({ ...x, text: searchable(x.text) }));
  let fits = () => true;
  const note = h('p', { class: 'hint' }, none);
  const field = h('input', { type: 'search', class: 'input', placeholder, 'aria-label': label, autocomplete: 'off', onInput: draw });
  function draw() {
    for (const x of items) x.el.hidden = !(fits(x) && matches(x.text, field.value));
    note.hidden = items.some((x) => !x.el.hidden);
  }
  draw();
  return {
    el: [field, h('div', { class: cls }, items.map((x) => x.el)), note],
    only(fn) {
      fits = fn;
      draw();
    },
  };
}
