// One energy, split into n sub-pulses: pure geometry of the logarithmic ablation law, without shielding, heat and incubation.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, scrub, clamp, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = ['\\frac{V(n)}{V(1)}=\\frac{n\\,\\ln^2\\!\\big(F/(n\\,F_\\mathrm{th})\\big)}{\\ln^2(F/F_\\mathrm{th})}'];
export const aufgaben = [
  'Stelle $F/F_\\mathrm{th}=60$ ein: Welche Teilpulszahl trägt am meisten ab? (Acht. Dann hat jeder Teilpuls $60/8=7{,}5$ und liegt fast genau am Optimum $e^2\\approx7{,}4$.)',
  'Geh auf $F/F_\\mathrm{th}=7{,}4$: Lohnt sich das Aufteilen hier noch? (Nein. Der Einzelpuls sitzt schon am Optimum, jede Aufteilung verliert Volumen.)',
  'Teile so oft, bis nichts mehr passiert: Wo liegt die Grenze? (Bei $n=F/F_\\mathrm{th}$. Dann erreicht jeder Teilpuls nur noch die Schwelle.)',
];

const E2 = Math.E ** 2;
const NMAX = 24;

/** Volume per energy relative to the maximum of the ablation law, for n sub-pulses that share the energy of one pulse with F/F_th = x. */
export const share = (x, n) => (x > n ? ((Math.log(x / n) ** 2 / (x / n)) * E2) / 4 : 0);

/** Number of sub-pulses with the largest volume. */
export const best = (x) => Array.from({ length: NMAX }, (_, i) => i + 1).reduce((a, n) => (share(x, n) > share(x, a) + 1e-12 ? n : a), 1);

export function mount(root) {
  let x = 40;
  let n = 1;
  let bars = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.86,
    draw(ctx, W, H, pal) {
      const halo = pal.surface2;
      /* the sub-pulses: height = fluence of each */
      const [y0, y1] = [30, H * 0.45];
      const top = Math.max(x, 1.35 * E2);
      const Y = (f) => y1 - (f / top) * (y1 - y0);
      const gap = Math.min(26, (W - 60) / n);
      const x0 = W / 2 - ((n - 1) * gap) / 2;
      const width = Math.max(2.5, Math.min(13, gap * 0.5));
      for (let i = 0; i < n; i += 1) {
        const c = x0 + i * gap;
        ctx.beginPath();
        for (let k = -12; k <= 12; k += 1) ctx.lineTo(c + (k / 12) * width, y1 - ((x / n) / top) * (y1 - y0) * Math.exp(-((k / 5.5) ** 2)));
        ctx.closePath();
        ctx.fillStyle = alpha(x / n > 1 ? pal.laser : pal.muted, 0.75);
        ctx.fill();
      }
      ctx.save();
      ctx.lineWidth = 1.5;
      for (const [f, colour, name, side] of [[E2, pal.ok, t('Optimum e² ≈ 7,4'), 'right'], [1, pal.warm, t('Schwelle'), 'left']]) {
        ctx.strokeStyle = colour;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(8, Y(f));
        ctx.lineTo(W - 8, Y(f));
        ctx.stroke();
        label(ctx, name, side === 'left' ? 8 : W - 8, Y(f) - 4, { color: colour, bold: true, size: 11, align: side, halo });
      }
      ctx.restore();
      label(ctx, t('Fluenz jedes Teilpulses (F/F_th)'), 8, 16, { color: pal.text, bold: true, size: 11.5, halo });

      /* removed volume for every number of sub-pulses */
      const b0 = H * 0.55;
      const b1 = H - 22;
      const bw = (W - 24) / NMAX;
      bars = { x: 12, w: bw, y: b0 - 20 };
      const opt = best(x);
      label(ctx, t('Abgetragenes Volumen bei gleicher Energie'), 8, b0 - 10, { color: pal.text, bold: true, size: 11.5, halo });
      for (let k = 1; k <= NMAX; k += 1) {
        const v = share(x, k);
        const bh = v * (b1 - b0 - 6);
        ctx.fillStyle = k === n ? pal.accent : alpha(k === opt ? pal.ok : pal.accent, k === opt ? 0.75 : 0.3);
        ctx.fillRect(12 + (k - 1) * bw + 1, b1 - Math.max(bh, 1), bw - 2, Math.max(bh, 1));
        if (k === 1 || k % 4 === 0) label(ctx, String(k), 12 + (k - 0.5) * bw, b1 + 14, { color: k === n ? pal.text : pal.muted, bold: k === n, size: 11, align: 'center' });
      }
    },
  });
  view.canvas.setAttribute('aria-label', t('Fluenz der Teilpulse mit Optimum und Schwelle, darunter das abgetragene Volumen für 1 bis 24 Teilpulse'));
  scrub(view.canvas, (px, py) => {
    if (!bars || py < bars.y) return;
    n = clamp(Math.floor((px - bars.x) / bars.w) + 1, 1, NMAX);
    count.set(n);
    update();
  });

  const count = control({ label: 'Teilpulse n', unit: '', min: 1, max: NMAX, value: n, step: 1, fmt: (v) => num(v, 3), onInput: (v) => { n = Math.round(v); update(); } });
  const total = control({ label: 'Energie im Paket, als F / F_th', unit: '', min: 2, max: 200, value: x, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { x = v; update(); } });
  const out = readouts();

  function update() {
    const [one, now, opt] = [share(x, 1), share(x, n), best(x)];
    out.update([
      { label: 'F / F_th je Teilpuls', value: num(x / n, 3), tone: x / n > 1 ? '' : 'warn' },
      { label: 'Volumen gegenüber einem Puls', value: `${num(now / one, 3)} ×`, tone: now > one * 1.02 ? 'ok' : now < one * 0.98 ? 'warn' : '' },
      { label: 'Beste Teilpulszahl', value: String(opt), tone: 'accent' },
      { label: 'Volumen pro Energie (vom Maximum)', value: `${num(now * 100, 3)} %` },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, count.el, total.el, out.el),
    note('Reine Rechnung mit dem logarithmischen Gesetz. Im echten Burst kommt dazu, was zwischen den Teilpulsen passiert: Restwärme, Abschirmung durch die Wolke, veränderte Schwelle. Deshalb liegen Messwerte darüber oder darunter.'),
  );
}
