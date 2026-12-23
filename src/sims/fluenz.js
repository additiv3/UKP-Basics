// Mean and peak fluence of the same pulse: a Gaussian profile (peak 2F) next to a flat disc of radius w0 (height F).
// The morph runs through super-Gaussian profiles exp(-2 (r/w0)^n) at constant pulse energy: n = 2 is the Gaussian,
// n -> infinity the flat top. Second part: convert a literature value with its definition into the mean fluence.
import { h } from '../ui/dom.js';
import { num, sci } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, subhead, note, label, dimension, niceMax, tween, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Mittelfluenz und Spitzenfluenz', kurz: 'Dieselbe Energie, zwei Zahlen: woher der Faktor 2 kommt' };
export const formel = ['F=\\frac{E_\\mathrm{p}}{\\pi w_0^2}\\,,\\qquad F_0=2F'];
export const aufgaben = [
  'Tippe auf „Einebnen": Welche Höhe hat das flache Profil? (Genau $F$. Die Mittelfluenz ist die Fluenz, die ein gleichmäßiger Strahl mit dem Radius $w_0$ bei gleicher Energie hätte.)',
  'Halbiere $w_0$: Wie ändern sich Mittelfluenz und Spitzenintensität? (Beide steigen auf das Vierfache.)',
  'Ein Paper nennt $1{,}7\\,\\mathrm{J/cm^2}$ als *peak fluence*. Welcher Wert gehört in deine Vergleichstabelle? ($0{,}85\\,\\mathrm{J/cm^2}$.)',
];

const N_MAX = 300; // super-Gaussian order that already looks flat

/** Lanczos approximation of the gamma function for x > 0. */
function gammaFn(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  g.forEach((c, i) => {
    ser += c / (x + 1 + i);
  });
  return Math.exp(-tmp + Math.log((2.5066282746310005 * ser) / x));
}

/** Peak of exp(-2 (r/w)^n) in units of the mean fluence E/(pi w²): 2 for the Gaussian, 1 for the flat top. */
export const peakFactor = (n) => (n * 2 ** (2 / n)) / (2 * gammaFn(2 / n));

/** Literature value -> mean fluence. */
export const toMean = (value, def) => (def === 'peak' ? value / 2 : value);

