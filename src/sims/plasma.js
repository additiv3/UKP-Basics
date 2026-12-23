// Glass with free electrons (Drude model): transparent, absorbing, then a mirror. The three shares of the light always
// add up to 100 %. One pass through a layer of the given thickness, no interference.
import { h } from '../ui/dom.js';
import { num, si, sci } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { C, EPS0, ME, QE } from '../core/constants.js';

export const meta = { titel: 'Vom Fenster zum Spiegel', kurz: 'Freie Elektronen machen aus Glas erst einen Absorber, dann einen Spiegel' };
export const formel = ['n_\\mathrm{c}=\\frac{\\varepsilon_0m_\\mathrm{e}\\,\\omega^2}{e^2}\\,,\\qquad \\varepsilon=n_0^2-\\frac{\\omega_\\mathrm{p}^2}{\\omega^2+i\\,\\omega/\\tau_\\mathrm{s}}'];
export const aufgaben = [
  'Ziehe im Diagramm von links nach rechts: Bei welcher Dichte geht am meisten Energie in das Glas? (Knapp über der kritischen Dichte.)',
  'Wechsle von 1030 auf 515 nm: Wohin wandert die kritische Dichte? (Auf das Vierfache, denn $n_\\mathrm{c}\\propto1/\\lambda^2$.)',
  'Warum bremst sich ein sehr starker Puls selbst? (Er macht die Oberfläche zum Spiegel, der Rest des Pulses wird reflektiert.)',
];

const N_GLASS = 1.45;

const omega = (lam) => (2 * Math.PI * C) / (lam * 1e-9);
/** Critical density in cm⁻³ for the wavelength in nm. */
export const critical = (lam) => ((EPS0 * ME * omega(lam) ** 2) / (QE * QE)) * 1e-6;

/** ne in cm⁻³, lam in nm, tau (time between collisions) in fs -> reflectance R and absorption coefficient alpha in 1/m. */
export function drude(ne, lam, tau, n0 = N_GLASS) {
  const w = omega(lam);
  const wp2 = (ne * 1e6 * QE * QE) / (EPS0 * ME);
  const g = 1 / (tau * 1e-15);
  const e1 = n0 * n0 - wp2 / (w * w + g * g);
  const e2 = (wp2 * g) / (w * (w * w + g * g));
  const abs = Math.hypot(e1, e2);
  const n = Math.sqrt((abs + e1) / 2);
  const k = Math.sqrt(Math.max(0, (abs - e1) / 2));
  return { R: ((n - 1) ** 2 + k * k) / ((n + 1) ** 2 + k * k), alpha: (2 * w * k) / C };
}

/** Shares of the light for a layer of d µm: reflected, absorbed, transmitted (sum 1). */
export function shares(ne, lam, tau, d) {
  const { R, alpha: a } = drude(ne, lam, tau);
  const T = (1 - R) * Math.exp(-a * d * 1e-6);
  return { R, A: 1 - R - T, T };
}

