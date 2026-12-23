// Bessel beam behind an axicon next to a Gaussian focus of the same radius: a needle of light against a point.
// Ideal cone, Gaussian illumination: I(r, z) ~ (z/L) exp(-2 z²/L²) J0²(k r sin θ), L = w_in / tan θ.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, heatmap, ramp, label, dimension, scrub, clamp, niceMax, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Bessel-Nadel und Gauß-Punkt', kurz: 'Gleich schmal, aber hundertmal so lang: was das Axicon bringt und kostet' };
export const formel = ['r_0=\\frac{0{,}383\\,\\lambda}{\\sin\\theta}\\,,\\qquad L=\\frac{w_\\mathrm{in}}{\\tan\\theta}'];
export const aufgaben = [
  'Vergrößere $\\theta$: Was passiert mit Kernradius und Länge? (Der Kern wird schmaler, die Nadel kürzer.)',
  'Du brauchst eine längere Nadel bei gleichem Kern. Woran drehst du? (An $w_\\mathrm{in}$: Die Länge wächst mit, der Kern bleibt.)',
  'Vergleiche die Balken: Wie viel Leistung trägt jeder Ring im Vergleich zum Kern? (Etwas mehr. Deshalb geht viel Energie am Kern vorbei.)',
];

const ZEROS = [0, 2.4048, 5.5201, 8.6537, 11.7915, 14.9309]; // zeros of J0: edges of core and rings

/** Bessel function J_n(x) for integer n from its integral; exact to rounding while |x| < 60. */
export function besselJ(n, x) {
  const N = 80;
  let sum = 0;
  for (let k = 0; k < N; k += 1) {
    const a = ((k + 0.5) * Math.PI) / N;
    sum += Math.cos(n * a - x * Math.sin(a));
  }
  return sum / N;
}

/** Power inside the radius x = k r sin θ (arbitrary unit): integral of J0² x dx. */
const powerWithin = (x) => ((x * x) / 2) * (besselJ(0, x) ** 2 + besselJ(1, x) ** 2);
/** Power of the core (i = 0) and of ring i, in units of the core. */
export const ringPower = (i) => (powerWithin(ZEROS[i + 1]) - powerWithin(ZEROS[i])) / powerWithin(ZEROS[1]);
/** Intensity on the axis at u = z/L, 1 at its maximum u = 0.5. */
export const onAxis = (u) => (u > 0 ? 2 * u * Math.exp(0.5 - 2 * u * u) : 0);

const J0SQ = Array.from({ length: 1201 }, (_, i) => besselJ(0, i * 0.02) ** 2); // table up to x = 24
const j0sq = (x) => J0SQ[Math.min(1200, Math.round(Math.abs(x) / 0.02))];

