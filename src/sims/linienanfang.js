// Start and end of a scanned track: the scanner has to accelerate, the laser keeps its rate, so pulses pile up.
// Lengths in µm, times in µs (1 m/s = 1 µm/µs), constant acceleration as the simplest model of a scanner.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, animate, control, segmented, readouts, group, note, label, reducedMotion, alpha, clamp } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = [
  's_\\mathrm{a}=\\frac{v^2}{2a},\\qquad t_\\mathrm{a}=\\frac{v}{a},\\qquad \\Delta x=\\frac{v}{f}',
];
export const aufgaben = [
  'Verdopple die Scangeschwindigkeit: Wie wächst der Beschleunigungsweg? (Auf das Vierfache, denn $s_\\mathrm{a}\\propto v^2$. Deshalb fällt das Problem bei schnellen Scans besonders auf.)',
  'Schalte den Laser verzögert ein, bis der Einbrand am Anfang verschwindet: Was ist der Preis? (Die Spur beginnt später und wird kürzer. Am Ende bleibt der Einbrand, wenn du nicht auch früher abschaltest.)',
  'Wechsle zu Skywriting: Warum ist der Boden jetzt gleichmäßig, und was kostet es? (Der Laser arbeitet nur, während der Spiegel mit voller Geschwindigkeit läuft. Anlauf und Auslauf kosten Zeit bei jeder Spur.)',
];

const RATIO = Math.E ** 2; // F/F_th of the example, the most efficient fluence
const W0 = 10; // µm

/** Motion rest -> v -> rest over the distance L with constant acceleration a (m/s²). at(t): position in µm after t µs. */
export function motion({ v, a, L }) {
  const A = a * 1e-6; // µm/µs²
  const top = Math.min(v, Math.sqrt(A * L));
  const ta = top / A;
  const sa = (top * top) / (2 * A);
  const T = 2 * ta + (L - 2 * sa) / top;
  const at = (time) => {
    if (time <= 0) return 0;
    if (time >= T) return L;
    if (time < ta) return 0.5 * A * time * time;
    if (time < T - ta) return sa + top * (time - ta);
    return L - 0.5 * A * (T - time) ** 2;
  };
  const speed = (x) => (x <= 0 || x >= L ? 0 : Math.min(top, Math.sqrt(2 * A * x), Math.sqrt(2 * A * (L - x))));
  return { top, ta, sa, T, at, speed };
}

/** Run-up of a track with skywriting: distance until the scanner has reached v. */
export const runUp = ({ v, a }) => (v * v) / (2 * a * 1e-6);

/** Pulse positions on a track from 0 to L. mode: 'direkt' (laser on after `delay` µs), 'anlauf' (skywriting), 'weg' (one pulse per path length). f in kHz. */
export function pulses({ v, f, a, L, mode, delay = 0 }) {
  const dt = 1e3 / f;
  if (mode !== 'direkt') return Array.from({ length: Math.floor(L / (v * dt) + 1e-9) + 1 }, (_, i) => i * v * dt);
  const m = motion({ v, a, L });
  const out = [];
  for (let time = delay; time <= m.T + 1e-9; time += dt) out.push(m.at(time));
  return out;
}

/** Depth along the middle of the track in units of delta, on n points between x0 and x1. */
function trackDepth(xs, { x0, x1, n }, w0 = W0, ratio = RATIO) {
  const z = new Float64Array(n);
  const L = Math.log(ratio);
  const R = w0 * Math.sqrt(L / 2);
  const step = (x1 - x0) / (n - 1);
  for (const c of xs) {
    for (let i = Math.max(0, Math.ceil((c - R - x0) / step)); i <= Math.min(n - 1, Math.floor((c + R - x0) / step)); i += 1) {
      z[i] += L - 2 * ((x0 + i * step - c) / w0) ** 2;
    }
  }
  return z;
}

