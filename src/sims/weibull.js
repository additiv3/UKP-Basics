// Strength of brittle dies: every die breaks at its own stress (weakest link). Break a sample, read off the Weibull
// modulus and see how much the result scatters when the sample is small.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Chips brechen nach Weibull', kurz: 'Wie viele Chips musst du brechen, um dem Ergebnis zu trauen?' };
export const formel = ['P_\\mathrm{f}=1-\\exp\\!\\left[-\\left(\\frac{\\sigma}{\\sigma_0}\\right)^{m}\\right]'];
export const aufgaben = [
  'Ziehe bei 10 Proben mehrmals eine neue Stichprobe: Wie stark schwankt der geschätzte Modul $m$? (Bei wahrem $m=8$ meist zwischen 6 und 11. Darum gehören Probenzahl und Vertrauensbereich in jede Angabe.)',
  'Verkleinere $m$ von 20 auf 5 bei gleichem $\\sigma_0$: Was passiert mit der Spannung, die 99 % der Chips überleben? (Sie halbiert sich, die mittlere Festigkeit sinkt nur um rund 6 %.)',
  'Warum ist $\\sigma_0$ nicht die mittlere Festigkeit? (Bei $\\sigma_0$ sind bereits 63 % der Chips gebrochen.)',
];

/** Failure probability at the stress s. */
export const failure = (s, m, s0) => 1 - Math.exp(-((s / s0) ** m));
/** Stress at which the share p has failed. */
export const quantile = (p, m, s0) => s0 * (-Math.log(1 - p)) ** (1 / m);

/** Straight-line fit in the Weibull plot with the ranks (i - 0.5)/n; strengths in ascending order. */
export function fitWeibull(sorted) {
  const n = sorted.length;
  const xs = sorted.map(Math.log);
  const ys = sorted.map((_, i) => Math.log(-Math.log(1 - (i + 0.5) / n)));
  const mean = (v) => v.reduce((a, b) => a + b, 0) / n;
  const mx = mean(xs);
  const my = mean(ys);
  const m = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return { m, s0: Math.exp(mx - my / m) };
}

const TICKS = [0.01, 0.05, 0.2, 0.5, 0.9, 0.99];
const net = (p) => Math.log(-Math.log(1 - p));

