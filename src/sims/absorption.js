// Linear against n-photon absorption in one picture: the same beam enters the material, the left half absorbs linearly,
// the right half needs n photons at once. dI/dz = -I/δ (linear) and dI/dz = -β I^n (n photons), with a = β I0^(n-1) δ.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, group, note, heatmap, ramp, label, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Linear vs. nichtlinear absorbieren', kurz: 'Warum nichtlineare Absorption den Fokus „schärft"' };
export const formel = [
  '\\frac{\\mathrm{d}I}{\\mathrm{d}z}=-\\frac{I}{\\delta}\\quad\\text{(linear)},\\qquad \\frac{\\mathrm{d}I}{\\mathrm{d}z}=-\\beta\\,I^{\\,n}',
  'w_\\mathrm{eff}=\\frac{w_0}{\\sqrt{n}}',
];
export const aufgaben = [
  'Erhöhe $n$ von 2 auf 8: Wie verändert sich der Bereich, der Energie aufnimmt? (Er zieht sich auf die Strahlmitte zusammen, $w_\\mathrm{eff}=w_0/\\sqrt n$.)',
  'Erhöhe die nichtlineare Stärke $a$: Wo landet die Energie bei hoher Intensität, an der Oberfläche oder tiefer? (An der Oberfläche. Mit der Intensität sinkt auch die Absorption, deshalb bleibt ein langer schwacher Ausläufer.)',
  'Warum lassen sich so Strukturen kleiner als der Fokus erzeugen? (Am Rand des Strahls reicht die Intensität nicht für $n$ Photonen gleichzeitig, dort passiert fast nichts.)',
];

const RMAX = 1.7; // in w0
const ZMAX = 3; // in δ

/** Intensity of the n-photon case at depth z for the surface value I (units of I0, z in δ). */
export const depthProfile = (I, z, n, a) => I / (1 + (n - 1) * a * I ** (n - 1) * z) ** (1 / (n - 1));