export function mount(root) {
  let v = 2; // m/s
  let f = 400; // kHz
  let a = 2e4; // m/s²
  let L = 600; // µm
  let mode = 'direkt';
  let delay = 0; // µs
  let run = 1;
  let hold = 1.2;
  let state = null;

  function solve() {
    const cfg = { v, f, a, L, mode, delay };
    const xs = pulses(cfg);
    const lead = mode === 'anlauf' ? runUp(cfg) : 0;
    const margin = Math.min(lead, 0.35 * L) + 2.4 * W0;
    const win = { x0: -margin, x1: L + margin, n: 420 };
    const move = motion({ v, a, L: L + 2 * lead });
    const dx = (v * 1e3) / f;
    const Rc = W0 * Math.sqrt(Math.log(RATIO) / 2);
    const nominal = ((4 / 3) * Math.log(RATIO) * Rc) / dx; // depth in the middle of an endless track
    const z = trackDepth(xs, win);
    return { xs, lead, win, move, dx, nominal, z, peak: Math.max(...z) / nominal };
  }

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.92,
    draw(ctx, W, H, pal) {
      const { xs, lead, win, move, nominal, z } = state;
      const halo = pal.surface2;
      const X = (x) => 8 + ((x - win.x0) / (win.x1 - win.x0)) * (W - 16);
      const now = run * move.T; // µs since the scanner started
      const head = move.at(now) - lead;
      const done = run >= 1;

      /* speed over the path */
      const [v0, v1] = [24, H * 0.27];
      const V = (q) => v1 - (q / v) * (v1 - v0 - 6);
      ctx.beginPath();
      ctx.moveTo(X(win.x0), v1);
      for (let px = 0; px <= 160; px += 1) {
        const x = win.x0 + (px / 160) * (win.x1 - win.x0);
        ctx.lineTo(X(x), V(move.speed(x + lead)));
      }
      ctx.lineTo(X(win.x1), v1);
      ctx.closePath();
      ctx.fillStyle = alpha(pal.accent, 0.22);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, t('Geschwindigkeit des Fokus'), 10, 16, { color: pal.accent, bold: true, size: 11.5, halo });

      /* pulses on the track, seen from above */
      const yT = H * 0.42;
      const r = Math.max(3, (W0 / (win.x1 - win.x0)) * (W - 16));
      ctx.strokeStyle = pal.soft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(0), yT);
      ctx.lineTo(X(L), yT);
      ctx.stroke();
      const shown = done ? xs : xs.filter((x) => x <= head + 1e-6);
      ctx.fillStyle = alpha(pal.laser, clamp(2.2 / Math.max(3, (2 * W0) / state.dx), 0.04, 0.35));
      for (const x of shown) {
        ctx.beginPath();
        ctx.arc(X(x), yT, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = alpha(pal.text, 0.5);
      if (X(state.dx) - X(0) > 5) {
        for (const x of shown) {
          ctx.beginPath();
          ctx.arc(X(x), yT, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (!done && head >= win.x0 && head <= win.x1) {
        const on = mode === 'anlauf' ? head >= 0 && head <= L : now >= delay;
        ctx.beginPath();
        ctx.arc(X(head), yT, r + 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = on ? pal.laser : pal.muted;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      label(ctx, t('Pulse von oben'), 10, yT - r - 10, { color: pal.text, bold: true, size: 11.5, halo });

      /* cross-section along the track */
      const y0 = H * 0.6;
      const y1 = H - 8;
      const zmax = Math.max(2.2, Math.min(state.peak * 1.1, 8)) * nominal;
      const part = done ? z : trackDepth(shown, win);
      const Y = (q) => y0 + (Math.min(q, zmax) / zmax) * (y1 - y0 - 10);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      part.forEach((q, i) => ctx.lineTo(X(win.x0 + (i / (win.n - 1)) * (win.x1 - win.x0)), Y(q)));
      ctx.lineTo(W, y0);
      ctx.lineTo(W, y1);
      ctx.lineTo(0, y1);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.ok;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(nominal));
      ctx.lineTo(X(L), Y(nominal));
      ctx.stroke();
      ctx.restore();
      label(ctx, t('Schnitt längs der Spur'), 10, y0 - 8, { color: pal.text, bold: true, size: 11.5, halo });
      label(ctx, t('Solltiefe'), X(L / 2), Y(nominal) + 15, { color: pal.ok, bold: true, size: 11.5, align: 'center', halo: pal.grid });
    },
  });
  view.canvas.setAttribute('aria-label', t('Geschwindigkeit des Scanners, Pulse von oben und Schnitt längs einer Spur'));
  animate(view.canvas, (dt) => {
    if (hold > 0) {
      hold -= dt;
      if (hold <= 0) run = 0;
      return;
    }
    run = Math.min(1, run + dt / 3.4);
    if (run >= 1) hold = 2.4;
    view.redraw();
  });

  const out = readouts();
  const wait = control({ label: 'Laser einschalten nach', unit: 'µs', min: 0, max: 200, value: delay, step: 1, onInput: (x) => { delay = x; update(); } });
  const modes = segmented([{ id: 'direkt', label: 'Direkt' }, { id: 'anlauf', label: 'Skywriting' }, { id: 'weg', label: 'Nach Weg' }], mode, (id) => {
    mode = id;
    wait.el.hidden = mode !== 'direkt';
    update();
  });
  const ctrls = [
    control({ label: 'Scangeschwindigkeit v', unit: 'm/s', min: 0.2, max: 10, value: v, log: true, onInput: (x) => { v = x; update(); } }),
    control({ label: 'Repetitionsrate f', unit: 'kHz', min: 50, max: 2000, value: f, log: true, onInput: (x) => { f = x; update(); } }),
    control({ label: 'Beschleunigung a (frei gewählt)', unit: 'm/s²', min: 2000, max: 100000, value: a, log: true, onInput: (x) => { a = x; update(); } }),
    control({ label: 'Länge der Spur', unit: 'µm', min: 200, max: 3000, value: L, log: true, onInput: (x) => { L = x; update(); } }),
  ];

  function update() {
    state = solve();
    run = 1;
    if (!reducedMotion()) hold = 1.2;
    const { xs, move, dx, peak } = state;
    const first = xs.filter((x) => x <= 2 * W0).length;
    out.update([
      { label: 'Beschleunigungsweg s_a', value: si((move.top ** 2 / (2 * a)), 'm') },
      { label: 'Pulsabstand in der Mitte', value: si(((move.top * 1e3) / f) * 1e-6, 'm') },
      { label: 'Pulse auf den ersten 20 µm', value: t('{a} statt {b}', { a: num(first, 3), b: num(Math.floor((2 * W0) / dx) + 1, 3) }), tone: first > 1.3 * (Math.floor((2 * W0) / dx) + 1) ? 'warn' : 'ok' },
      { label: 'Größte Tiefe', value: t('{a} × Solltiefe', { a: num(peak, 2) }), tone: peak > 1.15 ? 'warn' : 'ok' },
      { label: 'Zeit pro Spur', value: si(move.T * 1e-6, 's') },
      { label: 'Davon Beschleunigen und Bremsen', value: `${num(((2 * move.ta) / move.T) * 100, 2)} %` },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, modes, wait.el, ...ctrls.map((c) => c.el), out.el),
    note('Modell: gleichmäßige Beschleunigung, w₀ = 10 µm, F/F_th = e². Ein echter Galvo läuft dem Sollwert mit einem Schleppverzug hinterher. „Nach Weg“ heißt: Die Steuerung löst jeden Puls nach zurückgelegtem Weg aus, die Repetitionsrate schwankt dann.'),
  );
}