export function mount(root) {
  let Ep = 10; // µJ
  let w0 = 15; // µm
  let tau = 300; // fs
  let morph = 0; // 0 = Gaussian, 1 = flat top
  let cancel = null;

  const F = () => (Ep * 1e-6) / (Math.PI * (w0 * 1e-4) ** 2); // J/cm²
  const out = readouts();

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.62,
    draw(ctx, W, H, pal) {
      const f = F();
      const xmax = 2.2 * Math.max(w0, 20);
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 54, h: H - 62 }, { xmin: -xmax, xmax, ymin: 0, ymax: niceMax(2.15 * f) });
      p.axes({ xlabel: 'Radius r in µm', ylabel: 'Fluenz in J/cm²', xfmt: (v) => num(v, 2), yfmt: (v) => num(v, 2) });
      // flat disc: mean fluence
      const xl = p.X(-w0);
      const xr = p.X(w0);
      ctx.fillStyle = alpha(pal.accent, 0.2);
      ctx.fillRect(xl, p.Y(f), xr - xl, p.Y(0) - p.Y(f));
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 4]);
      ctx.strokeRect(xl, p.Y(f), xr - xl, p.Y(0) - p.Y(f));
      ctx.restore();
      // beam profile (Gaussian ... flat top)
      const n = 2 * (N_MAX / 2) ** morph;
      const peak = f * peakFactor(n);
      const prof = (r) => peak * Math.exp(-2 * Math.abs(r / w0) ** n);
      p.curve(prof, { color: pal.laser, fill: alpha(pal.laser, 0.16), steps: 320 });
      p.curve(prof, { color: pal.laser, width: 3, steps: 320 });
      // values
      p.dot(0, peak, { color: pal.laser, r: 5 });
      const halo = pal.surface2;
      if (morph < 0.05) {
        label(ctx, `${t('Spitze')} 2F = ${num(2 * f, 3)}`, p.X(0) + 12, p.Y(peak) + 2, { color: pal.laser, bold: true, size: 12.5, halo, maxWidth: p.x + p.w - p.X(0) - 14, base: 'middle' });
      }
      label(ctx, `F = ${num(f, 3)}`, xr + 7, p.Y(f) + 1, { color: pal.accent, bold: true, size: 12.5, halo, base: 'middle', maxWidth: p.x + p.w - xr - 8 });
      dimension(ctx, p.X(0), xr, p.Y(0) - 12, 'w₀', { color: pal.text, below: false });
    },
  });
  view.canvas.setAttribute('aria-label', t('Gauß-Profil mit Spitzenfluenz 2F und gleich großer flacher Scheibe mit Mittelfluenz F und Radius w₀'));

  const flat = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    const from = morph;
    const to = morph > 0.5 ? 0 : 1;
    cancel?.();
    cancel = tween(1500, (u) => {
      morph = from + (to - from) * u;
      view.redraw();
    });
    flat.textContent = to ? t('Zurück zum Gauß-Profil') : t('Einebnen: gleiche Energie, flaches Profil');
  } }, t('Einebnen: gleiche Energie, flaches Profil'));

  const ctrls = [
    control({ label: 'Pulsenergie E_p', unit: 'µJ', min: 0.1, max: 200, value: Ep, log: true, onInput: (v) => { Ep = v; update(); } }),
    control({ label: 'Strahlradius w₀ (1/e²)', unit: 'µm', min: 3, max: 50, value: w0, log: true, onInput: (v) => { w0 = v; update(); } }),
    control({ label: 'Pulsdauer τ', unit: 'fs', min: 50, max: 10000, value: tau, log: true, onInput: (v) => { tau = v; update(); } }),
  ];

  /* ---------- converter ---------- */
  let def = 'peak';
  let lit = 3;
  const conv = readouts();
  const pick = segmented([{ id: 'peak', label: '2E/(πw₀²)' }, { id: 'mean', label: 'E/(πw₀²)' }, { id: 'diam', label: '4E/(πd²)' }], def, (id) => { def = id; convert(); });
  const litCtl = control({ label: 'Wert aus dem Paper', unit: 'J/cm²', min: 0.01, max: 50, value: lit, log: true, onInput: (v) => { lit = v; convert(); } });
  function convert() {
    const m = toMean(lit, def);
    conv.update([
      { label: 'Mittelfluenz F (zum Vergleichen)', value: `${num(m, 3)} J/cm²`, tone: 'accent' },
      { label: 'Spitzenfluenz 2F', value: `${num(2 * m, 3)} J/cm²` },
    ]);
  }

  function update() {
    const f = F();
    out.update([
      { label: 'Mittelfluenz F', value: `${num(f, 3)} J/cm²`, tone: 'accent' },
      { label: 'Spitzenfluenz 2F', value: `${num(2 * f, 3)} J/cm²` },
      { label: 'Spitzenintensität ≈ 2F/τ', value: `${sci((2 * f) / (tau * 1e-15))} W/cm²` },
      { label: 'Energie im Kreis r ≤ w₀', value: `${num(100 * (1 - Math.exp(-2)), 3)} %` },
    ]);
    view.redraw();
  }
  update();
  convert();

  root.append(
    group(box, flat, ...ctrls.map((c) => c.el), out.el),
    subhead('Literaturwert umrechnen'),
    h('p', { class: 'hint sim-note' }, t('Welche Formel steht im Methodenteil?')),
    pick,
    litCtl.el,
    conv.el,
    note('Das Verhältnis F/F_th ist in beiden Definitionen gleich. Einzelne Werte in J/cm² darfst du nur vergleichen, wenn die Definition gleich ist.'),
  );
}
