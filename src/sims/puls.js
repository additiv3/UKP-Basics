// Time-bandwidth product and dispersion (chirp) of a Gaussian pulse. The spectrum keeps a fixed wavelength window, so a
// short pulse visibly gets broad. The carrier wave is drawn with fewer cycles when the real ones cannot be resolved.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, group, note, Plot, segmented, label, dimension, niceMax, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { C } from '../core/constants.js';

export const meta = { titel: 'Puls, Spektrum und Chirp', kurz: 'Kurze Pulse brauchen Bandbreite; Dispersion zieht sie auseinander' };
export const formel = [
  '\\tau\\,\\Delta\\nu\\ge 0{,}441\\ \\text{(Gauß)}',
  '\\tau_\\mathrm{out}=\\tau_0\\sqrt{1+\\left(\\frac{4\\ln 2\\;\\varphi_2}{\\tau_0^2}\\right)^2}',
];
export const aufgaben = [
  'Halbiere $\\tau_0$: Wie ändert sich die spektrale Breite? (Sie verdoppelt sich.)',
  'Schalte die Dispersion ein und erhöhe die GDD: Was passiert mit der Spitzenleistung? (Sie sinkt im Verhältnis $\\tau_0/\\tau_\\mathrm{out}$, denn die Energie bleibt gleich.)',
  'Ändert die Dispersion das Spektrum? (Nein. Sie verschiebt nur, wann welche Farbe ankommt: Rot läuft voraus, Blau kommt zuletzt.)',
];

const TBP = 0.441; // Gaussian time-bandwidth product
const WINDOW = 60; // nm shown on each side of the centre wavelength
const CYCLES = 24; // cycles drawn at most

/** Pulse duration behind a dispersion of gdd (fs²) for the transform-limited duration tau0 (fs). */
export const stretched = (tau0, gdd) => tau0 * Math.hypot(1, (4 * Math.LN2 * gdd) / (tau0 * tau0));
/** Spectral width (FWHM) in nm of a transform-limited Gaussian pulse. */
export const spectralWidth = (tau0, lam0) => (((lam0 * 1e-9) ** 2 * TBP) / (tau0 * 1e-15) / C) * 1e9;

