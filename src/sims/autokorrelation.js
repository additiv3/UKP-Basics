// Intensity autocorrelation: two copies of a pulse are shifted against each other, the crystal signal is the overlap.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, label, scrub, clamp, tween, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { C } from '../core/constants.js';

export const meta = { titel: 'Autokorrelation abfahren', kurz: 'Der Puls misst sich selbst: zwei Kopien, ein Spiegel auf dem Schlitten' };
export const formel = ['\\begin{gathered}A(\\Delta t)=\\int I(t)\\,I(t-\\Delta t)\\,\\mathrm{d}t\\,,\\\\ \\tau=\\frac{\\tau_\\mathrm{AC}}{\\kappa}\\end{gathered}'];
export const aufgaben = [
  'Fahre die Verzögerung ab: Wann ist das Signal am größten? (Wenn beide Kopien genau übereinander liegen.)',
  'Vergleiche die Breite der Kurve mit der Pulsdauer: Um welchen Faktor ist sie breiter? (Gauß 1,41, sech² 1,54.)',
  'Schalte den Nachpuls ein: Woran erkennst du in der Kurve, ob er vor oder nach dem Hauptpuls kommt? (Gar nicht, die Autokorrelation ist immer symmetrisch.)',
];

const K = { gauss: 2 * Math.sqrt(Math.LN2), sech: 2 * Math.acosh(Math.SQRT2) }; // FWHM in units of the shape's own width

/** Intensity at time x in units of the pulse duration (FWHM), shape 'gauss' or 'sech'; with a weaker second pulse. */
export function pulse(x, shape, satellite = false) {
  const one = (u) => (shape === 'gauss' ? Math.exp(-((K.gauss * u) ** 2)) : 1 / Math.cosh(K.sech * u) ** 2);
  return one(x) + (satellite ? 0.3 * one(x - 2.6) : 0);
}

/** Autocorrelation on a grid of delays (units of the pulse duration), normalized to 1 at zero delay. */
export function autocorrelation(shape, satellite, delays) {
  const dx = 0.05;
  const xs = Array.from({ length: 281 }, (_, i) => -5 + i * dx);
  const I = xs.map((x) => pulse(x, shape, satellite));
  const at = (d) => xs.reduce((sum, x, i) => sum + I[i] * pulse(x - d, shape, satellite), 0);
  const top = at(0);
  return delays.map((d) => at(d) / top);
}

/** Full width at half maximum of a symmetric trace given for increasing delays. */
export function fwhm(delays, trace) {
  for (let i = Math.floor(delays.length / 2); i < delays.length - 1; i += 1) {
    if (trace[i] >= 0.5 && trace[i + 1] < 0.5) return 2 * (delays[i] + ((trace[i] - 0.5) / (trace[i] - trace[i + 1])) * (delays[i + 1] - delays[i]));
  }
  return NaN;
}

const RANGE = 4; // delays shown, in pulse durations
const GRID = Array.from({ length: 161 }, (_, i) => -RANGE + (i * 2 * RANGE) / 160);

