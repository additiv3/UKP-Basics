// Logarithmic ablation law and the energy-efficient fluence of a Gaussian beam (maximum at F = e² F_th).
// Only the ratio F/F_th enters, so the picture is the same for mean and peak fluence as long as both use one definition.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, group, label, scrub, tween, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Abtragtiefe und Effizienz', kurz: 'Warum mehr Fluenz nicht mehr Effizienz bedeutet' };
export const formel = [
  'z_0=\\delta\\,\\ln\\frac{F}{F_\\mathrm{th}},\\qquad \\frac{V}{E_\\mathrm{p}}\\propto\\frac{\\ln^2(F/F_\\mathrm{th})}{F/F_\\mathrm{th}}',
];
export const aufgaben = [
  'Schiebe $F/F_\\mathrm{th}$ von 1 nach 100: Wächst die Effizienz immer weiter mit? (Nein. Die Tiefe wächst nur logarithmisch, die Energie linear. Jenseits von $e^2\\approx7{,}4$ fällt das Volumen pro Energie wieder.)',
  'Springe zum Optimum und lies ab: Wie viel mehr Energie brauchst du für doppelte Tiefe im Zentrum? (Das Verhältnis steigt von $e^2$ auf $e^4$, also auf das 7,4-Fache.)',
  'Wie breit ist der Krater im Optimum im Vergleich zum Strahl? (Genau gleich breit: $D=2w_0$.)',
];

const E2 = Math.E ** 2;
const XMAX = 100;
const eta = (x) => (x > 1 ? Math.log(x) ** 2 / x : 0);
const ETA_MAX = eta(E2);

export function mount(root) {
  let x = 3;
  let plot = null;
  let cancel = null;
  const out = readouts();
  const setX = (v) => {
    x = clamp(v, 1.05, XMAX);
    ctl.set(Number(x.toPrecision(3)));
    update();
  };
  const ctl = control({ label: 'Mittelfluenz F / Schwelle F_th', unit: '', min: 1.05, max: XMAX, value: x, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { cancel?.(); x = v; update(); } });

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.86,
    draw(ctx, W, H, pal) {
      const plotH = Math.round(H * 0.64);
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 54, h: plotH - 58 }, { xmin: 1, xmax: XMAX, ymin: 0, ymax: 1.22, xlog: true });
      plot = p;
      p.axes({ xlabel: 'F / F_th (log)', ylabel: 'relativ zum größten Wert', yticks: [0, 0.5, 1], yfmt: (v) => `${num(v * 100, 3)} %`, xfmt: (v) => num(v, 3) });
      const depth = (v) => Math.log(v) / Math.log(XMAX);
      p.areaAbove((v) => eta(v) / ETA_MAX, 0, alpha(pal.warm, 0.12));
      p.vline(E2, { color: pal.ok, dash: [5, 4] });
      p.curve(depth, { color: pal.accent, width: 3 });
      p.curve((v) => eta(v) / ETA_MAX, { color: pal.warm, width: 3 });
      const halo = pal.surface2;
      label(ctx, t('Optimum e² ≈ 7,4'), p.X(E2) + 6, p.y + p.h - 7, { color: pal.ok, bold: true, size: 11.5, halo });
      label(ctx, t('Volumen pro Energie'), p.x + p.w - 6, p.y + 14, { color: pal.warm, bold: true, size: 11.5, halo, align: 'right' });
      label(ctx, t('Tiefe'), p.X(55), p.Y(depth(55)) + 20, { color: pal.accent, bold: true, size: 11.5, halo });
      p.vline(x, { color: alpha(pal.text, 0.55), dash: [] });
      p.dot(x, depth(x), { color: pal.accent, r: 6.5 });
      p.dot(x, eta(x) / ETA_MAX, { color: pal.warm, r: 6.5 });

      /* crater in cross-section: width and depth to one scale each */
      const y0 = plotH + 24;
      const cx = p.x + p.w / 2;
      const sx = p.w / 2 / 3.2; // px per w0
      const zmax = H - y0 - 16;
      const rad = Math.sqrt(0.5 * Math.log(x)); // crater radius in w0
      const z = (Math.log(x) / Math.log(XMAX)) * zmax;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, y0);
      ctx.lineTo(cx - rad * sx, y0);
      for (let i = 0; i <= 48; i += 1) {
        const u = -1 + (2 * i) / 48;
        ctx.lineTo(cx + u * rad * sx, y0 + z * (1 - u * u));
      }
      ctx.lineTo(p.x + p.w, y0);
      ctx.lineTo(p.x + p.w, H - 6);
      ctx.lineTo(p.x, H - 6);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      // beam diameter above the crater
      ctx.strokeStyle = pal.laser;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - sx, y0 - 7);
      ctx.lineTo(cx + sx, y0 - 7);
      ctx.stroke();
      label(ctx, t('Strahl 2w₀'), cx + sx + 8, y0 - 6, { color: pal.laser, bold: true, size: 11, base: 'middle' });
      label(ctx, t('Krater im Schnitt'), p.x + 6, H - 13, { color: pal.muted, size: 11, bold: true });
    },
  });
  view.canvas.setAttribute('aria-label', t('Abtragtiefe und abgetragenes Volumen pro Energie über dem Fluenzverhältnis, darunter der Krater im Schnitt'));
  scrub(view.canvas, (px, py) => {
    if (!plot || py > plot.y + plot.h + 20) return;
    cancel?.();
    setX(plot.inv(clamp(px, plot.x, plot.x + plot.w)));
  });

  const jump = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    const a = Math.log(x);
    const b = Math.log(E2);
    cancel?.();
    cancel = tween(700, (u) => setX(Math.exp(a + (b - a) * u)));
  } }, t('Zum Optimum'));

  function update() {
    const rel = eta(x) / ETA_MAX;
    out.update([
      { label: 'Tiefe im Zentrum z₀/δ', value: num(Math.log(x), 3) },
      { label: 'Volumen pro Energie (vom Maximum)', value: `${num(rel * 100, 3)} %`, tone: rel > 0.9 ? 'ok' : 'warn' },
      { label: 'Kraterdurchmesser', value: `${num(2 * Math.sqrt(0.5 * Math.log(x)), 3)} · w₀` },
      { label: 'F / F_opt', value: num(x / E2, 3), tone: 'accent' },
    ]);
    view.redraw();
  }
  update();

  root.append(group(box, ctl.el, h('div', { class: 'btn-row' }, jump, h('span', { class: 'hint' }, t('Du kannst auch direkt im Bild ziehen.'))), out.el));
}