export function mount(root) {
  let theta = 10; // degrees
  let win = 2; // mm
  let lam = 1030; // nm
  let at = 0.5; // z/L of the cross-section

  const rad = () => (theta * Math.PI) / 180;
  const r0 = () => (0.38274 * lam * 1e-3) / Math.sin(rad()); // µm
  const L = () => win / Math.tan(rad()); // mm
  const zR = () => (Math.PI * r0() ** 2) / (lam * 1e-3); // µm, Gaussian focus with w0 = r0

  const side = heatmap(150, 41);
  const cross = heatmap(72, 72);
  let plot = null;
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.7,
    draw(ctx, W, H, pal) {
      const col = ramp(pal);
      const zmax = niceMax(1.35 * L());
      const x = 14;
      const w = W - 28;
      const rowG = { y: 24, h: H * 0.2 };
      const rowB = { y: rowG.y + rowG.h + 24, h: H * 0.38 };
      const p = new Plot(ctx, pal, { x, y: rowB.y, w, h: rowB.h }, { xmin: 0, xmax: zmax, ymin: -9, ymax: 9 });
      plot = p;
      // Gaussian focus: a point on this scale
      ctx.fillStyle = `rgb(${col(0).join(',')})`;
      ctx.fillRect(x, rowG.y, w, rowG.h);
      const zf = p.X(L() / 2);
      const yf = rowG.y + rowG.h / 2;
      const half = Math.max(1.4, ((zR() * 1e-3) / zmax) * w);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgb(${col(1).join(',')})`);
      g.addColorStop(0.5, `rgb(${col(0.66).join(',')})`);
      g.addColorStop(1, alpha(pal.laser, 0));
      ctx.save();
      ctx.translate(zf, yf);
      ctx.scale(half * 1.6, (rowB.h / 18) * 2.4048);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      label(ctx, t('Gauß-Fokus, gleicher Radius'), x, rowG.y - 6, { color: pal.text, bold: true, size: 12 });
      label(ctx, `2 z_R = ${num((2 * zR()) / 1000, 2)} mm`, zf + half * 1.6 + 8, yf + 4, { color: pal.text, bold: true, size: 12, halo: pal.surface2 });
      // Bessel needle: same r scale, rings above and below the core
      side.paint(ctx, { x, y: rowB.y, w, h: rowB.h }, col, (i, j) => {
        const u = (((i + 0.5) / side.cols) * zmax) / L();
        const xr = (((j + 0.5) / side.rows) * 2 - 1) * 9;
        return (onAxis(u) * j0sq(xr)) ** 0.6; // exponent: weak rings stay visible
      });
      label(ctx, t('Bessel-Strahl: Kern mit Ringen'), x, rowB.y - 6, { color: pal.text, bold: true, size: 12 });
      p.axes({ xlabel: 'Abstand z hinter dem Axicon in mm', noYTicks: true, yticks: [] });
      dimension(ctx, p.X(0), p.X(L()), rowB.y + rowB.h - 9, '', { color: pal.text });
      label(ctx, 'L', p.X(L()) + 6, rowB.y + rowB.h - 5, { color: pal.text, bold: true, size: 12.5, halo: pal.surface2 });
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(p.X(at * L()), rowB.y);
      ctx.lineTo(p.X(at * L()), rowB.y + rowB.h);
      ctx.stroke();
      ctx.setLineDash([]);
    },
  });
  view.canvas.setAttribute('aria-label', t('Längsschnitt: oben ein punktförmiger Gauß-Fokus, darunter der lange, schmale Kern eines Bessel-Strahls mit Ringen'));
  scrub(view.canvas, (px) => {
    if (!plot) return;
    at = clamp(plot.inv(px) / L(), 0.02, plot.xmax / L());
    view.redraw();
    cut.redraw();
  });

  const cutBox = h('div', { class: 'sim-canvas-box' });
  const cut = canvasView(cutBox, {
    aspect: 0.46,
    draw(ctx, W, H, pal) {
      const col = ramp(pal);
      const size = H - 40;
      const X0 = 14;
      const Y0 = 26;
      const peak = onAxis(at);
      cross.paint(ctx, { x: X0, y: Y0, w: size, h: size }, col, (i, j) => {
        const u = (((i + 0.5) / cross.cols) * 2 - 1) * 12.5;
        const v = (((j + 0.5) / cross.rows) * 2 - 1) * 12.5;
        return (peak * j0sq(Math.hypot(u, v))) ** 0.6;
      });
      label(ctx, t('Querschnitt'), X0, 17, { color: pal.muted, size: 11.5, weight: 600 });
      const core = (2.4048 / 12.5) * (size / 2);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(X0 + size / 2, Y0 + size / 2, core, 0, 2 * Math.PI);
      ctx.stroke();
      // power per ring
      const bx = X0 + size + 22;
      const bw = (W - 14 - bx) / 4;
      const max = 1.45;
      const hB = size - 22;
      label(ctx, t('Leistung (Kern = 1)'), bx, 17, { color: pal.muted, size: 11.5, weight: 600, maxWidth: W - 14 - bx });
      for (let i = 0; i < 4; i += 1) {
        const v = ringPower(i);
        const bh = (v / max) * hB;
        ctx.fillStyle = i ? alpha(pal.laser, 0.72) : pal.accent;
        ctx.beginPath();
        ctx.roundRect(bx + i * bw + 3, Y0 + hB - bh, bw - 6, bh, [4, 4, 0, 0]);
        ctx.fill();
        label(ctx, num(v, 3), bx + (i + 0.5) * bw, Y0 + hB - bh - 4, { color: pal.text, size: 11, weight: 600, align: 'center' });
        label(ctx, i ? t('Ring {n}', { n: i }) : t('Kern'), bx + (i + 0.5) * bw, Y0 + hB + 15, { color: pal.text, size: 11, align: 'center', maxWidth: bw });
      }
    },
  });
  cut.canvas.setAttribute('aria-label', t('Querschnitt des Bessel-Strahls mit Kern und Ringen, daneben die Leistung in Kern und Ringen als Balken'));

  const out = readouts();
  const ctrls = [
    control({ label: 'Kegelwinkel θ', unit: '°', min: 1, max: 25, value: theta, step: 0.5, onInput: (v) => { theta = v; update(); } }),
    control({ label: 'Strahlradius am Axicon w_in', unit: 'mm', min: 0.5, max: 6, value: win, step: 0.1, onInput: (v) => { win = v; update(); } }),
  ];
  const wl = segmented([{ id: '1030', label: '1030 nm' }, { id: '515', label: '515 nm' }], String(lam), (id) => { lam = Number(id); update(); });

  function update() {
    out.update([
      { label: 'Kernradius r₀ (erste Nullstelle)', value: `${num(r0(), 3)} µm`, tone: 'accent' },
      { label: 'Länge der Nadel L', value: `${num(L(), 3)} mm`, tone: 'accent' },
      { label: 'Schärfentiefe 2z_R, Gauß-Fokus', value: `${num(2 * zR(), 3)} µm` },
      { label: 'Nadel länger um Faktor', value: num((L() * 1000) / (2 * zR()), 3) },
    ]);
    view.redraw();
    cut.redraw();
  }
  update();

  root.append(
    group(box, ...ctrls.map((c) => c.el), wl, cutBox, out.el),
    note('Zieh im Bild, um den Querschnitt an einer anderen Stelle zu sehen. Modell: idealer Kegel, gaußförmig ausgeleuchtet, in Luft. Längs- und Querachse sind verschieden skaliert, schwache Ringe sind aufgehellt.'),
  );
}
