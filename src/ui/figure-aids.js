// Reading aids of a lesson figure, both with the same controls (arrows, dots, one text below the picture):
//   stepper    walks through a sequence: groups data-s="2" show from step 2 on, data-s="2-3" only in these steps
//   partPicker explains parts on tap: groups data-p="<id>"; after the last part it offers a self-test ("where is …?")
// Both return { below: [elements], advance? , step?, extra? }.
import { h, shuffled } from './dom.js';
import { icon } from './icons.js';
import { inline } from '../core/richtext.js';
import { t } from '../core/i18n.js';

/** Arrows and dots for positions min … labels.length. After the last one, "next" does atEnd (start over or self-test). */
function pager(labels, min, go, atEnd = { icon: 'review', label: 'Von vorn', run: () => go(min) }) {
  const n = labels.length;
  let cur = -1;
  const arrow = (onClick) => h('button', { type: 'button', class: 'fig-go', onClick });
  const next = () => (cur === n ? atEnd.run() : go(cur + 1));
  const back = arrow(() => go(cur - 1));
  const fwd = arrow(next);
  const dots = labels.map((label, i) => h('button', { type: 'button', class: 'fig-dot', 'aria-label': label, onClick: () => go(i + 1) }));
  back.innerHTML = icon('back', 20);
  back.setAttribute('aria-label', t('Voriger Schritt'));
  return {
    el: h('div', { class: 'figure-nav' }, back, h('div', { class: 'fig-dots' }, dots), fwd),
    next,
    set(k) {
      cur = k;
      dots.forEach((d, i) => d.classList.toggle('on', i === k - 1));
      back.disabled = k <= min;
      fwd.innerHTML = icon(k === n ? atEnd.icon : 'chevron', 20);
      fwd.setAttribute('aria-label', t(k === n ? atEnd.label : 'Nächster Schritt'));
    },
  };
}

/** Texts stacked in one grid cell, so the page does not jump when they change. */
function textStack(texts) {
  const el = h('div', { class: 'fig-texts', 'aria-live': 'polite' }, texts);
  return { el, show: (on) => texts.forEach((x) => x.classList.toggle('on', x === on)) };
}

/* ---------- step by step ---------- */

export function stepper(box, texts, { step = 1, onStep }) {
  let cur = 0;
  const groups = [...box.querySelectorAll('[data-s]')].map((g) => {
    const [from, to = Infinity] = g.dataset.s.split('-').map(Number);
    return { g, from, to };
  });
  const lines = texts.map((s, i) => h('p', {}, h('strong', { class: 'fig-no' }, `${i + 1} `), h('span', { html: inline(s) })));
  const stack = textStack(lines);
  const nav = pager(texts.map((_, i) => t('Schritt {n}', { n: i + 1 })), 1, go);

  function go(n) {
    if (n < 1 || n > texts.length || n === cur) return;
    cur = n;
    for (const { g, from, to } of groups) g.classList.toggle('on', n >= from && n <= to);
    stack.show(lines[n - 1]);
    nav.set(n);
    onStep?.();
  }
  box.classList.add('steps');
  go(step);
  return {
    below: [nav.el, stack.el],
    advance: nav.next,
    get step() {
      return cur;
    },
  };
}

/* ---------- tap a part ---------- */

const REACH = 26; // px: a tap next to a small part still counts

const distance = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));

export function partPicker(box, parts) {
  const ids = parts.map((p) => p.id);
  const groups = new Map(ids.map((id) => [id, [...box.querySelectorAll(`[data-p="${id}"]`)]]));
  const title = (id) => parts[ids.indexOf(id)].titel;
  const texts = parts.map((p) => h('p', {}, h('strong', {}, `${p.titel}: `), h('span', { html: inline(p.text) })));
  const idle = h('p', { class: 'hint' }, t('Tippe auf ein Teil im Bild oder blättere mit den Pfeilen.'));
  const ask = h('div', { class: 'fig-ask' });
  const stack = textStack([idle, ask, ...texts]);
  const testBtn = h('button', { type: 'button', class: 'fig-test', onClick: () => (test ? stopTest() : startTest()) });
  const nav = pager(parts.map((p) => p.titel), 0, (k) => pick(k ? ids[k - 1] : null), { icon: 'target', label: 'Teste dich', run: () => startTest() });
  let picked = null;
  let test = null; // { queue, i, missed, right }

  const mark = (id, cls, on = true) => groups.get(id)?.forEach((g) => g.classList.toggle(cls, on));

  function pick(id) {
    picked = id;
    for (const key of ids) mark(key, 'on', key === id);
    box.classList.toggle('picked', !!id);
    const k = ids.indexOf(id) + 1;
    nav.set(k);
    stack.show(k ? texts[k - 1] : idle);
  }

  /** The part under the finger, else the nearest one within reach. */
  function hit(e) {
    const direct = e.target.closest?.('[data-p]');
    if (direct) return direct.dataset.p;
    let best = { d: REACH, id: null };
    for (const [id, gs] of groups) {
      for (const g of gs) {
        for (const shape of g.querySelectorAll('path,rect,circle,ellipse,line,polygon,polyline')) {
          const d = distance(shape.getBoundingClientRect(), e.clientX, e.clientY);
          if (d < best.d) best = { d, id };
        }
      }
    }
    return best.id;
  }

  /* self-test: the labels disappear, "where is …?" in random order */
  function startTest() {
    pick(null);
    test = { queue: shuffled([...ids]), i: 0, missed: false, right: 0 };
    drawTest();
  }
  function stopTest() {
    test = null;
    ids.forEach((id) => mark(id, 'right', false));
    drawTest();
  }
  function drawTest(note = '') {
    const running = !!test && test.i < test.queue.length;
    box.classList.toggle('testing', running);
    nav.el.hidden = !!test;
    testBtn.innerHTML = `${icon(test ? 'close' : 'target', 16)}<span>${t(test ? 'Beenden' : 'Teste dich')}</span>`;
    if (!test) return stack.show(idle);
    ask.innerHTML = running
      ? `${inline(t('Wo ist: **{x}**?', { x: title(test.queue[test.i]) }))} <span class="hint">${test.i + 1}/${test.queue.length}</span>${note}`
      : inline(t('Fertig: **{x} von {n}** beim ersten Versuch.', { x: test.right, n: test.queue.length }));
    stack.show(ask);
  }
  function answer(id) {
    const want = test.queue[test.i];
    if (!want || !id || test.wait) return;
    if (id !== want) {
      test.missed = true;
      mark(id, 'wrong');
      setTimeout(() => mark(id, 'wrong', false), 700);
      drawTest(`<br><span class="fig-miss">${inline(t('Das ist: {x}.', { x: title(id) }))}</span>`);
      return;
    }
    const now = test;
    if (!now.missed) now.right += 1;
    now.wait = true;
    mark(id, 'right');
    setTimeout(() => {
      mark(id, 'right', false);
      Object.assign(now, { i: now.i + 1, missed: false, wait: false });
      if (test === now) drawTest();
    }, 650);
  }

  box.classList.add('parts');
  box.addEventListener('click', (e) => {
    const id = hit(e);
    if (test) answer(id);
    else pick(id === picked ? null : id);
  });
  pick(null);
  drawTest();
  return { below: [nav.el, stack.el], extra: parts.length > 2 ? testBtn : null };
}
