// From a height profile to a roughness value: level, filter the noise, filter the waviness, average. The filters decide what counts as roughness.
// Lengths in µm. The profile is made up; the Gaussian filter follows the definition of ISO 16610-21 (50 % transmission at the cut-off).
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, segmented, readouts, group, note, label, niceMax, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = [
  'Ra=\\frac1l\\int_0^l|z(x)|\\,\\mathrm{d}x,\\qquad Rq=\\sqrt{\\frac1l\\int_0^l z^2(x)\\,\\mathrm{d}x}',
];
export const aufgaben = [
  'Geh die vier Schritte durch: Welcher ändert $Ra$ am stärksten? (Das Ausrichten. Eine schief liegende Probe hat sonst ein riesiges $Ra$, ohne rau zu sein.)',
  'Zieh $\\lambda_\\mathrm{c}$ im letzten Schritt von 80 auf 800 µm: Warum steigt $Ra$, obwohl die Fläche dieselbe ist? (Die Welligkeit zählt jetzt als Rauheit. Vergleichen darfst du nur Werte mit gleichen Filtern.)',
  'Schalte den Kratzer dazu: Welcher Kennwert reagiert, $Ra$ oder $Rz$? (Vor allem $Rz$. $Ra$ mittelt über die ganze Länge, ein einzelner Kratzer geht darin unter.)',
];

const STEP = 0.5; // µm between two points
const N = 2000;
const ALPHA = Math.sqrt(Math.LN2 / Math.PI); // constant of the Gaussian filter

const random = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
};

/** Made-up profile of an ablated floor: tilt, waviness, scan raster (16 µm), fine texture, noise of the instrument. */
export function profile({ scratch = false } = {}) {
  const coarse = random(4711);
  const fine = random(99);
  let texture = 0;
  return Float64Array.from({ length: N }, (_, i) => {
    const x = i * STEP;
    texture = 0.8 * texture + 0.6 * coarse();
    const groove = scratch ? -1.5 * Math.exp(-(((x - 640) / 4) ** 2)) : 0;
    return 0.0032 * x + 0.34 * Math.sin((2 * Math.PI * x) / 410 + 0.6) + 0.16 * Math.sin((2 * Math.PI * x) / 236)
      + 0.2 * (1 - 2 * Math.abs(Math.sin((Math.PI * x) / 16))) + 0.16 * texture + 0.16 * fine() + groove;
  });
}

/** Subtract the least-squares line. */
export function level(z) {
  const n = z.length;
  const mx = (n - 1) / 2;
  const mz = z.reduce((a, b) => a + b, 0) / n;
  let sxz = 0;
  let sxx = 0;
  z.forEach((v, i) => {
    sxz += (i - mx) * (v - mz);
    sxx += (i - mx) ** 2;
  });
  return z.map((v, i) => v - mz - (sxz / sxx) * (i - mx));
}

/** Low-pass: weighted mean with a Gaussian that passes a wave of the length lc by one half. step: distance of the points. */
export function smooth(z, lc, step = STEP) {
  const half = Math.ceil((0.75 * lc) / step);
  const g = Array.from({ length: half + 1 }, (_, k) => Math.exp(-Math.PI * ((k * step) / (ALPHA * lc)) ** 2));
  return z.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = Math.max(-half, -i); k <= Math.min(half, z.length - 1 - i); k += 1) {
      const w = g[Math.abs(k)];
      sum += w * z[i + k];
      weight += w;
    }
    return sum / weight;
  });
}

/** Ra, Rq and the largest height difference of a profile around its mean line. */
export function values(z) {
  const m = z.reduce((a, b) => a + b, 0) / z.length;
  let [abs, sq, hi, lo] = [0, 0, -Infinity, Infinity];
  for (const v of z) {
    abs += Math.abs(v - m);
    sq += (v - m) ** 2;
    hi = Math.max(hi, v);
    lo = Math.min(lo, v);
  }
  return { ra: abs / z.length, rq: Math.sqrt(sq / z.length), rz: hi - lo };
}

const STEPS = [
  { id: 'roh', label: '1 Roh', titel: 'Rohprofil', text: 'So liegt die Probe unter dem Mikroskop: leicht schief.' },
  { id: 'eben', label: '2 Eben', titel: 'Vorher: roh', text: 'Eine Ausgleichsgerade ist abgezogen. Bei einer Fläche ist es eine Ebene.' },
  { id: 's', label: '3 λs', titel: 'Vorher: ausgerichtet', text: 'Wellen kürzer als λs sind weg, vor allem Messrauschen. Bei einer Fläche heißt das S-Filter.' },
  { id: 'l', label: '4 λc', titel: 'Vorher, mit Welligkeit', text: 'Wellen länger als λc sind weg. Übrig bleibt die Rauheit. Bei einer Fläche heißt das L-Filter.' },
];

