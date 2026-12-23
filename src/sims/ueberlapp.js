// Pulse spacing, overlap and hatch: accumulated fluence of a scanned field, seen from above.
// All pulses are identical Gaussians, so the field map factorises: Phi(x, y) = 2F * A(x) * B(y).
// Values are given in units of the mean fluence F of one pulse; their average is N_2D = pi w0² / (dx * h).
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, animate, control, readouts, group, note, heatmap, ramp, label, dimension, reducedMotion, clamp, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Pulsabstand, Überlapp und Hatch', kurz: 'Scangeschwindigkeit, Repetitionsrate und Spurabstand zusammen denken' };
export const formel = [
  '\\Delta x=\\frac{v}{f},\\qquad O=1-\\frac{\\Delta x}{2w_0}',
  'N_\\mathrm{2D}=\\frac{\\pi w_0^2}{\\Delta x\\,h},\\qquad \\Phi=N_\\mathrm{2D}\\,F',
];
export const aufgaben = [
  'Verdopple die Scangeschwindigkeit: Wie ändern sich Pulsabstand und akkumulierte Fluenz? (Doppelter Abstand, halbe Fluenz.)',
  'Welche Geschwindigkeit brauchst du bei 500 kHz für 90 % Überlapp, wenn $w_0=10\\,\\mu\\mathrm{m}$ ist? ($\\Delta x=2\\,\\mu\\mathrm{m}$, also 1 m/s.)',
  'Vergrößere den Spurabstand $h$ über $w_0$ hinaus: Ab wann siehst du Rillen zwischen den Spuren? (Bei $h=w_0$ schwankt die Dosis erst um etwa 1 %, bei $h=1{,}5\\,w_0$ schon um gut 20 %.)',
];

/** Modulation (max - min)/(max + min) of a row of equal Gaussians exp(-2 x²/w²) with spacing d. */
export function ripple(d, w) {
  const sum = (x) => {
    let s = 0;
    const k = Math.ceil((3 * w) / d) + 1;
    for (let i = -k; i <= k; i += 1) s += Math.exp((-2 * (x - i * d) ** 2) / (w * w));
    return s;
  };
  const a = sum(0);
  const b = sum(d / 2);
  return (a - b) / (a + b);
}

const COLS = 150;
const HOLD = 2.2; // s, finished field before the scan starts again