export function mount(root) {
  let tau = 250; // fs
  let shape = 'gauss';
  let sat = false;
  let delay = 0.9; // in pulse durations
  let seen = RANGE; // the trace is drawn up to this delay
  let trace = [];
  let cancel = null;
  let plot = null;

  const at = (d) => {
    const i = clamp(((d + RANGE) / (2 * RANGE)) * 160, 0, 159.999);
    const k = Math.floor(i);
    return trace[k] + (trace[k + 1] - trace[k]) * (i - k);
  };

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.98,
    draw(ctx, W, H, pal) {
      const x = 42;
      const w = W - x - 12;
      const top = { x, y: 24, w, h: H * 0.32 };
      const a = new Plot(ctx, pal, top, { xmin: -RANGE, xmax: RANGE + 2, ymin: 0, ymax: 1.15 });
      label(ctx, t('Zwei Kopien im Kristall'), x, 15, { color: pal.muted, size: 11.5, weight: 600 });
      const I1 = (v) => pulse(v, shape, sat);
      const I2 = (v) => pulse(v - delay, shape, sat);
      a.curve((v) => I1(v) * I2(v), { color: pal.violet, fill: alpha(pal.violet, 0.5), steps: 260 });
      a.curve(I1, { color: pal.accent, width: 2.4, steps: 260 });
      a.curve(I2, { color: pal.laser, width: 2.4, steps: 260 });
      label(ctx, t('fest'), a.X(-0.75), a.Y(0.86), { color: pal.accent, bold: true, size: 12, align: 'right' });
      label(ctx, t('verzögert'), a.X(delay + 0.75), a.Y(0.86), { color: pal.laser, bold: true, size: 12 });
      ctx.strokeStyle = pal.soft;
      ctx.beginPath();
      ctx.moveTo(x, a.Y(0));
      ctx.lineTo(x + w, a.Y(0));
      ctx.stroke();

      const y0 = top.y + top.h + 40;
      const p = new Plot(ctx, pal, { x, y: y0, w, h: H - y0 - 40 }, { xmin: -RANGE * tau, xmax: RANGE * tau, ymin: 0, ymax: 1.12 });
      plot = p;
      p.axes({ xlabel: 'Verzögerung Δt in fs', ylabel: 'Signal des Kristalls', yticks: [0, 0.5, 1], yfmt: (v) => num(v, 2), xfmt: (v) => num(v, 3) });
      p.curve((v) => (v / tau <= seen ? at(v / tau) : NaN), { color: pal.violet, width: 2.8, steps: 240 });
      if (seen >= RANGE) {
        const wd = fwhm(GRID, trace);
        const l = p.X((-wd / 2) * tau);
        const r = p.X((wd / 2) * tau);
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(l, p.Y(0.5));
        ctx.lineTo(r, p.Y(0.5));
        ctx.stroke();
        label(ctx, 'τ_AC', r + 6, p.Y(0.5) + 4, { color: pal.text, bold: true, size: 12.5, halo: pal.surface2 });
      }
      p.dot(delay * tau, at(delay), { color: pal.violet, r: 7 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Oben zwei gegeneinander verschobene Pulse mit markiertem Überlapp, unten das Kristallsignal über der Verzögerung'));
  scrub(view.canvas, (px) => {
    if (!plot) return;
    cancel?.();
    seen = RANGE;
    delay = clamp(plot.inv(px) / tau, -RANGE, RANGE);
    show();
  });

  const run = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    cancel?.();
    cancel = tween(4200, (u) => {
      delay = -RANGE + 2 * RANGE * u;
      seen = delay;
      show();
    });
  } }, t('Verzögerung abfahren'));

  const out = readouts();
  const ctl = control({ label: 'Pulsdauer τ (FWHM)', unit: 'fs', min: 30, max: 10000, value: tau, log: true, onInput: (v) => { tau = v; show(); } });
  const pick = segmented([{ id: 'gauss', label: 'Gauß' }, { id: 'sech', label: 'sech²' }], shape, (id) => { shape = id; update(); });
  const satPick = segmented([{ id: 'no', label: 'sauberer Puls' }, { id: 'yes', label: 'mit Nachpuls' }], 'no', (id) => { sat = id === 'yes'; update(); });

  function show() {
    const wd = fwhm(GRID, trace);
    out.update([
      { label: 'Breite der Kurve τ_AC', value: si(wd * tau * 1e-15, 's') },
      { label: 'Faktor κ = τ_AC/τ', value: num(wd, 3), tone: 'accent' },
      { label: 'Verzögerung Δt', value: `${num(delay * tau, 3)} fs` },
      { label: 'Weg des Schlittens Δt·c/2', value: `${num(delay * tau * 1e-15 * C * 0.5 * 1e6, 3)} µm` },
    ]);
    view.redraw();
  }
  function update() {
    trace = autocorrelation(shape, sat, GRID);
    show();
  }
  update();

  root.append(
    group(box, run, pick, satPick, ctl.el, out.el),
    note('Du kannst auch direkt im unteren Diagramm ziehen. Der Faktor κ hängt von der angenommenen Pulsform ab. Schreib deshalb im Methodenteil immer dazu, welche Form du angenommen hast.'),
  );
}
