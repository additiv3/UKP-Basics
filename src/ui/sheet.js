// Bottom sheet on top of the page (glossary look-up, read-up, calculator): grip, head, scrolling body, action row.
// Closes with the cross, a tap beside it, Escape or by dragging the head down.
import { h } from './dom.js';
import { icon } from './icons.js';
import { openModal } from './modal.js';
import { t } from '../core/i18n.js';

const CLOSE_DRAG = 90; // px

function dragToClose(sheet, handle, close) {
  let from = null;
  const move = (y) => {
    sheet.style.transform = y > 0 ? `translateY(${y}px)` : '';
  };
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    from = e.clientY;
    handle.setPointerCapture?.(e.pointerId);
    sheet.style.transition = 'none';
  });
  handle.addEventListener('pointermove', (e) => from !== null && move(e.clientY - from));
  const end = (e) => {
    if (from === null) return;
    const far = e.type === 'pointerup' && e.clientY - from > CLOSE_DRAG;
    from = null;
    sheet.style.transition = 'transform 0.2s ease';
    if (far) close();
    else move(0);
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}

/**
 * label: name for screen readers; title: visible heading; head: elements left of the close button;
 * actions: buttons below the body; cls: extra class. Returns { el, body, close }.
 */
export function openSheet({ label, title = null, head = [], actions = [], cls = '', onClose }) {
  const close = () => layer.close();
  const body = h('div', { class: 'sheet-body' });
  const top = h(
    'div',
    { class: 'sheet-top' },
    h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }),
    h('div', { class: 'sheet-head' }, head, h('strong', { class: 'grow' }, title), h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('Schließen'), html: icon('close', 20), onClick: close })),
  );
  const el = h('div', { class: `sheet ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, top, body, actions.length ? h('div', { class: 'sheet-actions' }, actions) : null);
  const backdrop = h('div', { class: 'sheet-backdrop', onClick: (e) => e.target === backdrop && close() }, el);
  dragToClose(el, top, close);
  const layer = openModal(backdrop, onClose);
  return { el, body, close };
}
