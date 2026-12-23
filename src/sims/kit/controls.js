// Sliders, segmented choices, result tiles and layout of a simulation.
import { h } from '../../ui/dom.js';
import { num, inputNum, parseNumber } from '../../core/format.js';
import { sub } from '../../core/richtext.js';
import { t } from '../../core/i18n.js';
import { clamp } from './canvas.js';

const round3 = (x) => Number(x.toPrecision(3));

/**
 * Labelled slider. log: true maps the thumb logarithmically between min and max.
 * Tapping the value opens a number field, so exact values can be typed in.
 * Returns { el, get, set }. onInput(value) fires on every change.
 */
export function control({ label: name, unit = '', min, max, value, log = false, step, fmt, onInput }) {
  const toT = (v) => (log ? Math.log(v / min) / Math.log(max / min) : v);
  const fromT = (u) => (log ? round3(min * (max / min) ** u) : u);
  const full = `${t(name)}${unit ? ` (${unit})` : ''}`;
  let current = value;
  const input = h('input', {
    type: 'range',
    min: log ? 0 : min,
    max: log ? 1 : max,
    step: log ? 0.0005 : (step ?? (max - min) / 400),
    value: toT(value),
    'aria-label': full,
  });
  const out = h('button', { type: 'button', class: 'calc-val', title: t('Wert eintippen'), 'aria-label': `${full}: ${t('Wert eintippen')}`, onClick: () => edit() });
  const show = () => {
    out.innerHTML = sub(fmt ? fmt(current) : `${num(current, 3)}${unit ? ` ${unit}` : ''}`);
  };
  const set = (v) => {
    current = v;
    input.value = toT(v);
    show();
  };
  function edit() {
    if (input.disabled) return;
    const field = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'calc-edit', 'aria-label': full, value: inputNum(current) });
    const wrap = h('span', { class: 'calc-editwrap' }, field, unit || null);
    let open = true;
    const close = (apply) => {
      if (!open) return;
      open = false;
      const v = parseNumber(field.value);
      wrap.replaceWith(out);
      if (!apply || !Number.isFinite(v)) return;
      const snapped = step && !log ? Math.round(v / step) * step : v;
      set(clamp(snapped, min, max));
      onInput?.(current);
    };
    field.addEventListener('blur', () => close(true));
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') close(true);
      else if (e.key === 'Escape') close(false);
    });
    out.replaceWith(wrap);
    field.focus();
    field.select();
  }
  input.addEventListener('input', () => {
    current = fromT(Number(input.value));
    show();
    onInput?.(current);
  });
  show();
  return { el: h('div', { class: 'calc-row' }, h('span', { class: 'calc-label', html: sub(t(name)) }), out, input), get: () => current, set };
}

/** Segmented choice (radio-like buttons). */
export function segmented(options, value, onChange) {
  const wrap = h('div', { class: 'segmented', role: 'group' });
  const buttons = options.map((o) =>
    h(
      'button',
      {
        type: 'button',
        class: `seg ${o.id === value ? 'on' : ''}`,
        'aria-pressed': o.id === value,
        onClick: () => {
          buttons.forEach((b) => {
            b.classList.toggle('on', b === btn(o.id));
            b.setAttribute('aria-pressed', b === btn(o.id));
          });
          onChange(o.id);
        },
        dataset: { id: o.id },
      },
      t(o.label),
    ),
  );
  const btn = (id) => buttons.find((b) => b.dataset.id === id);
  wrap.append(...buttons);
  return wrap;
}

/** Grid of read-only result tiles; update() with [{label, value, tone}] replaces them. */
export function readouts() {
  const el = h('div', { class: 'calc-out' });
  return {
    el,
    update(items) {
      el.replaceChildren(
        ...items.map((o) =>
          h('div', { class: `calc-item ${o.tone ?? ''}` }, h('span', { class: 'calc-item-label', html: sub(t(o.label)) }), h('strong', { html: sub(typeof o.value === 'string' ? t(o.value) : o.value) })),
        ),
      );
    },
  };
}

export const note = (txt) => h('p', { class: 'hint sim-note', html: sub(t(txt)) });

/** Figure plus its controls. The first figure stays in view while you scroll through the sliders below it. */
export const group = (...children) => h('div', { class: 'sim-group' }, children);

/** Small heading between two parts of a simulation. */
export const subhead = (txt) => h('strong', { class: 'sim-sub' }, t(txt));