export function mount(root) {
  let v = 1; // m/s
  let f = 200; // kHz
  let w0 = 10; // µm
  let hatch = 8; // µm
  let run = 1; // scan progress, 1 = field finished
  let hold = 0.8;

  const calc = () => {
    const dx = (v / (f * 1e3)) * 1e6; // µm
    const D = 2 * w0;
    return {
      dx,
      D,
      oLine: Math.max(0, 1 - dx / D),
      oHatch: Math.max(0, 1 - hatch / D),
      nLine: D / dx,
      n2d: (Math.PI * w0 * w0) / (dx * hatch),
      rate: v * hatch, // mm²/s: (v·10³ mm/s)·(h·10⁻³ mm)
      ripple: Math.max(ripple(dx, w0), ripple(hatch, w0)),
    };
  };

  const g = (d) => Math.exp((-2 * d * d) / (w0 * w0));
  let map = heatmap(COLS, 100);
  let geo = null; // cached field geometry for the current settings and canvas size

  function layout(mapW, mapH) {
    const c = calc();
    const key = [mapW, mapH, v, f, w0, hatch].join();
    if (geo?.key === key) return geo;
    const winW = clamp(Math.max(6 * c.D, 6.5 * c.dx), 0, 40 * c.D);
    const s = mapW / winW;
    const winH = mapH / s;
    const rows = Math.round((COLS * mapH) / mapW);
    if (map.rows !== rows) map = heatmap(COLS, rows);
    const usable = Math.max(0, winH - 2.4 * w0);
    const lines = Math.min(240, Math.floor(usable / hatch) + 1);
    const y0 = winH / 2 - ((lines - 1) * hatch) / 2;
    const ys = Array.from({ length: lines }, (_, j) => y0 + j * hatch);
    // very dense pulses are bundled (sampling w0/8 is far below the spot size)
    const bundle = Math.max(1, Math.floor(w0 / 8 / c.dx));
    const step = c.dx * bundle;
    const xs = [];
    for (let x = -2 * w0; x <= winW + 2 * w0; x += step) xs.push(x);
    const xc = Array.from({ length: COLS }, (_, i) => ((i + 0.5) / COLS) * winW);
    const yc = Array.from({ length: rows }, (_, j) => ((j + 0.5) / rows) * winH);
    const A = xc.map((x) => bundle * xs.reduce((sum, xi) => sum + g(x - xi), 0));
    const lineG = ys.map((yl) => yc.map((y) => g(y - yl)));
    const cum = [yc.map(() => 0)];
    for (const row of lineG) cum.push(row.map((q, j) => q + cum[cum.length - 1][j]));
    const top = Math.max(2, 2 * Math.max(...A) * Math.max(...cum[lines]));
    geo = { key, c, winW, winH, s, ys, xs, step, bundle, xc, yc, A, lineG, cum, lines, top };
    return geo;
  }

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.72,
    draw(ctx, W, H, pal) {
      const side = 54; // profile across the tracks
      const q = layout(W - side, H);
      const { c, s, ys, xs, lines, winW } = q;
      const col = ramp(pal);
      // scan position: meander over all lines
      const pos = run * lines;
      const j = Math.min(lines - 1, Math.floor(pos));
      const done = run >= 1;
      const dir = j % 2 ? -1 : 1;
      const u = pos - j;
      const headX = dir > 0 ? u * winW : (1 - u) * winW;
      const part = done ? null : q.xc.map((x) => {
        let sum = 0;
        for (const xi of xs) if (dir > 0 ? xi <= headX : xi >= headX) sum += g(x - xi);
        return sum * q.bundle;
      });
      const before = q.cum[done ? lines : j];
      map.paint(ctx, { x: 0, y: 0, w: W - side, h: H }, col, (i, r) => (2 * (q.A[i] * before[r] + (part ? part[i] * q.lineG[j][r] : 0))) / q.top);

      // spot outlines while single pulses can be told apart
      if (c.dx * s > 7) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W - side, H);
        ctx.clip();
        ctx.strokeStyle = alpha(pal.text, 0.35);
        ctx.lineWidth = 1;
        ys.forEach((yl, li) => {
          if (!done && li > j) return;
          for (const xi of xs) {
            if (!done && li === j && (dir > 0 ? xi > headX : xi < headX)) continue;
            ctx.beginPath();
            ctx.arc(xi * s, yl * s, w0 * s, 0, Math.PI * 2);
            ctx.stroke();
          }
        });
        ctx.restore();
      }
      // beam
      if (!done) {
        ctx.save();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2;
        ctx.fillStyle = alpha(pal.laser, 0.55);
        ctx.beginPath();
        ctx.arc(headX * s, ys[j] * s, w0 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      const halo = pal.surface2;
      // dimensions, only if there is room for them
      if (done) {
        const k = xs.findIndex((x) => x * s > (W - side) * 0.25);
        if (c.dx * s > 24 && k >= 0 && xs[k + 1] * s < W - side - 10) dimension(ctx, xs[k] * s, xs[k + 1] * s, ys[0] * s, 'Δx', { color: pal.text, halo });
        if (hatch * s > 24 && lines > 1) {
          const x = 16;
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x, ys[0] * s);
          ctx.lineTo(x, ys[1] * s);
          ctx.moveTo(x - 5, ys[0] * s);
          ctx.lineTo(x + 5, ys[0] * s);
          ctx.moveTo(x - 5, ys[1] * s);
          ctx.lineTo(x + 5, ys[1] * s);
          ctx.stroke();
          label(ctx, 'h', x + 8, ((ys[0] + ys[1]) / 2) * s, { color: pal.text, bold: true, size: 13, base: 'middle', halo });
        }
      }

      /* profile across the tracks, averaged along the scan direction */
      const x0 = W - side;
      ctx.fillStyle = pal.surface;
      ctx.fillRect(x0, 0, side, H);
      const mean = (2 * w0 * Math.sqrt(Math.PI / 2)) / c.dx; // 2F * average of A(x)
      const prof = q.cum[done ? lines : j].map((b, r) => mean * (b + (done ? 0 : u * q.lineG[j][r])));
      const pmax = Math.max(1e-9, mean * Math.max(...q.cum[lines]));
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      prof.forEach((y, r) => ctx.lineTo(x0 + 3 + (y / pmax) * (side - 10), ((r + 0.5) / prof.length) * H));
      ctx.lineTo(x0, H);
      ctx.closePath();
      ctx.fillStyle = alpha(pal.laser, 0.3);
      ctx.fill();
      ctx.strokeStyle = pal.laser;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = pal.soft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, 0);
      ctx.lineTo(x0 + 0.5, H);
      ctx.stroke();
      label(ctx, 'Φ(y)', W - 6, 15, { color: pal.text, bold: true, size: 11.5, align: 'right', halo: pal.surface });

      // scale bar
      const bar = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((b) => b * s > W * 0.13) ?? 2000;
      ctx.fillStyle = pal.text;
      ctx.fillRect(x0 - 10 - bar * s, H - 13, bar * s, 3);
      label(ctx, `${num(bar, 2)} µm`, x0 - 10, H - 18, { color: pal.text, bold: true, size: 11, align: 'right', halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Draufsicht: akkumulierte Fluenz eines gescannten Feldes mit Pulsabstand und Spurabstand, rechts das Profil quer zu den Spuren'));
  animate(view.canvas, (dt) => {
    if (hold > 0) {
      hold -= dt;
      if (hold <= 0) run = 0;
      return;
    }
    run += dt / clamp((geo?.lines ?? 6) * 0.7, 2.5, 7);
    if (run >= 1) {
      run = 1;
      hold = HOLD;
    }
    view.redraw();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Scangeschwindigkeit v', unit: 'm/s', min: 0.01, max: 20, value: v, log: true, onInput: (x) => { v = x; update(); } }),
    control({ label: 'Repetitionsrate f', unit: 'kHz', min: 1, max: 5000, value: f, log: true, onInput: (x) => { f = x; update(); } }),
    control({ label: 'Strahlradius w₀', unit: 'µm', min: 2, max: 50, value: w0, log: true, onInput: (x) => { w0 = x; update(); } }),
    control({ label: 'Spurabstand (Hatch) h', unit: 'µm', min: 1, max: 100, value: hatch, log: true, onInput: (x) => { hatch = x; update(); } }),
  ];

  function update() {
    // while a slider moves the finished field is shown, the scan starts again afterwards
    run = 1;
    if (!reducedMotion()) hold = 1.4;
    const c = calc();
    out.update([
      { label: 'Pulsabstand Δx = v/f', value: si(c.dx * 1e-6, 'm'), tone: 'accent' },
      { label: 'Überlapp in der Spur', value: c.dx < c.D ? `${num(c.oLine * 100, 3)} %` : 'keiner' },
      { label: 'Pulse pro Stelle, eine Spur', value: num(c.nLine, 3) },
      { label: 'Überlapp zwischen Spuren', value: hatch < c.D ? `${num(c.oHatch * 100, 3)} %` : 'keiner' },
      { label: 'Pulse pro Stelle, Fläche N₂D', value: num(c.n2d, 3) },
      { label: 'Akkumulierte Fluenz Φ', value: `${num(c.n2d, 3)} · F`, tone: 'accent' },
      { label: 'Welligkeit von Φ', value: `± ${num(c.ripple * 100, 2)} %`, tone: c.ripple > 0.1 ? 'warn' : 'ok' },
      { label: 'Flächenrate v·h', value: `${num(c.rate, 3)} mm²/s` },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, ...ctrls.map((x) => x.el), out.el),
    note('F ist die Mittelfluenz eines Pulses. Der Überlapp bezieht sich auf den Strahldurchmesser 2w₀ (1/e²). Der Krater kann schmaler oder breiter sein, je nach F/F_th. Eine gleichmäßige Dosis heißt noch nicht gleichmäßige Tiefe: Inkubation und Rauheit kommen dazu.'),
  );
}
