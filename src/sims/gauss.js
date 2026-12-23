// Gaussian beam in a fixed window of real size: waist, Rayleigh length, divergence and the drop of the fluence away from
// the focus. The dashed envelope keeps the start values, so every slider shows what it changes.
import { h } from '../ui/dom.js';
import { si, num } from '../core/format.js';
import { canvasView, control, readouts, group, note, heatmap, ramp, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Gauß-Strahl im Fokus', kurz: 'Taille, Rayleighlänge und Divergenz live verändern' };
export const formel = [
  'w(z)=w_0\\sqrt{1+\\left(\\frac{z}{z_\\mathrm{R}}\\right)^2}',
  'z_\\mathrm{R}=\\frac{\\pi w_0^2}{M^2\\lambda},\\qquad \\theta=\\frac{M^2\\lambda}{\\pi w_0}',
];
export const aufgaben = [
  'Halbiere $w_0$: Was passiert mit der Rayleighlänge und mit der Öffnung des Strahls? ($z_\\mathrm{R}$ sinkt auf ein Viertel, der Winkel verdoppelt sich.)',
  'Stelle $M^2$ von 1 auf 3 bei gleichem $w_0$: Was ändert sich? (Der Fokus bleibt gleich groß, aber die Schärfentiefe sinkt auf ein Drittel und der Strahl öffnet sich dreimal so weit.)',
  'Wechsle von 1030 nm auf 343 nm: Was gewinnst du bei gleichem $w_0$? (Die dreifache Rayleighlänge. Oder umgekehrt: bei gleicher Optik einen dreimal kleineren Fokus.)',
  'Schiebe die Marke auf $z=z_\\mathrm{R}$: Wie viel von der Fluenz im Fokus ist noch da? (Die Hälfte, denn $w^2$ hat sich verdoppelt.)',
];

const ZMAX = 1000; // µm shown on each side of the focus
const RMAX = 60; // µm
const START = { lam: 1030, w0: 10, m2: 1.2 };

/** Rayleigh length in µm for the wavelength in nm and the waist radius in µm. */
export const rayleigh = ({ lam, w0, m2 }) => (Math.PI * w0 * w0) / (m2 * lam * 1e-3);
/** Beam radius in µm at the distance z (µm) from the focus. */
export const radius = (beam, z) => beam.w0 * Math.hypot(1, z / rayleigh(beam));

export function mount(root) {
  const b = { ...START };
  let z = 380; // µm, position of the marker

  const map = heatmap(110, 100);
  let plot = null;
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.8,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 38, y: 40, w: W - 52, h: H - 80 }, { xmin: -ZMAX, xmax: ZMAX, ymin: -RMAX, ymax: RMAX });
      plot = p;
      const ws = Array.from({ length: map.cols }, (_, i) => radius(b, -ZMAX + ((i + 0.5) / map.cols) * 2 * ZMAX));
      map.paint(ctx, p, ramp(pal), (i, j) => {
        const r = -RMAX + ((j + 0.5) / map.rows) * 2 * RMAX;
        const w = ws[i];
        return ((b.w0 / w) ** 2 * Math.exp((-2 * r * r) / (w * w))) ** 0.55; // exponent: the wide beam stays visible
      });
      p.axes({ xlabel: 'Abstand z vom Fokus in µm', ylabel: 'Radius r in µm', xticks: [-1000, -500, 0, 500, 1000], yticks: [-50, -25, 0, 25, 50], yfmt: (v) => num(Math.abs(v), 2) });
      const envelope = (beam, style) => {
        for (const s of [-1, 1]) p.curve((v) => s * radius(beam, v), style);
      };
      if (b.lam !== START.lam || b.w0 !== START.w0 || b.m2 !== START.m2) envelope(START, { color: pal.muted, width: 1.4, dash: [5, 4] });
      envelope(b, { color: pal.accent, width: 2.6 });
      const zR = rayleigh(b);
      if (zR < ZMAX * 0.97) {
        for (const s of [-1, 1]) {
          const w = radius(b, zR);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.X(s * zR), p.Y(w) - 5);
          ctx.lineTo(p.X(s * zR), p.Y(-w) + 5);
          ctx.stroke();
          ctx.restore();
          label(ctx, s > 0 ? 'z_R' : '−z_R', p.X(s * zR), Math.min(p.y + p.h - 5, p.Y(-w) + 18), { color: pal.text, bold: true, size: 12, align: 'center', halo: pal.surface2 });
        }
      }
      label(ctx, 'w₀', p.X(0), p.Y(b.w0) - 6, { color: pal.accent, bold: true, size: 12.5, align: 'center', halo: pal.surface2 });
      // marker with the profile at this position
      const w = radius(b, z);
      const peak = (b.w0 / w) ** 2;
      const mx = p.X(z);
      const dir = z > ZMAX * 0.45 ? -1 : 1;
      p.clip(() => {
        ctx.beginPath();
        ctx.moveTo(mx, p.Y(RMAX));
        for (let i = -60; i <= 60; i += 1) {
          const r = -(i / 60) * RMAX;
          ctx.lineTo(mx + dir * 78 * peak * Math.exp((-2 * r * r) / (w * w)), p.Y(r));
        }
        ctx.lineTo(mx, p.Y(-RMAX));
        ctx.closePath();
        ctx.fillStyle = alpha(pal.violet, 0.3);
        ctx.fill();
        ctx.strokeStyle = pal.violet;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.arc(mx, p.Y(0), 7, 0, 2 * Math.PI);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.violet;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      label(ctx, t('An der Marke: w = {w} µm, {p} % der Fluenz im Fokus', { w: num(w, 3), p: num(peak * 100, 3) }), W / 2, 16, { color: pal.text, bold: true, size: 12.5, align: 'center', maxWidth: W - 16 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Strahlverlauf eines Gauß-Strahls mit Taille, Rayleighlänge und Intensitätsprofil an einer wählbaren Position'));
  scrub(view.canvas, (px) => {
    if (!plot) return;
    z = Math.round(clamp(plot.inv(px), -ZMAX, ZMAX) / 10) * 10;
    ctrls[3].set(z);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Strahltaille w₀ (1/e²-Radius)', unit: 'µm', min: 3, max: 40, value: b.w0, log: true, onInput: (v) => { b.w0 = v; update(); } }),
    control({ label: 'Wellenlänge λ', unit: 'nm', min: 250, max: 2000, value: b.lam, log: true, onInput: (v) => { b.lam = v; update(); } }),
    control({ label: 'Beugungsmaßzahl M²', min: 1, max: 4, value: b.m2, step: 0.05, onInput: (v) => { b.m2 = v; update(); } }),
    control({ label: 'Marke bei z', unit: 'µm', min: -ZMAX, max: ZMAX, value: z, step: 10, onInput: (v) => { z = v; update(); } }),
  ];

  function update() {
    const zR = rayleigh(b);
    out.update([
      { label: 'Rayleighlänge z_R', value: si(zR * 1e-6, 'm'), tone: 'accent' },
      { label: 'Schärfentiefe 2·z_R', value: si(2 * zR * 1e-6, 'm') },
      { label: 'Fokusdurchmesser 2w₀', value: `${num(2 * b.w0, 3)} µm` },
      { label: 'Divergenz (Halbwinkel) θ', value: `${num((b.w0 / zR) * 1e3, 3)} mrad` },
    ]);
    view.redraw();
  }
  update();

  root.append(group(box, ...ctrls.map((c) => c.el), out.el), note('Der Ausschnitt bleibt immer gleich groß, die gestrichelte Linie zeigt die Startwerte. Längs- und Querachse sind verschieden skaliert, sonst wäre der Strahl fast ein Strich.'));
}