export function mount(root) {
  let tau0 = 100; // fs
  let lam0 = 1030; // nm
  let chirp = false;
  let gdd = 8000; // fs²

  const tauOut = () => (chirp ? stretched(tau0, gdd) : tau0);
  const period = () => (lam0 * 1e-9) / C / 1e-15; // fs

  const timeBox = h('div', { class: 'sim-canvas-box' });
  const timeView = canvasView(timeBox, {
    aspect: 0.62,
    draw(ctx, W, H, pal) {
      const tOut = tauOut();
      const half = niceMax(1.7 * tOut); // fs
      const unit = half > 2e6 ? { d: 1e6, u: 'ns' } : half > 2000 ? { d: 1e3, u: 'ps' } : { d: 1, u: 'fs' };
      const p = new Plot(ctx, pal, { x: 38, y: 24, w: W - 52, h: H - 62 }, { xmin: -half / unit.d, xmax: half / unit.d, ymin: -1.12, ymax: 1.12 });
      p.axes({ xlabel: t('Zeit t in {u}', { u: unit.u }), ylabel: 'Feld (Welle) und Leistung (Fläche)', yticks: [-1, 0, 1], yfmt: (v) => num(v, 2), xfmt: (v) => num(v, 3) });
      const env = (tf, width, peak) => peak * Math.exp((-4 * Math.LN2 * tf * tf) / (width * width));
      const peak = tau0 / tOut;
      const real = (2 * half) / period(); // cycles in the window
      const cycles = Math.min(real, CYCLES);
      const c = chirp ? Math.sqrt(1 - peak * peak) : 0; // 0 = no chirp, 1 = fully stretched
      p.curve((x) => env(x * unit.d, tOut, peak), { color: pal.warm, fill: alpha(pal.warm, 0.3), base: 0 });
      if (chirp) {
        p.curve((x) => env(x * unit.d, tau0, 1), { color: pal.muted, width: 1.8, dash: [5, 4], steps: 400 });
        label(ctx, t('vorher'), p.X(0) + 8, p.Y(1) + 5, { color: pal.muted, size: 11.5, weight: 600, halo: pal.surface2 });
      }
      // colour along the pulse: red first, blue last (normal dispersion)
      const grad = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
      const mix = (u) => `color-mix(in srgb, ${pal.accent} ${Math.round(100 * (0.5 + c * (u - 0.5)))}%, ${pal.laser})`;
      const flat = pal.laser;
      for (const u of [0.15, 0.35, 0.5, 0.65, 0.85]) grad.addColorStop(u, c > 0.05 ? mix((u - 0.5) * 1.4 + 0.5) : flat);
      p.curve(
        (x) => {
          const u = (x * unit.d) / half; // -1 ... 1
          return Math.sqrt(env(x * unit.d, tOut, peak)) * Math.cos(Math.PI * cycles * (u + 0.36 * c * u * u));
        },
        { color: grad, width: 1.9, steps: 900 },
      );
      if (real > CYCLES) label(ctx, t('Welle schematisch, im Puls sind es {n} Schwingungen', { n: num(tau0 / period(), 3) }), p.x + p.w / 2, p.y + p.h - 6, { color: pal.muted, size: 11, align: 'center', halo: pal.surface2, maxWidth: p.w - 8 });
      if (c > 0.3) {
        label(ctx, t('Rot zuerst'), p.x + 6, p.y + 15, { color: pal.laser, size: 12, bold: true, halo: pal.surface2 });
        label(ctx, t('Blau zuletzt'), p.x + p.w - 6, p.y + 15, { color: pal.accent, size: 12, bold: true, align: 'right', halo: pal.surface2 });
      }
    },
  });
  timeView.canvas.setAttribute('aria-label', t('Zeitverlauf des Laserpulses mit Einhüllender und Trägerwelle, bei Dispersion verbreitert'));

  const specBox = h('div', { class: 'sim-canvas-box' });
  const specView = canvasView(specBox, {
    aspect: 0.44,
    draw(ctx, W, H, pal) {
      const dlam = spectralWidth(tau0, lam0);
      const p = new Plot(ctx, pal, { x: 38, y: 24, w: W - 52, h: H - 62 }, { xmin: lam0 - WINDOW, xmax: lam0 + WINDOW, ymin: 0, ymax: 1.15 });
      p.axes({ xlabel: 'Wellenlänge λ in nm', ylabel: 'Spektrum', yticks: [0, 0.5, 1], yfmt: (v) => num(v, 2), xfmt: (v) => num(v, 4) });
      const I = (l) => Math.exp((-4 * Math.LN2 * (l - lam0) ** 2) / (dlam * dlam));
      const grad = ctx.createLinearGradient(p.X(lam0 - Math.max(dlam, 4)), 0, p.X(lam0 + Math.max(dlam, 4)), 0);
      grad.addColorStop(0, pal.accent);
      grad.addColorStop(1, pal.laser);
      ctx.save();
      ctx.globalAlpha = 0.35;
      p.curve(I, { fill: grad, steps: 600 });
      ctx.restore();
      p.curve(I, { color: grad, width: 2.6, steps: 600 });
      const l = p.X(lam0 - dlam / 2);
      const r = p.X(lam0 + dlam / 2);
      if (r - l > 14 && r - l < p.w) dimension(ctx, l, r, p.Y(0.5), '', { color: pal.text });
      const wide = r - l > p.w * 0.55;
      label(ctx, `Δλ = ${num(dlam, 3)} nm`, wide ? p.X(lam0) : r + 9, wide ? p.Y(0.5) - 8 : p.Y(0.5) + 4, { color: pal.text, bold: true, size: 12.5, align: wide ? 'center' : 'left', halo: pal.surface2 });
    },
  });
  specView.canvas.setAttribute('aria-label', t('Spektrum des Pulses als Funktion der Wellenlänge'));

  const out = readouts();
  const cTau = control({ label: 'Pulsdauer τ₀ (Fourier-Limit, FWHM)', unit: 'fs', min: 4, max: 10000, value: tau0, log: true, onInput: (v) => { tau0 = v; update(); } });
  const cLam = control({ label: 'Zentralwellenlänge λ₀', unit: 'nm', min: 400, max: 2000, value: lam0, log: true, onInput: (v) => { lam0 = v; update(); } });
  const cGdd = control({ label: 'Dispersion (GDD φ₂)', unit: 'fs²', min: 100, max: 1e8, value: gdd, log: true, fmt: (v) => `${num(v, 3)} fs²`, onInput: (v) => { gdd = v; update(); } });
  const mode = segmented([{ id: 'off', label: 'ohne Dispersion' }, { id: 'on', label: 'mit Dispersion' }], 'off', (id) => { chirp = id === 'on'; cGdd.el.hidden = !chirp; update(); });
  cGdd.el.hidden = true;

  function update() {
    const rel = tau0 / tauOut();
    out.update([
      { label: 'Spektrale Breite Δν', value: si(TBP / (tau0 * 1e-15), 'Hz') },
      { label: 'Spektrale Breite Δλ', value: `${num(spectralWidth(tau0, lam0), 3)} nm`, tone: 'accent' },
      { label: 'Pulsdauer nach Dispersion', value: si(tauOut() * 1e-15, 's') },
      { label: 'Spitzenleistung relativ', value: `${num(rel * 100, 3)} %`, tone: rel < 0.5 ? 'warn' : '' },
      { label: 'Optische Periode T', value: `${num(period(), 3)} fs` },
      { label: 'Zyklen im Puls τ₀/T', value: num(tau0 / period(), 3) },
    ]);
    timeView.redraw();
    specView.redraw();
  }
  update();

  root.append(
    group(timeBox, mode, cGdd.el, cTau.el, specBox, cLam.el, out.el),
    note('Der Farbverlauf ist übertrieben: Bei 100 fs unterscheiden sich vorderes und hinteres Ende nur um etwa 1,5 % in der Wellenlänge. Gezeichnet ist normale Dispersion (GDD > 0) wie beim Weg durch Glas im sichtbaren und nahinfraroten Bereich.'),
  );
}