export function mount(root) {
  let step = 'l';
  let ls = 2.5; // µm
  let lc = 80; // µm
  let scratch = false;
  let before = null; // profile entering the step
  let wave = null; // waviness that is removed in the last step
  let after = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.86,
    draw(ctx, W, H, pal) {
      const halo = pal.surface2;
      const line = (z, y, colour, width) => {
        ctx.beginPath();
        z.forEach((v, i) => ctx.lineTo((i / (N - 1)) * W, y(v)));
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.stroke();
      };
      /* before the step */
      const h1 = H * 0.44;
      const r1 = niceMax(Math.max(...before.map(Math.abs)) * 1.05);
      const y1 = (v) => 22 + (h1 - 26) * (0.5 - v / (2 * r1));
      line(before, y1, step === 'roh' ? pal.accent : pal.muted, 1.4);
      if (wave) line(wave, y1, pal.warm, 2.8);
      label(ctx, t(STEPS.find((q) => q.id === step).titel), 8, 16, { color: step === 'l' ? pal.warm : pal.muted, bold: true, size: 11.5, halo });
      label(ctx, `± ${si(r1 * 1e-6, 'm')}`, W - 8, 16, { color: pal.muted, bold: true, size: 11, align: 'right', halo });

      /* after the step, area between profile and mean line filled: this is what Ra averages */
      const top = h1 + 24;
      const v = values(after);
      const r2 = niceMax(Math.max(...after.map(Math.abs)) * 1.05);
      const y2 = (q) => top + (H - top - 8) * (0.5 - q / (2 * r2));
      ctx.beginPath();
      ctx.moveTo(0, y2(0));
      after.forEach((q, i) => ctx.lineTo((i / (N - 1)) * W, y2(q)));
      ctx.lineTo(W, y2(0));
      ctx.closePath();
      ctx.fillStyle = alpha(pal.accent, 0.35);
      ctx.fill();
      line(after, y2, pal.accent, 1.4);
      ctx.save();
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, y2(s * v.ra));
        ctx.lineTo(W, y2(s * v.ra));
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, t('Nachher, gestrichelt ± Ra'), 8, top - 6, { color: pal.accent, bold: true, size: 11.5, halo });
      label(ctx, `± ${si(r2 * 1e-6, 'm')}`, W - 8, top - 6, { color: pal.muted, bold: true, size: 11, align: 'right', halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Höhenprofil vor und nach dem gewählten Auswerteschritt'));

  const out = readouts();
  const text = h('p', { class: 'hint sim-note', 'aria-live': 'polite' });
  const sFilter = control({ label: 'Grenzwellenlänge λs (kurze Wellen weg)', unit: 'µm', min: 1, max: 25, value: ls, log: true, onInput: (x) => { ls = x; update(); } });
  const lFilter = control({ label: 'Grenzwellenlänge λc (lange Wellen weg)', unit: 'µm', min: 20, max: 800, value: lc, log: true, onInput: (x) => { lc = x; update(); } });
  const steps = segmented(STEPS, step, (id) => { step = id; update(); });
  const spoil = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', 'aria-pressed': false, onClick: () => {
    scratch = !scratch;
    spoil.setAttribute('aria-pressed', scratch);
    spoil.textContent = t(scratch ? 'Kratzer weg' : 'Kratzer dazu');
    update();
  } }, t('Kratzer dazu'));

  function update() {
    const raw = profile({ scratch });
    const flat = level(raw);
    const primary = step === 's' || step === 'l' ? smooth(flat, ls) : null;
    wave = step === 'l' ? smooth(primary, lc) : null;
    const middle = raw.reduce((x, y) => x + y, 0) / N;
    const centred = raw.map((x) => x - middle);
    before = { roh: centred, eben: centred, s: flat, l: primary }[step];
    after = { roh: centred, eben: flat, s: primary, l: wave && primary.map((x, i) => x - wave[i]) }[step];
    text.textContent = t(STEPS.find((q) => q.id === step).text);
    sFilter.el.hidden = !primary;
    lFilter.el.hidden = !wave;
    const v = values(after);
    out.update([
      { label: 'Ra (Mittel der Abstände)', value: si(v.ra * 1e-6, 'm'), tone: 'accent' },
      { label: 'Rq (quadratisches Mittel)', value: si(v.rq * 1e-6, 'm') },
      { label: 'Größter Höhenunterschied', value: si(v.rz * 1e-6, 'm') },
      { label: 'Rq / Ra', value: num(v.rq / v.ra, 3) },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, steps, text, sFilter.el, lFilter.el, h('div', { class: 'btn-row' }, spoil), out.el),
    note('Erfundenes Profil, 1 mm lang: Schräglage, zwei lange Wellen, ein Scanraster mit 16 µm Abstand, feine Textur und Messrauschen. Für Sa und Sq rechnest du genauso, nur über eine Fläche statt über eine Linie.'),
  );
}
