// Yield of a substrate with many vias: one bad via is enough to lose the part, Y = (1 - q)^N.
import { h } from '../ui/dom.js';
import { num, sci } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Eine schlechte Via genügt', kurz: 'Warum ein Fehler pro Million schon weh tut' };
export const formel = ['Y=(1-q)^{N}\\approx e^{-Nq}'];
export const aufgaben = [
  'Stelle 50 000 Vias und $q=10^{-6}$ ein: Wie viele von 100 Substraten sind gut? (Etwa 95.)',
  'Verdopple die Zahl der Vias: Was musst du mit $q$ machen, damit die Ausbeute gleich bleibt? (Halbieren, nur das Produkt $N\\,q$ zählt.)',
  'Bei welchem $N\\,q$ geht jedes zweite Substrat verloren? (Bei $\\ln 2\\approx0{,}69$ fehlerhaften Vias pro Substrat.)',
];

/** Share of good parts with n independent vias, each bad with probability q. */
export const yieldOf = (n, q) => Math.exp(n * Math.log1p(-q));
/** Largest failure rate per via that still gives the yield y. */
export const allowed = (n, y) => -Math.expm1(Math.log(y) / n);

const LUCK = Array.from({ length: 100 }, (_, i) => (i * 0.6180339887 + 0.0137) % 1); // evenly spread "luck" of each substrate

export function mount(root) {
  let N = 50000;
  let q = 1e-6;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.6,
    draw(ctx, W, H, pal) {
      const Y = yieldOf(N, q);
      const good = LUCK.filter((u) => u < Y).length;
      const cols = 20;
      const s = (W - 28) / cols;
      const y0 = 34;
      const sh = (H - y0 - 14) / 5;
      LUCK.forEach((u, i) => {
        const x = 14 + (i % cols) * s;
        const y = y0 + Math.floor(i / cols) * sh;
        const ok = u < Y;
        const w = s - 3;
        const hh = sh - 6;
        ctx.fillStyle = ok ? alpha(pal.accent, 0.28) : alpha(pal.laser, 0.9);
        ctx.beginPath();
        ctx.roundRect(x, y, w, hh, 2.5);
        ctx.fill();
        if (ok) {
          ctx.fillStyle = alpha(pal.accent, 0.75);
          for (let a = 0; a < 3; a += 1) for (let b = 0; b < 4; b += 1) ctx.fillRect(x + w * (0.22 + 0.24 * a), y + hh * (0.17 + 0.2 * b), 1.5, 1.5);
        } else {
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + w * 0.28, y + hh / 2 - w * 0.22);
          ctx.lineTo(x + w * 0.72, y + hh / 2 + w * 0.22);
          ctx.moveTo(x + w * 0.72, y + hh / 2 - w * 0.22);
          ctx.lineTo(x + w * 0.28, y + hh / 2 + w * 0.22);
          ctx.stroke();
        }
      });
      label(ctx, t('{n} von 100 Substraten sind gut', { n: good }), 14, 22, { color: pal.text, size: 13, bold: true });
    },
  });
  view.canvas.setAttribute('aria-label', t('100 Substrate als Felder; fehlerhafte sind durchgekreuzt'));

  let plot = null;
  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.5,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 58, h: H - 62 }, { xmin: 1e-9, xmax: 1e-3, ymin: 0, ymax: 105, xlog: true });
      plot = p;
      p.axes({ xlabel: 'Fehlerrate q pro Via', ylabel: 'Ausbeute in %', yticks: [0, 50, 100] });
      p.curve((v) => 100 * yieldOf(N, v), { color: pal.accent, fill: alpha(pal.accent, 0.16) });
      p.curve((v) => 100 * yieldOf(N, v), { color: pal.accent, width: 3 });
      p.vline(allowed(N, 0.99), { color: pal.ok, label: '99 %', labelBelow: true });
      p.dot(q, 100 * yieldOf(N, q), { color: pal.laser, r: 7 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Ausbeute über der Fehlerrate pro Via, x-Achse logarithmisch'));
  scrub(pView.canvas, (px) => {
    if (!plot) return;
    q = Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(2));
    ctrls[1].set(q);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Vias pro Substrat N', min: 100, max: 1e6, value: N, log: true, onInput: (v) => { N = Math.round(v); update(); } }),
    control({ label: 'Fehlerrate q pro Via', min: 1e-9, max: 1e-3, value: q, log: true, fmt: (v) => sci(v, 2), onInput: (v) => { q = v; update(); } }),
  ];

  function update() {
    out.update([
      { label: 'Ausbeute Y', value: `${num(100 * yieldOf(N, q), 3)} %`, tone: 'accent' },
      { label: 'Fehlerhafte Vias pro Substrat', value: num(N * q, 2) },
      { label: 'Erlaubtes q für 99 %', value: sci(allowed(N, 0.99), 2) },
      { label: 'Ein Fehler auf … Vias', value: num(1 / q, 2) },
    ]);
    view.redraw();
    pView.redraw();
  }
  update();

  root.append(
    group(box, ...ctrls.map((c) => c.el), pBox, out.el),
    note('Annahme: Jede Via fällt unabhängig von den anderen aus. In der Fertigung häufen sich Fehler oft an einer Stelle, dann ist die Ausbeute bei gleichem q etwas höher.'),
  );
}
