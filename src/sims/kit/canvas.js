// Canvas side of the simulations: theme colours, a sharp canvas that redraws itself, heat maps, animation, dragging.
import { h } from '../../ui/dom.js';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Current theme colors, read from the CSS custom properties (so canvases follow light/dark). */
function palette() {
  const cs = getComputedStyle(document.documentElement);
  const g = (n) => cs.getPropertyValue(n).trim();
  return {
    text: g('--text'),
    muted: g('--muted'),
    line: g('--line'),
    grid: g('--fig-grid'),
    accent: g('--accent'),
    bright: g('--accent-bright'),
    laser: g('--fig-laser'),
    warm: g('--fig-warm'),
    violet: g('--fig-violet'),
    crack: g('--fig-crack'),
    fill: g('--fig-fill'),
    surface: g('--surface'),
    surface2: g('--surface-2'),
    ok: g('--ok'),
    bad: g('--bad'),
    xp: g('--xp'),
    soft: g('--fig-soft'),
  };
}

export const alpha = (color, a) => `color-mix(in srgb, ${color} ${Math.round(a * 100)}%, transparent)`;

const rgb = (hex) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  const n = parseInt(m ? m[1] : '888888', 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

/** Sequential colour ramp for maps: ramp(pal)(0..1) -> [r, g, b]. Starts at the figure background, light and dark theme. */
export function ramp(pal) {
  const [r, g, b] = rgb(pal.surface);
  const stops = r + g + b < 380 ? [rgb(pal.surface2), [128, 44, 20], rgb(pal.laser), [255, 226, 140]] : [rgb(pal.surface2), [255, 188, 150], rgb(pal.laser), [116, 18, 4]];
  return (v) => {
    const u = clamp(v, 0, 1) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(u));
    const f = u - i;
    return stops[i].map((c, k) => c + (stops[i + 1][k] - c) * f);
  };
}

/** Low-resolution scalar field drawn smoothly into a rectangle. value(i, j) -> 0..1 for column i, row j. */
export function heatmap(cols, rows) {
  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const octx = off.getContext('2d');
  const img = octx.createImageData(cols, rows);
  return {
    cols,
    rows,
    paint(ctx, { x, y, w, h: hh }, color, value) {
      const d = img.data;
      for (let j = 0, k = 0; j < rows; j += 1) {
        for (let i = 0; i < cols; i += 1, k += 4) {
          const c = color(value(i, j));
          d[k] = c[0];
          d[k + 1] = c[1];
          d[k + 2] = c[2];
          d[k + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, x, y, w, hh);
      ctx.restore();
    },
  };
}

const mq = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-color-scheme: dark)') : null;

/**
 * A canvas that fills its box, is DPR-aware and redraws on resize and theme change.
 * draw(ctx, w, h, pal) gets CSS pixel units. Returns { canvas, redraw }.
 */
export function canvasView(box, { aspect = 0.6, draw }) {
  const canvas = h('canvas', { class: 'sim-canvas', role: 'img' });
  canvas.style.aspectRatio = `1 / ${aspect}`;
  box.append(canvas);
  const ctx = canvas.getContext('2d');
  let raf = 0;
  let size = { w: 0, h: 0 };

  const paint = () => {
    raf = 0;
    if (!canvas.isConnected) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = canvas.clientWidth;
    const hh = canvas.clientHeight;
    if (!w || !hh) return;
    if (size.w !== w || size.h !== hh || canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hh * dpr);
      size = { w, h: hh };
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    draw(ctx, w, hh, palette());
  };
  const redraw = () => {
    if (!raf) raf = requestAnimationFrame(paint);
  };
  new ResizeObserver(redraw).observe(canvas);
  mq?.addEventListener?.('change', redraw);
  redraw();
  return { canvas, redraw, ctx };
}

/** Animation loop that pauses while the canvas is off-screen or detached. fn(dt_seconds, t_seconds). */
export function animate(canvas, fn) {
  if (reducedMotion()) return () => {};
  let running = false;
  let visible = true;
  let last = 0;
  let t0 = 0;
  let id = 0;
  const frame = (now) => {
    if (!canvas.isConnected) return stop();
    if (!t0) t0 = now;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    fn(dt, (now - t0) / 1000);
    id = requestAnimationFrame(frame);
  };
  const start = () => {
    if (running || !visible) return;
    running = true;
    last = performance.now();
    id = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(id);
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start();
    else stop();
  });
  io.observe(canvas);
  start();
  return () => {
    stop();
    io.disconnect();
  };
}

/** Run fn(progress 0..1) once over `ms` milliseconds with ease-in-out; jumps to the end with reduced motion. Returns cancel(). */
export function tween(ms, fn, done) {
  if (reducedMotion()) {
    fn(1);
    done?.();
    return () => {};
  }
  let id = 0;
  const t0 = performance.now();
  const step = (now) => {
    const u = clamp((now - t0) / ms, 0, 1);
    fn(u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2);
    if (u < 1) id = requestAnimationFrame(step);
    else done?.();
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

/**
 * Direct manipulation: drag (or tap) on a figure, onMove(px, py) in CSS pixels of the canvas.
 * Vertical swipes keep scrolling the page: a touch only counts after a horizontal move or as a tap.
 */
export function scrub(canvas, onMove) {
  canvas.classList.add('scrub');
  let start = null;
  let active = false;
  const send = (e) => {
    const r = canvas.getBoundingClientRect();
    onMove(e.clientX - r.left, e.clientY - r.top);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    start = { x: e.clientX, id: e.pointerId };
    active = e.pointerType === 'mouse';
    if (active) {
      canvas.setPointerCapture?.(e.pointerId);
      send(e);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!active && Math.abs(e.clientX - start.x) > 6) {
      active = true;
      canvas.setPointerCapture?.(e.pointerId);
    }
    if (active) send(e);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (start && !active) send(e); // tap
    start = null;
    active = false;
  });
  canvas.addEventListener('pointercancel', () => {
    start = null;
    active = false;
  });
}