export function mount(root) {
  let m = 8;
  let s0 = 600; // MPa
  let n = 20;
  let stress = 480; // MPa
  let luck = Array.from({ length: 60 }, Math.random);
  let dies = []; // strength of each die in MPa
  let sample = []; // the same, sorted
  let fitted = { m: NaN, s0: NaN };

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.5,
    draw(ctx, W, H, pal) {
      const y0 = 32;
      const size = (cols) => Math.min((W - 28) / cols, (H - y0 - 10) / Math.ceil(n / cols));
      const cols = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].reduce((a, c) => (size(c) > size(a) ? c : a));
      const cell = size(cols);
      const x0 = (W - cols * cell) / 2;
      const broken = dies.filter((s) => s <= stress).length;
      dies.forEach((s, i) => {
        const x = x0 + (i % cols) * cell + 2.5;
        const y = y0 + Math.floor(i / cols) * cell + 2.5;
        const w = cell - 5;
        const hh = cell - 5;
        const gone = s <= stress;
        ctx.save();
        ctx.fillStyle = gone ? alpha(pal.laser, 0.3) : alpha(pal.accent, 0.34);
        ctx.strokeStyle = gone ? pal.laser : pal.accent;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(x, y, w, hh, 3);
        ctx.fill();
        ctx.stroke();
        if (gone) {
          ctx.strokeStyle = pal.crack;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          const a = 0.3 + 0.36 * ((i * 0.618) % 1);
          ctx.moveTo(x + w * a, y);
          ctx.lineTo(x + w * (a + 0.13), y + hh * 0.33);
          ctx.lineTo(x + w * (a - 0.06), y + hh * 0.62);
          ctx.lineTo(x + w * (a + 0.08), y + hh);
          ctx.stroke();
        }
        ctx.restore();
      });
      label(ctx, t('{a} von {b} Chips gebrochen', { a: broken, b: n }), 14, 21, { color: pal.text, size: 13, bold: true });
      label(ctx, `${num(stress, 3)} MPa`, W - 14, 21, { color: pal.laser, size: 13, bold: true, align: 'right' });
    },
  });
  view.canvas.setAttribute('aria-label', t('Stichprobe von Chips; bei der gewählten Spannung gebrochene sind gerissen gezeichnet'));

  let plot = null;
  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.68,
    draw(ctx, W, H, pal) {
      const xmin = Math.max(20, quantile(0.004, m, s0) * 0.9);
      const xmax = quantile(0.997, m, s0) * 1.12;
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 58, h: H - 62 }, { xmin, xmax, ymin: net(0.007), ymax: net(0.996), xlog: true });
      plot = p;
      const steps = [10, 20, 50, 100, 200, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000, 5000];
      const inside = steps.filter((v) => v >= xmin && v <= xmax);
      const xt = inside.filter((v, i) => i === 0 || p.X(v) - p.X(inside[i - 1]) > 26);
      p.axes({ xlabel: 'Bruchspannung σ in MPa', ylabel: 'Ausfallwahrscheinlichkeit in %', xticks: xt, xfmt: (v) => num(v, 3), yticks: TICKS.map(net), yfmt: (v) => num(100 * failure(Math.exp(v), 1, 1), 2) });
      const line = (mm, ss) => (v) => mm * Math.log(v / ss);
      p.curve(line(m, s0), { color: pal.soft, width: 2.6 });
      p.curve(line(fitted.m, fitted.s0), { color: pal.laser, width: 2.4, dash: [7, 4] });
      sample.forEach((v, i) => p.clip(() => p.dot(v, net((i + 0.5) / n), { color: v <= stress ? pal.crack : pal.accent, r: 3.8 })));
      p.vline(stress, { color: pal.laser, dash: [3, 4] });
      label(ctx, t('Grundgesamtheit'), p.x + p.w - 6, p.y + p.h - 24, { color: pal.muted, size: 11.5, weight: 600, align: 'right', halo: pal.surface2 });
      label(ctx, t('- - aus der Stichprobe geschätzt'), p.x + p.w - 6, p.y + p.h - 8, { color: pal.laser, size: 11.5, weight: 600, align: 'right', halo: pal.surface2, maxWidth: p.w - 12 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Weibull-Diagramm: Punkte der Stichprobe, wahre Gerade und geschätzte Gerade'));
  scrub(pView.canvas, (px) => {
    if (!plot) return;
    stress = clamp(Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(3)), 20, 3000);
    ctrls[0].set(stress);
    show();
  });

  const again = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => { luck = luck.map(Math.random); update(); } }, t('Neue Stichprobe brechen'));
  const out = readouts();
  const ctrls = [
    control({ label: 'Spannung σ', unit: 'MPa', min: 20, max: 3000, value: stress, log: true, onInput: (v) => { stress = v; show(); } }),
    control({ label: 'Probenzahl n', min: 5, max: 60, value: n, step: 1, onInput: (v) => { n = Math.round(v); update(); } }),
    control({ label: 'Weibull-Modul m (frei gewählt)', min: 2, max: 30, value: m, step: 0.5, onInput: (v) => { m = v; update(); } }),
    control({ label: 'Charakteristische Festigkeit σ₀ (frei gewählt)', unit: 'MPa', min: 100, max: 2500, value: s0, log: true, onInput: (v) => { s0 = v; update(); } }),
  ];

  function show() {
    out.update([
      { label: 'Modul m, geschätzt', value: num(fitted.m, 3), tone: 'accent' },
      { label: 'σ₀, geschätzt', value: `${num(fitted.s0, 3)} MPa` },
      { label: 'P_f bei σ (wahr)', value: `${num(100 * failure(stress, m, s0), 2)} %` },
      { label: '99 % überleben bis (wahr)', value: `${num(quantile(0.01, m, s0), 3)} MPa` },
    ]);
    view.redraw();
    pView.redraw();
  }
  function update() {
    dies = luck.slice(0, n).map((u) => quantile(u, m, s0));
    sample = [...dies].sort((x, y) => x - y);
    fitted = fitWeibull(sample);
    show();
  }
  update();

  root.append(
    group(box, ctrls[0].el, again, ctrls[1].el, pBox, ctrls[2].el, ctrls[3].el, out.el),
    note('Die Proben sind gewürfelt, keine Messwerte. Geschätzt wird mit einer Ausgleichsgeraden im Weibull-Diagramm (Rang (i − 0,5)/n). Für Veröffentlichungen ist die Maximum-Likelihood-Methode üblich.'),
  );
}
