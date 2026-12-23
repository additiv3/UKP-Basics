// Display formula that shrinks a little when it is wider than the screen, so that you rarely have to scroll sideways.
import { h } from './dom.js';
import { math, tex } from '../core/richtext.js';

const MIN = 0.74; // smaller would be hard to read; below that the box scrolls

function fit(el) {
  el.style.fontSize = '';
  const wide = el.scrollWidth / el.clientWidth;
  // in px, because the box may have a font size of its own (.small)
  if (wide > 1.005) el.style.fontSize = `${Math.max(MIN, 0.985 / wide) * parseFloat(getComputedStyle(el).fontSize)}px`;
}

const widths = new WeakMap(); // only a new width needs a new fit, the height follows the font size
const observer =
  'ResizeObserver' in globalThis
    ? new ResizeObserver((entries) => {
        for (const { target, contentRect } of entries) {
          if (!contentRect.width || widths.get(target) === contentRect.width) continue;
          widths.set(target, contentRect.width);
          fit(target);
        }
      })
    : null;

// the KaTeX fonts can arrive after the first layout and change the width
globalThis.document?.fonts?.addEventListener?.('loadingdone', () => document.querySelectorAll('.formula').forEach(fit));

/** Formulas are written once, in German; words and the decimal separator follow the language (tex). */
export function formulaBox(latex, cls = '') {
  const el = h('div', { class: `formula ${cls}`, html: math(tex(latex), true), role: 'math' });
  observer?.observe(el);
  return el;
}
