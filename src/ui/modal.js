// One stack for everything that lies on top of the page (sheets, full-screen figures): the page behind does not
// scroll, Escape closes the topmost layer, navigation closes all, and the focus returns to where it was.
const stack = [];

function onKey(e) {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  stack[stack.length - 1]?.close();
}

const closeAll = () => {
  while (stack.length) stack[stack.length - 1].close();
};

export const modalOpen = () => stack.length > 0;

/** Show el as a modal layer. Returns { close }; onClose runs exactly once, however the layer is closed. */
export function openModal(el, onClose) {
  const before = document.activeElement;
  const layer = {
    close() {
      const i = stack.indexOf(layer);
      if (i < 0) return;
      stack.splice(i, 1);
      el.remove();
      if (!stack.length) {
        document.body.classList.remove('modal-open');
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('hashchange', closeAll);
      }
      if (before?.isConnected && !before.matches('input, textarea')) before.focus({ preventScroll: true }); // inputs would open the keyboard
      onClose?.();
    },
  };
  if (!stack.length) {
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', closeAll);
  }
  stack.push(layer);
  document.body.append(el);
  document.body.classList.add('modal-open');
  return layer;
}