export function mount(root) {
  let ne = 1e20; // cm⁻³
  let lam = 1030;
  let tau = 1; // fs
  const d = 1; // µm
  const NMIN = 1e18;
  const NMAX = 1e23;

  const dots = Array.from({ length: 260 }, (_, i) => [(i * 0.754877) % 1, (i * 0.569841) % 1]); // quasi-random, fixed
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.5,
    draw(ctx, W, H, pal) {
      const s = shares(ne, lam, tau, d);
      const x0 = W * 0.36;
      const x1 = W * 0.72;
      const y0 = 14;
      const y1 = H - 14;
      const ym = (y0 + y1) / 2;
      const full = 30; // px: width of the incoming beam
      ctx.fillStyle = alpha(pal.accent, 0.13);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      // reflected beam, incoming beam, beam inside the glass (fades with depth), transmitted beam
      const beam = (xa, ya, xb, yb, w, style) => {
        if (w < 0.4) return;
        ctx.save();
        ctx.strokeStyle = style;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(xa, ya);
        ctx.lineTo(xb, yb);
        ctx.stroke();
        ctx.restore();
      };
      beam(x0, ym, 0, ym - H * 0.34, full * s.R, alpha(pal.violet, 0.75));
      beam(0, ym + H * 0.34, x0, ym, full, alpha(pal.laser, 0.85));
      const inside = ctx.createLinearGradient(x0, 0, x1, 0);
      const inA = 1 - s.R;
      for (let i = 0; i <= 8; i += 1) inside.addColorStop(i / 8, alpha(pal.laser, 0.85 * Math.exp(-(i / 8) * Math.log(inA / Math.max(1e-6, s.T)))));
      beam(x0, ym, x1, ym, full * inA, inside);
      beam(x1, ym, W, ym, full * s.T, alpha(pal.accent, 0.8));
      ctx.fillStyle = pal.accent;
      const count = Math.round(dots.length * clamp(Math.log10(ne / NMIN) / 5, 0.01, 1));
      for (const [u, v] of dots.slice(0, count)) {
        ctx.beginPath();
        ctx.arc(x0 + 4 + u * (x1 - x0 - 8), y0 + 4 + v * (y1 - y0 - 8), 1.7, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = pal.soft;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const pct = (v) => (v < 1e-3 ? `< ${num(0.1)} %` : `${num(100 * v, 2)} %`);
      label(ctx, t('reflektiert'), 8, ym - 4, { color: pal.violet, bold: true, size: 12, halo: pal.surface2 });
      label(ctx, pct(s.R), 8, ym + 10, { color: pal.violet, bold: true, size: 12, halo: pal.surface2 });
      label(ctx, `${t('absorbiert')} ${pct(s.A)}`, (x0 + x1) / 2, y1 - 8, { color: pal.text, bold: true, size: 12, align: 'center', halo: pal.surface2 });
      label(ctx, t('durch'), W - 8, ym - full / 2 - 18, { color: pal.accent, bold: true, size: 12, align: 'right' });
      label(ctx, pct(s.T), W - 8, ym - full / 2 - 4, { color: pal.accent, bold: true, size: 12, align: 'right' });
    },
  });
  view.canvas.setAttribute('aria-label', t('Lichtstrahl trifft auf eine Glasschicht mit freien Elektronen: Anteile, die reflektiert, absorbiert und durchgelassen werden'));

  let plot = null;
  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.56,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 38, y: 24, w: W - 50, h: H - 62 }, { xmin: NMIN, xmax: NMAX, ymin: 0, ymax: 100, xlog: true });
      plot = p;
      const steps = 150;
      const band = (lo, hi, col) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const v = NMIN * (NMAX / NMIN) ** (i / steps);
          ctx[i ? 'lineTo' : 'moveTo'](p.X(v), p.Y(100 * hi(shares(v, lam, tau, d))));
        }
        for (let i = steps; i >= 0; i -= 1) {
          const v = NMIN * (NMAX / NMIN) ** (i / steps);
          ctx.lineTo(p.X(v), p.Y(100 * lo(shares(v, lam, tau, d))));
        }
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      };
      band(() => 0, (s) => s.T, alpha(pal.accent, 0.45));
      band((s) => s.T, (s) => s.T + s.A, alpha(pal.laser, 0.62));
      band((s) => s.T + s.A, () => 1, alpha(pal.violet, 0.45));
      p.axes({ xlabel: 'Dichte freier Elektronen in cm⁻³', ylabel: 'Anteil des Lichts in %' });
      label(ctx, t('durchgelassen'), p.x + 10, p.Y(45), { color: pal.text, bold: true, size: 12 });
      label(ctx, t('reflektiert'), p.x + p.w - 8, p.Y(80), { color: pal.text, bold: true, size: 12, align: 'right' });
      label(ctx, t('absorbiert'), p.X(critical(lam) * 2.9), p.Y(16), { color: pal.text, bold: true, size: 12, align: 'center' });
      p.vline(critical(lam), { color: pal.text, dash: [5, 4], label: 'n_c' });
      p.vline(ne, { color: pal.text, dash: [], width: 2.4 });
      p.dot(ne, 100 * shares(ne, lam, tau, d).T, { color: pal.accent, r: 6 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Anteile des Lichts über der Elektronendichte: links durchgelassen, um die kritische Dichte absorbiert, rechts reflektiert'));
  scrub(pView.canvas, (px) => {
    if (!plot) return;
    ne = Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(3));
    ctrls[0].set(ne);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Dichte freier Elektronen n_e', unit: 'cm⁻³', min: NMIN, max: NMAX, value: ne, log: true, fmt: (v) => `${sci(v, 2)} cm⁻³`, onInput: (v) => { ne = v; update(); } }),
    control({ label: 'Zeit zwischen zwei Stößen τ_s (frei gewählt)', unit: 'fs', min: 0.1, max: 10, value: tau, log: true, onInput: (v) => { tau = v; update(); } }),
  ];
  const wl = segmented([{ id: '1030', label: '1030 nm' }, { id: '515', label: '515 nm' }, { id: '343', label: '343 nm' }], String(lam), (id) => { lam = Number(id); update(); });

  function update() {
    const { alpha: a } = drude(ne, lam, tau);
    out.update([
      { label: 'Kritische Dichte n_c', value: `${sci(critical(lam), 3)} cm⁻³`, tone: 'accent' },
      { label: 'n_e / n_c', value: num(ne / critical(lam), 3) },
      { label: 'Eindringtiefe 1/α', value: si(1 / a, 'm') },
      { label: 'Absorbiert in 1 µm', value: `${num(100 * shares(ne, lam, tau, d).A, 3)} %` },
    ]);
    view.redraw();
    pView.redraw();
  }
  update();

  root.append(
    group(box, ctrls[0].el, wl, pBox, ctrls[1].el, out.el),
    note('Drude-Modell mit freier Elektronenmasse und Brechungsindex 1,45 für eine 1 µm dicke Schicht, ein Durchgang ohne Interferenz. Im echten Puls wächst die Dichte während der Bestrahlung: Der Puls läuft im Diagramm von links nach rechts.'),
  );
}
