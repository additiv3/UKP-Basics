// Two bonded materials, one temperature: with free solder balls the mismatch shears the balls, with a stiff bond the
// stack bends (Timoshenko's bimetal formula, 1925). Elastic, uniform temperature, freely chosen values.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, label, clamp, tween, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Zwei Werkstoffe, eine Temperatur', kurz: 'Unterschiedliche Ausdehnung schert die Lötkugeln oder biegt das Package' };
export const formel = ['\\gamma=\\frac{\\Delta\\alpha\\,\\Delta T\\,L_\\mathrm{DNP}}{h}\\,,\\qquad \\delta=\\frac{\\kappa L^2}{8}'];
export const aufgaben = [
  'Lötkugeln frei: Welche Kugel wird am stärksten geschert, und warum? (Die äußerste. Sie ist am weitesten vom neutralen Punkt in der Mitte entfernt.)',
  'Wechsle zu „fest verklebt": Wie ändert sich der Verzug, wenn du die Kantenlänge verdoppelst? (Er vervierfacht sich, denn $\\delta\\propto L^2$.)',
  'Senke $\\Delta\\alpha$ von 14 auf 2 ppm/K: Was bringt ein Glaskern, der zum Silizium passt? (Scherung und Verzug sinken im selben Verhältnis, hier auf ein Siebtel.)',
];

/** Shear angle of a ball at the distance x from the neutral point (x and height in the same unit). */
export const shear = (da, dT, x, height) => (da * dT * x) / height;

/**
 * Curvature in 1/m of two bonded layers, thickness h1 and h2 in m, ratio of the moduli n = E1/E2 (Timoshenko 1925).
 * Positive when layer 2 shrinks more on cooling: the edges of the stack bend towards layer 2.
 */
export function curvature(da, cooling, h1, h2, n) {
  const m = h1 / h2;
  return (6 * da * cooling * (1 + m) ** 2) / ((h1 + h2) * (3 * (1 + m) ** 2 + (1 + m * n) * (m * m + 1 / (m * n))));
}

const RATIO = 6; // stiffness chip/substrate, freely chosen
const BALL = 50e-6; // m, height of the balls under the chip

