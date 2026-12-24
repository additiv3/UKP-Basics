// Lesson figure: an inlined SVG (so it follows light and dark mode) plus the reading aid its block asks for
// (figure-aids.js): schritte = ["…", …] step by step, teile = [{ id, titel, text }] parts to tap.
// Groups with class .fa move while the figure is on screen (figures.css). Every figure opens full screen.
import { h } from './dom.js';
import { icon } from './icons.js';
import { openModal } from './modal.js';
import { panZoom } from './panzoom.js';
import { stepper, partPicker } from './figure-aids.js';
import { inline } from '../core/richtext.js';
import { fetchInit } from '../core/content.js';
import { t, isEn } from '../core/i18n.js';

/* ---------- loading ---------- */

const svgCache = new Map();

/** Own drawings are named (figur; "name.en" is always English), other images bring their path (src, src_en). */
function figureSrc(block) {
  if (block.figur) return `assets/figures/${block.figur}${isEn() && !block.figur.endsWith('.en') ? '.en' : ''}.svg`;
  return isEn() && block.src_en ? block.src_en : block.src;
}

async function loadSvg(src) {
  if (!svgCache.has(src)) {
    const res = await fetch(src, fetchInit);
    const text = res.ok ? await res.text() : '';
    if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(text)) throw new Error(`no svg: ${src}`);
    svgCache.set(src, text);
  }
  return svgCache.get(src);
}

/* ---------- motion: runs only while the figure is on screen ---------- */

const observer =
  'IntersectionObserver' in globalThis
    ? new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('play', e.isIntersecting)), { threshold: 0.35 })
    : null;

function replay(box) {
  if (!box.classList.contains('play')) return;
  box.classList.remove('play');
  box.getBoundingClientRect(); // restart the animations with the new step
  box.classList.add('play');
}

/* ---------- the figure ---------- */

const tool = (name, label, onClick) => h('button', { type: 'button', class: 'figure-tool', 'aria-label': label, title: label, html: icon(name, 19), onClick });

/** Builds the picture (box), its reading aid (below), its buttons (tools) and the self-test button (extra). */
async function build(block, { step = 1, zoomed = false } = {}) {
  const src = figureSrc(block);
  const box = h('div', { class: 'figure-box' });
  try {
    box.innerHTML = await loadSvg(src);
  } catch {
    box.append(h('img', { src, alt: block.alt ?? '', loading: 'lazy' }));
  }
  const svg = box.querySelector('svg');
  if (svg && block.alt) svg.setAttribute('aria-label', block.alt);

  const aid = !svg ? null : block.schritte?.length ? stepper(box, block.schritte, { step, onStep: () => replay(box) }) : block.teile?.length ? partPicker(box, block.teile) : null;
  const tools = [];
  if (svg?.querySelector('.fa')) {
    const pause = tool('pause', t('Bewegung anhalten'), () => {
      const off = box.classList.toggle('halt');
      pause.innerHTML = icon(off ? 'play' : 'pause', 19);
      pause.setAttribute('aria-label', off ? t('Bewegung starten') : t('Bewegung anhalten'));
    });
    pause.classList.add('fig-motion');
    tools.push(pause);
  }
  if (observer) observer.observe(box);
  else box.classList.add('play');

  if (!zoomed) {
    const open = () => openFigure(block, aid?.step);
    tools.push(tool('expand', t('Groß anzeigen'), open));
    if (aid?.advance) box.addEventListener('click', aid.advance);
    else if (!aid) box.addEventListener('click', open);
  }
  return { box, below: aid?.below ?? null, extra: aid?.extra ?? null, tools };
}

/** Full screen: pinch, drag, double tap; steps and parts keep working. */
async function openFigure(block, step) {
  const { box, below, extra, tools } = await build(block, { step, zoomed: true });
  const stage = h('div', { class: 'fig-zoom-stage' }, box);
  const layer = openModal(
    h(
      'div',
      { class: 'fig-zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('Abbildung im Vollbild') },
      h('div', { class: 'fig-zoom-bar' }, h('span', { class: 'hint' }, t('Zwei Finger oder Doppeltippen zum Vergrößern')), tools, tool('close', t('Schließen'), () => layer.close())),
      stage,
      below ? h('div', { class: 'fig-zoom-below' }, below, extra) : null,
    ),
  );
  panZoom(stage, box);
}

/* ---------- small preview for the gallery: loaded when it comes near the screen, opens full screen ---------- */

const thumbs = new WeakMap(); // button -> block
const loader = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      loader.unobserve(target);
      drawThumb(target, thumbs.get(target));
    }
  },
  { rootMargin: '400px 0px' },
);

async function drawThumb(btn, block) {
  const src = figureSrc(block);
  try {
    btn.innerHTML = await loadSvg(src);
  } catch {
    btn.append(h('img', { src, alt: '' }));
  }
  if (!block.schritte?.length) return;
  btn.classList.add('steps'); // a sequence is shown in its last step
  const last = block.schritte.length;
  for (const g of btn.querySelectorAll('[data-s]')) {
    const [from, to = Infinity] = g.dataset.s.split('-').map(Number);
    g.classList.toggle('on', from <= last && last <= to);
  }
}

export function figureThumb(block) {
  const btn = h('button', { type: 'button', class: 'figure-box', 'aria-label': t('Groß anzeigen'), onClick: () => openFigure(block) });
  thumbs.set(btn, block);
  loader.observe(btn);
  return btn;
}

/** Figure for a lesson page: picture, reading aid, caption with buttons. */
export async function figureView(block) {
  const { box, below, extra, tools } = await build(block);
  const caption = block.unterschrift ? h('figcaption', { html: inline(block.unterschrift) }) : null;
  return h('figure', {}, box, below, h('div', { class: `figure-foot${extra ? ' wide' : ''}` }, caption, extra, h('div', { class: 'figure-tools' }, tools)));
}