export function mount(root) {
  let a = 1;
  let n = 3;

  const beam = (r) => Math.exp(-2 * r * r);
  const map = heatmap(120, 48);
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.92,
    draw(ctx, W, H, pal) {
      const x = 16;
      const w = W - 32;
      const top = new Plot(ctx, pal, { x, y: 26, w, h: H * 0.27 }, { xmin: -RMAX, xmax: RMAX, ymin: 0, ymax: 1.08 });
      const yS = top.y + top.h;
      const body = new Plot(ctx, pal, { x, y: yS, w, h: H - yS - 26 }, { xmin: -RMAX, xmax: RMAX, ymin: ZMAX, ymax: 0 });
      map.paint(ctx, body, ramp(pal), (i, j) => {
        const r = ((i + 0.5) / map.cols) * 2 * RMAX - RMAX;
        const z = ((j + 0.5) / map.rows) * ZMAX;
        return (r < 0 ? beam(r) * Math.exp(-z) : depthProfile(beam(r), z, n, a) ** n) ** 0.7; // each half relative to its own maximum
      });
      top.curve(beam, { color: pal.accent, fill: alpha(pal.accent, 0.16) });
      top.curve(beam, { color: pal.accent, width: 2.4 });
      top.curve((r) => (r < 0 ? NaN : beam(r) ** n), { color: pal.laser, width: 3 });
      top.curve((r) => (r > 0 ? NaN : beam(r)), { color: pal.laser, width: 3 });
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, yS);
      ctx.lineTo(x + w, yS);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([4, 4]);
      const mark = (r, color, y0) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(top.X(r), y0);
        ctx.lineTo(top.X(r), body.y + body.h);
        ctx.stroke();
      };
      mark(-1, pal.accent, top.Y(0.5));
      mark(1, pal.accent, top.Y(0.5));
      mark(0, pal.muted, 22);
      const we = 1 / Math.sqrt(n);
      mark(we, pal.violet, top.Y(0.5));
      ctx.restore();
      const halo = pal.surface2;
      label(ctx, 'w₀', top.X(-1), top.Y(0.5) - 4, { color: pal.accent, bold: true, size: 12, align: 'center', halo });
      label(ctx, 'w₀', top.X(1), top.Y(0.5) - 4, { color: pal.accent, bold: true, size: 12, align: 'center', halo });
      label(ctx, 'w_eff', top.X(we) + (we > 0.6 ? -4 : 4), top.Y(0.72), { color: pal.violet, bold: true, size: 12, align: we > 0.6 ? 'right' : 'left', halo });
      label(ctx, t('linear'), x + 2, 17, { color: pal.text, bold: true, size: 13 });
      label(ctx, t('{n} Photonen gleichzeitig', { n }), x + w - 2, 17, { color: pal.text, bold: true, size: 13, align: 'right' });
      label(ctx, t('blau: Strahl, orange: Absorption'), W / 2, H - 8, { color: pal.muted, size: 11.5, weight: 600, align: 'center' });
      label(ctx, t('Material'), x + 6, body.y + body.h - 7, { color: pal.text, size: 11.5, weight: 600, halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Strahl trifft auf Material: links lineare Absorption über die ganze Strahlbreite, rechts Mehrphotonenabsorption nur in der Mitte'));

  const depthBox = h('div', { class: 'sim-canvas-box' });
  const depth = canvasView(depthBox, {
    aspect: 0.5,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 56, h: H - 62 }, { xmin: 0, xmax: 5, ymin: 0, ymax: 1.05 });
      p.axes({ xlabel: 'Tiefe z / δ', ylabel: 'Intensität in der Strahlmitte I(z)/I₀', yticks: [0, 0.5, 1], yfmt: (v) => num(v, 2), xfmt: (v) => num(v, 2) });
      p.curve((z) => Math.exp(-z), { color: pal.accent, width: 2.8 });
      p.curve((z) => depthProfile(1, z, n, a), { color: pal.laser, width: 2.8 });
      const key = (i, txt, color) => {
        const y = p.y + 14 + i * 17;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x + p.w - 128, y - 4);
        ctx.lineTo(p.x + p.w - 110, y - 4);
        ctx.stroke();
        label(ctx, txt, p.x + p.w - 104, y, { color: pal.text, size: 12, weight: 600, halo: pal.surface2 });
      };
      key(0, t('linear'), pal.accent);
      key(1, t('{n} Photonen', { n }), pal.laser);
    },
  });
  depth.canvas.setAttribute('aria-label', t('Intensität über der Tiefe: exponentieller Abfall bei linearer Absorption, langer Ausläufer bei Mehrphotonenabsorption'));

  const out = readouts();
  const ctrls = [
    control({ label: 'Zahl der Photonen n', min: 2, max: 8, value: n, step: 1, onInput: (v) => { n = Math.round(v); update(); } }),
    control({ label: 'Nichtlineare Stärke a = β·I₀ⁿ⁻¹·δ', min: 0.3, max: 30, value: a, log: true, onInput: (v) => { a = v; update(); } }),
  ];

  function update() {
    out.update([
      { label: 'Effektiver Radius w_eff = w₀/√n', value: `${num(1 / Math.sqrt(n), 3)} · w₀`, tone: 'accent' },
      { label: 'Absorption bei r = w₀/2 (Mitte = 100 %)', value: `${num(100 * Math.exp(-0.5 * n), 3)} %` },
      { label: 'Intensität bei z = δ (nichtlinear)', value: `${num(100 * depthProfile(1, 1, n, a), 3)} %` },
      { label: 'Intensität bei z = δ (linear)', value: `${num(100 * Math.exp(-1), 3)} %` },
    ]);
    view.redraw();
    depth.redraw();
  }
  update();

  root.append(
    group(box, ...ctrls.map((c) => c.el), depthBox, out.el),
    note('Beide Hälften sind auf ihren eigenen Höchstwert bezogen. Vereinfachte Modelle ohne Abschirmung durch das Plasma und ohne Selbstfokussierung. Der Krater ist damit nicht automatisch √n-mal schmaler: Seine Breite legt die Schwelle fest.'),
  );
}