export function mount(root) {
  let mode = 'frei';
  let cool = 100; // K below the stress-free temperature
  let da = 14; // ppm/K
  let edge = 20; // mm
  let chip = 300; // µm
  let sub = 800; // µm
  let play = 1; // factor on the temperature while the cycle runs
  let cancel = null;

  const kappa = () => curvature(da * 1e-6, cool * play, chip * 1e-6, sub * 1e-6, RATIO);
  const bow = () => (kappa() * (edge * 1e-3) ** 2) / 8; // m

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.6,
    draw(ctx, W, H, pal) {
      const cx = W / 2;
      const half = W / 2 - 34;
      const tone = (v) => `color-mix(in srgb, ${pal.laser} ${Math.round(100 * clamp(v, 0, 1))}%, ${pal.ok})`;
      if (mode === 'frei') {
        const yc = H * 0.3; // underside of the chip
        const hb = H * 0.26;
        const gEnd = shear(da * 1e-6, cool * play, edge / 2000, BALL);
        const n = 9;
        // chip and substrate; the substrate shrinks more
        ctx.fillStyle = alpha(pal.accent, 0.5);
        ctx.fillRect(cx - half - 12, yc - 22, 2 * half + 24, 22);
        const dx = gEnd * hb;
        ctx.fillStyle = alpha(pal.ok, 0.45);
        ctx.fillRect(cx - half - 24 + dx, yc + hb, 2 * (half + 24 - dx), 30);
        label(ctx, t('Chip'), cx - half - 4, yc - 7, { color: pal.text, size: 12, bold: true });
        label(ctx, t('Substrat'), cx, yc + hb + 19, { color: pal.text, size: 12, bold: true, align: 'center' });
        ctx.strokeStyle = pal.muted;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, 26);
        ctx.lineTo(cx, yc + hb);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, t('neutraler Punkt'), cx, 18, { color: pal.muted, size: 11.5, weight: 600, align: 'center' });
        for (let i = 0; i < n; i += 1) {
          const u = (i / (n - 1)) * 2 - 1;
          const g = gEnd * u;
          const x = cx + u * half;
          const r = Math.min(12, half / n / 1.1);
          ctx.beginPath();
          for (let s = 0; s <= 1.001; s += 0.1) ctx[s ? 'lineTo' : 'moveTo'](x - r * (0.72 + 0.28 * Math.sin(Math.PI * s)) - g * hb * s, yc + hb * s);
          for (let s = 1; s >= -0.001; s -= 0.1) ctx.lineTo(x + r * (0.72 + 0.28 * Math.sin(Math.PI * s)) - g * hb * s, yc + hb * s);
          ctx.closePath();
          ctx.fillStyle = tone(Math.abs(g) / 0.3);
          ctx.fill();
        }
        label(ctx, `γ = ${num(Math.abs(gEnd), 2)}`, W - 12, H - 12, { color: pal.text, size: 13, bold: true, align: 'right' });
        label(ctx, t('Scherung maßstäblich'), 12, H - 12, { color: pal.muted, size: 11.5 });
        return;
      }
      // bonded: draw the stack bent; the factor depends on the geometry only, so the slider for the temperature stays honest
      const scale = (2 * half) / (edge * 1e-3); // px per m
      const worst = (Math.abs(curvature(20e-6, 250, chip * 1e-6, sub * 1e-6, RATIO)) * (edge * 1e-3) ** 2) / 8;
      const zoom = [1, 2, 5, 10, 20, 50, 100, 200].filter((z) => worst * scale * z < H * 0.5).pop() ?? 1;
      const d = bow() * scale * zoom; // px, positive: edges down
      const base = H - 40;
      const hs = clamp((sub / 1000) * 34, 12, 46);
      const hc = clamp((chip / 1000) * 34, 5, 24);
      const ball = 7;
      const drop = (u) => d * u * u;
      const lowest = Math.max(0, d); // the part of the package that touches the board
      const yS = (u) => base - 2 * ball - lowest + drop(u); // underside of the substrate
      const strip = (off, thick, color, w) => {
        ctx.beginPath();
        for (let i = -20; i <= 20; i += 1) ctx[i > -20 ? 'lineTo' : 'moveTo'](cx + (i / 20) * half * w, yS((i / 20) * w) - off);
        for (let i = 20; i >= -20; i -= 1) ctx.lineTo(cx + (i / 20) * half * w, yS((i / 20) * w) - off - thick);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      strip(0, hs, alpha(pal.ok, 0.5), 1);
      strip(hs, hc, alpha(pal.accent, 0.75), 1);
      ctx.fillStyle = alpha(pal.muted, 0.4);
      ctx.fillRect(12, base, W - 24, 14);
      label(ctx, t('Leiterplatte'), 18, base + 11, { color: pal.text, size: 11.5, weight: 600 });
      label(ctx, t('Chip'), cx, yS(0) - hs - hc - 7, { color: pal.accent, size: 12, bold: true, align: 'center' });
      label(ctx, t('Substrat'), cx, yS(0) - hs / 2 + 4, { color: pal.text, size: 12, bold: true, align: 'center' });
      for (let i = 0; i < 11; i += 1) {
        const u = (i / 10) * 2 - 1;
        const y = yS(u) + ball;
        const gap = base - (y + ball);
        ctx.beginPath();
        ctx.arc(cx + u * half * 0.96, y, ball, 0, 2 * Math.PI);
        ctx.fillStyle = gap > 1.5 ? pal.laser : pal.ok;
        ctx.fill();
      }
      label(ctx, `δ = ${num(Math.abs(bow()) * 1e6, 3)} µm`, W - 12, 20, { color: pal.text, size: 13, bold: true, align: 'right' });
      label(ctx, t('Biegung {z}-fach überhöht', { z: zoom }), 12, 20, { color: pal.muted, size: 11.5 });
      label(ctx, t('orange: Kugel liegt nicht auf'), W - 12, H - 8, { color: pal.text, size: 11.5, weight: 600, align: 'right' });
    },
  });
  view.canvas.setAttribute('aria-label', t('Querschnitt aus Chip und Substrat: je nach Auswahl gescherte Lötkugeln oder ein gebogenes Package auf der Leiterplatte'));

  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.46,
    draw(ctx, W, H, pal) {
      const free = mode === 'frei';
      const f = (L) => (free ? 100 * shear(da * 1e-6, cool, L / 2000, BALL) : (Math.abs(curvature(da * 1e-6, cool, chip * 1e-6, sub * 1e-6, RATIO)) * (L * 1e-3) ** 2 * 1e6) / 8);
      const top = Math.max(free ? 10 : 20, f(60) * 1.05);
      const p = new Plot(ctx, pal, { x: 46, y: 24, w: W - 60, h: H - 62 }, { xmin: 0, xmax: 60, ymin: 0, ymax: top });
      p.axes({ xlabel: 'Kantenlänge L in mm', ylabel: free ? 'Scherung der äußersten Kugel in %' : 'Verzug δ in µm' });
      p.curve(f, { color: pal.laser, width: 3 });
      p.dot(edge, f(edge), { color: pal.accent, r: 6.5 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Scherung oder Verzug über der Kantenlänge'));

  const run = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    cancel?.();
    cancel = tween(5200, (u) => {
      play = (1 + Math.cos(u * 6 * Math.PI)) / 2; // three cycles, ends where it started
      view.redraw();
    });
  } }, t('Drei Temperaturwechsel abspielen'));

  const out = readouts();
  const ctrls = {
    cool: control({ label: 'Abkühlung ΔT', unit: 'K', min: 0, max: 250, value: cool, step: 5, onInput: (v) => { cool = v; update(); } }),
    da: control({ label: 'Unterschied Δα (frei gewählt)', unit: 'ppm/K', min: 0, max: 20, value: da, step: 0.5, onInput: (v) => { da = v; update(); } }),
    edge: control({ label: 'Kantenlänge L', unit: 'mm', min: 2, max: 60, value: edge, step: 1, onInput: (v) => { edge = v; update(); } }),
    chip: control({ label: 'Dicke des Chips', unit: 'µm', min: 50, max: 800, value: chip, step: 10, onInput: (v) => { chip = v; update(); } }),
    sub: control({ label: 'Dicke des Substrats', unit: 'µm', min: 200, max: 2000, value: sub, step: 20, onInput: (v) => { sub = v; update(); } }),
  };
  const pick = segmented([{ id: 'frei', label: 'Lötkugeln frei' }, { id: 'fest', label: 'fest verklebt' }], mode, (id) => { mode = id; update(); });

  function update() {
    const free = mode === 'frei';
    ctrls.chip.el.hidden = free;
    ctrls.sub.el.hidden = free;
    const g = shear(da * 1e-6, cool, edge / 2000, BALL);
    const k = curvature(da * 1e-6, cool, chip * 1e-6, sub * 1e-6, RATIO);
    out.update([
      { label: 'Freie Längendifferenz Δα·ΔT·L', value: `${num(da * 1e-3 * cool * edge, 3)} µm` },
      free
        ? { label: 'Scherung der äußersten Kugel γ', value: `${num(100 * g, 3)} %`, tone: g > 0.05 ? 'warn' : 'ok' }
        : { label: 'Verzug δ', value: `${num((k * (edge * 1e-3) ** 2 * 1e6) / 8, 3)} µm`, tone: 'accent' },
      ...(free ? [] : [{ label: 'Biegeradius 1/κ', value: k ? `${num(1 / k, 3)} m` : '∞' }]),
    ]);
    view.redraw();
    pView.redraw();
  }
  update();

  root.append(
    group(box, pick, run, ctrls.cool.el, ctrls.da.el, ctrls.edge.el, ctrls.chip.el, ctrls.sub.el, pBox, out.el),
    note('Abgekühlt wird von der spannungsfreien Temperatur aus, das Substrat schrumpft stärker als der Chip. Lötkugeln 50 µm hoch, Chip 6-mal so steif wie das Substrat (frei gewählt). Biegung nach der Bimetall-Formel von Timoshenko (1925), rein elastisch. Echte Packages liegen zwischen beiden Fällen.'),
  );
}
