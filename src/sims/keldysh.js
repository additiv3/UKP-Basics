// Keldysh parameter as a race: how long would the electron need to tunnel, and how long does the field hold the barrier
// down? Potential well of a bound electron in the oscillating laser field, drawn to scale (eV, nm).
import { h } from '../ui/dom.js';
import { num, sci } from '../core/format.js';
import { canvasView, animate, control, readouts, group, note, label, scrub, clamp, reducedMotion, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { C, EPS0, HC_EV_NM, ME, QE } from '../core/constants.js';

export const meta = { titel: 'Keldysh: Photonen sammeln oder tunneln', kurz: 'Das Laserfeld kippt die Barriere. Reicht die Zeit zum Tunneln?' };
export const formel = ['\\gamma=\\frac{\\omega}{e}\\sqrt{\\frac{m^\\ast c\\,n_0\\varepsilon_0E_\\mathrm{g}}{I}}=\\omega\\,\\tau_\\mathrm{Tunnel}'];
export const aufgaben = [
  'Erhöhe die Intensität: Was passiert mit der Barriere, und wohin wandert $\\gamma$? (Sie wird dünner, $\\gamma$ sinkt: Tunneln.)',
  'Verdopple die Wellenlänge: Warum hilft das dem Tunneln? (Das Feld schwingt langsamer, das Elektron hat mehr Zeit.)',
  'Wie stark musst du die Intensität erhöhen, um $\\gamma$ zu halbieren? (Auf das Vierfache, denn $\\gamma\\propto I^{-1/2}$.)',
];

const M_RED = 0.5; // reduced mass in units of the electron mass, as in the worked example
const N0 = 1.5; // refractive index, as in the worked example

/** Peak field in V/m for the intensity I in W/cm². */
export const field = (I) => Math.sqrt((2 * I * 1e4) / (C * N0 * EPS0));
/** Time the electron would need to pass the barrier, in s (Eg in eV). */
export const tunnelTime = (I, Eg) => Math.sqrt(2 * M_RED * ME * Eg * QE) / (QE * field(I));
export const keldysh = (I, lam, Eg) => ((2 * Math.PI * C) / (lam * 1e-9)) * tunnelTime(I, Eg);

export function mount(root) {
  let I = 1e13; // W/cm²
  let lam = 1030; // nm
  let Eg = 9; // eV
  let phase = 0;

  const gamma = () => keldysh(I, lam, Eg);
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.8,
    draw(ctx, W, H, pal) {
      const g = gamma();
      const Fmax = field(I) * 1e-9; // V/nm
      const tilt = Fmax * Math.cos(phase);
      const barH = 62;
      const p = new Plot(ctx, pal, { x: 14, y: 22, w: W - 28, h: H - barH - 30 }, { xmin: -4, xmax: 4, ymin: -Eg * 1.5, ymax: Eg * 0.55 });
      const well = (x) => -Eg * 1.42 * Math.exp(-((x / 0.42) ** 4));
      const V = (x) => well(x) - tilt * x;
      // zero-field potential for comparison, then the tilted one
      p.curve(well, { color: pal.soft, width: 1.5, dash: [4, 4], steps: 300 });
      p.curve(V, { color: pal.text, width: 2.8, steps: 400 });
      const multi = clamp((g - 0.6) / 1.4, 0, 1); // which way dominates
      const xe = p.X(0);
      const ye = p.Y(-Eg);
      // way 1: collect photons
      const hv = HC_EV_NM / lam;
      const n = Math.ceil(Eg / hv - 1e-9);
      if (multi > 0.02) {
        ctx.save();
        ctx.globalAlpha = multi;
        ctx.strokeStyle = pal.laser;
        ctx.fillStyle = pal.laser;
        ctx.lineWidth = 2.2;
        for (let i = 0; i < n; i += 1) {
          const a = p.Y(-Eg + i * hv);
          const b = p.Y(-Eg + (i + 1) * hv);
          const head = Math.min(6, (a - b) * 0.6);
          ctx.beginPath();
          ctx.moveTo(xe, a - 1);
          ctx.lineTo(xe, b + head);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(xe, b + 1);
          ctx.lineTo(xe - head * 0.8, b + 1 + head);
          ctx.lineTo(xe + head * 0.8, b + 1 + head);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        label(ctx, t('{n} Photonen', { n }), xe, p.Y(-Eg + n * hv) - 7, { color: alpha(pal.laser, multi), bold: true, size: 12.5, align: 'center', halo: pal.surface2 });
      }
      // way 2: tunnel while the barrier is down
      const barrier = Eg / Math.abs(tilt); // nm, on the side that the field pulls down
      if (barrier < 4) {
        const side = Math.sign(tilt);
        const a = (1 - multi) * 0.85 + 0.15;
        const x1 = p.X(side * barrier);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = pal.violet;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(xe + side * 8, ye);
        ctx.lineTo(x1, ye);
        ctx.stroke();
        ctx.restore();
        label(ctx, `${num(barrier, 2)} nm`, (p.X(side * 0.45) + x1) / 2, ye + 6, { color: pal.violet, bold: true, size: 12, align: 'center', base: 'top', halo: pal.surface2 });
      }
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(xe, ye, 6, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, t('frei'), W - 16, p.Y(0) - 5, { color: pal.muted, size: 11, align: 'right' });
      p.hline(0, { color: pal.soft, dash: [2, 4], width: 1.2 });
      label(ctx, t('Energie des Elektrons im Laserfeld'), 14, 15, { color: pal.muted, size: 11.5, weight: 600 });
      // the race: tunnelling time against 1/omega, common scale
      const tT = tunnelTime(I, Eg) * 1e15;
      const tL = (lam * 1e-9) / (2 * Math.PI * C) * 1e15;
      const y0 = H - barH + 4;
      const x0 = Math.min(118, W * 0.34);
      const full = W - x0 - 62;
      const max = Math.max(tT, tL);
      [[t('zum Tunneln nötig'), tT, pal.violet], [t('Zeitfenster 1/ω'), tL, pal.accent]].forEach(([name, v, col], i) => {
        const y = y0 + i * 26;
        label(ctx, name, x0 - 8, y + 12, { color: pal.text, size: 11.5, align: 'right', maxWidth: x0 - 14 });
        ctx.fillStyle = alpha(col, 0.85);
        ctx.beginPath();
        ctx.roundRect(x0, y + 2, Math.max(3, (v / max) * full), 14, 4);
        ctx.fill();
        label(ctx, `${num(v, 2)} fs`, x0 + Math.max(3, (v / max) * full) + 6, y + 13, { color: pal.text, bold: true, size: 11.5 });
      });
    },
  });
  view.canvas.setAttribute('aria-label', t('Potenzialtopf eines Elektrons, den das schwingende Laserfeld kippt; darunter Tunnelzeit und Zeitfenster der Lichtschwingung als Balken'));

  let plot = null;
  const gBox = h('div', { class: 'sim-canvas-box' });
  const gView = canvasView(gBox, {
    aspect: 0.46,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 42, y: 22, w: W - 56, h: H - 60 }, { xmin: 1e11, xmax: 1e15, ymin: 0.05, ymax: 50, xlog: true, ylog: true });
      plot = p;
      ctx.fillStyle = alpha(pal.laser, 0.1);
      ctx.fillRect(p.x, p.y, p.w, p.Y(1.5) - p.y);
      ctx.fillStyle = alpha(pal.violet, 0.12);
      ctx.fillRect(p.x, p.Y(1), p.w, p.y + p.h - p.Y(1));
      p.axes({ xlabel: 'Intensität in W/cm²', ylabel: 'Keldysh-Parameter γ', yticks: [0.1, 1, 10], yfmt: (v) => num(v, 2) });
      p.text('Photonen sammeln', p.x + p.w - 8, p.y + 16, { color: pal.laser, bold: true, size: 11.5, align: 'right' });
      p.text('Tunneln', p.x + 8, p.y + p.h - 8, { color: pal.violet, bold: true, size: 11.5 });
      p.curve((v) => keldysh(v, lam, Eg), { color: pal.text, width: 2.6 });
      p.dot(I, gamma(), { color: pal.accent, r: 7 });
    },
  });
  gView.canvas.setAttribute('aria-label', t('Keldysh-Parameter über der Intensität, logarithmisch'));
  scrub(gView.canvas, (px) => {
    if (!plot) return;
    I = Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(3));
    ctrls[0].set(I);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Intensität I', unit: 'W/cm²', min: 1e11, max: 1e15, value: I, log: true, fmt: (v) => `${sci(v, 2)} W/cm²`, onInput: (v) => { I = v; update(); } }),
    control({ label: 'Wellenlänge λ', unit: 'nm', min: 250, max: 2500, value: lam, log: true, onInput: (v) => { lam = v; update(); } }),
    control({ label: 'Bandlücke E_g (frei gewählt)', unit: 'eV', min: 1, max: 12, value: Eg, step: 0.1, onInput: (v) => { Eg = v; update(); } }),
  ];

  function update() {
    const g = gamma();
    out.update([
      { label: 'Keldysh-Parameter γ', value: num(g, 3), tone: 'accent' },
      { label: 'Es überwiegt', value: g > 1.5 ? 'Mehrphotonen' : g < 0.7 ? 'Tunneln' : 'Übergang' },
      { label: 'Feldstärke (Spitze)', value: `${num(field(I) * 1e-9, 3)} V/nm` },
      { label: 'Barriere bei vollem Feld', value: `${num(Eg / (field(I) * 1e-9), 3)} nm` },
    ]);
    if (reducedMotion()) phase = 0;
    view.redraw();
    gView.redraw();
  }
  update();
  animate(view.canvas, (dt) => {
    phase = (phase + dt * 2.2) % (2 * Math.PI);
    view.redraw();
  });

  root.append(
    group(box, ...ctrls.map((c) => c.el), gBox, out.el),
    note('Reduzierte Masse 0,5 mₑ und Brechungsindex 1,5 wie im Rechenbeispiel. Der Übergang ist fließend: Oft wird γ ≈ 1 genannt, Schaffer et al. (2001) setzen ihn bei etwa 1,5 an. Der Topf ist schematisch, Energien und Abstände stimmen mit der Rechnung überein.'),
  );
}
