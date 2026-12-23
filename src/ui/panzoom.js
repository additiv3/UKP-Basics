// Pinch, drag, double tap and mouse wheel for a full-screen figure. target fills the stage and is scaled around its
// centre, so scale 1 with no offset is "fit to screen".
const MAX = 6;
const DOUBLE = 2.6; // scale after a double tap
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Offset that keeps the point (px, py), measured from the stage centre, in place while the scale changes. */
export const zoomAt = ({ s, x, y }, next, px, py) => ({ s: next, x: px - ((px - x) * next) / s, y: py - ((py - y) * next) / s });

export function panZoom(stage, target) {
  const pts = new Map(); // active pointers, relative to the stage centre
  let view = { s: 1, x: 0, y: 0 };
  let grip = null; // state at the start of the gesture
  let moved = false;
  let lastTap = null;

  function apply(next, smooth = false) {
    const s = clamp(next.s, 1, MAX);
    const mx = ((s - 1) * stage.clientWidth) / 2;
    const my = ((s - 1) * stage.clientHeight) / 2;
    view = { s, x: clamp(next.x, -mx, mx), y: clamp(next.y, -my, my) };
    target.style.transition = smooth ? 'transform 0.22s ease' : 'none';
    target.style.transform = `translate(${view.x}px, ${view.y}px) scale(${s})`;
    stage.classList.toggle('zoomed', s > 1.01);
  }

  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };
  const mid = () => {
    const p = [...pts.values()];
    const n = p.length;
    return { x: p.reduce((a, q) => a + q.x, 0) / n, y: p.reduce((a, q) => a + q.y, 0) / n, d: n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const regrip = () => {
    grip = pts.size ? { m: mid(), view } : null;
  };

  stage.addEventListener('pointerdown', (e) => {
    if (pts.size === 0) moved = false;
    pts.set(e.pointerId, local(e));
    regrip();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, local(e));
    const m = mid();
    if (!moved && Math.hypot(m.x - grip.m.x, m.y - grip.m.y) < 6 && pts.size < 2) return;
    if (!moved) stage.setPointerCapture?.(e.pointerId);
    moved = true;
    const s = grip.m.d ? clamp((grip.view.s * m.d) / grip.m.d, 1, MAX) : grip.view.s;
    const z = zoomAt(grip.view, s, grip.m.x, grip.m.y);
    apply({ s, x: z.x + m.x - grip.m.x, y: z.y + m.y - grip.m.y });
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return;
    regrip();
    if (pts.size || moved || e.type !== 'pointerup') return;
    const p = local(e);
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30) {
      apply(view.s > 1.01 ? { s: 1, x: 0, y: 0 } : zoomAt(view, DOUBLE, p.x, p.y), true);
      lastTap = null;
    } else lastTap = { t: now, ...p };
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const p = local(e);
      apply(zoomAt(view, clamp(view.s * Math.exp(-e.deltaY * 0.002), 1, MAX), p.x, p.y));
    },
    { passive: false },
  );
  // the end of a drag is not a tap on a part of the figure
  stage.addEventListener('click', (e) => moved && e.stopPropagation(), true);
}
