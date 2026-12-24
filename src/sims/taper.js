// Percussion drilling pulse by pulse: why holes get conical, for a Gaussian beam and a flat top of the same energy.
// On a tilted wall the same light covers more area (factor cos θ). Removal stops where the local fluence times cos θ reaches the threshold.
// Lengths in units of w0. Fluences relative to the threshold: a Gaussian peaks at 2F, so its centre sees F/F_th, a flat top only half of it.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, segmented, readouts, group, note, label, dimension, tween, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = [
  'z_{N+1}(r)=z_N(r)+\\delta\\,\\ln\\frac{F(r)\\cos\\theta}{F_\\mathrm{th}},\\qquad \\tan\\theta=\\Big|\\frac{\\mathrm{d}z}{\\mathrm{d}r}\\Big|',
];
export const aufgaben = [
  'Bohre mit dem Gauß-Strahl bis zum Kupfer und schieße weiter: Was passiert mit dem Lochboden? (Er wird breiter, aber immer langsamer. An der steilen Wand liegt die Fluenz irgendwann nur noch an der Schwelle.)',
  'Wechsle bei gleicher Energie auf Top-Hat: Was gewinnst du, was verlierst du? (Die Wand wird steiler. Dafür ist die Fluenz in der Mitte nur halb so hoch, du brauchst also mehr Pulse bis zum Boden.)',
  'Erhöhe $F/F_\\mathrm{th}$: Was macht das mit Durchmesser und Wand? (Das Loch wird oben größer, die Wand steiler. Mehr Energie hilft gegen den Taper, kostet aber Maßhaltigkeit und Wärme.)',
];

const DR = 0.01;
const RMAX = 1.7;
const M = Math.round(RMAX / DR);

/** Local fluence relative to the threshold at the radius r (in w0). */
export const local = (shape, ratio, r) => (shape === 'gauss' ? ratio * Math.exp(-2 * r * r) : (ratio / 2) * Math.exp(-(r ** 14)));

/** Hole profiles after 0..n pulses: depth over the radius in units of w0. d: delta/w0, stop: depth of the layer that ends the hole. */
export function drill({ shape, ratio, d, n, stop }) {
  const phi = Array.from({ length: M + 1 }, (_, i) => local(shape, ratio, i * DR));
  let z = new Float64Array(M + 1);
  const all = [z];
  const sub = Math.max(1, Math.ceil(d / DR)); // small steps keep the wall stable
  for (let k = 0; k < n; k += 1) {
    z = z.slice();
    for (let q = 0; q < sub; q += 1) {
      for (let i = 0; i < M; i += 1) {
        const slope = Math.min(0, z[i + 1] - z[i]) / DR; // the wall is cut from the outside, upwind difference
        const gain = Math.log(phi[i]) - 0.5 * Math.log(1 + slope * slope);
        if (gain > 0) z[i] = Math.min(stop, z[i] + (d / sub) * gain);
      }
    }
    all.push(z);
  }
  return all;
}

/** Diameter at the top and at the bottom of a profile, in units of w0. */
export function diameters(z, stop) {
  const edge = (level) => {
    let i = 0;
    while (i < M && z[i] >= level) i += 1;
    if (i === 0) return 0;
    const [a, b] = [z[i - 1], z[i]];
    return 2 * DR * (i - 1 + (a > b ? (a - level) / (a - b) : 0));
  };
  return { top: edge(1e-3 * stop), bottom: edge(0.995 * stop) };
}

export function mount(root) {
  let shape = 'gauss';
  let ratio = 8;
  let w0 = 10; // µm
  let delta = 200; // nm
  let layer = 20; // µm, thickness above the copper
  let n = 120;
  let cancel = null;
  let holes = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.98,
    draw(ctx, W, H, pal) {
      const halo = pal.surface2;
      const cx = W / 2;
      const z = holes[n];
      const stop = layer / w0;
      const y0 = H * 0.36; // surface
      const yb = H - 34; // copper
      const s = Math.min((W / 2 - 14) / RMAX, (yb - y0) / stop); // px per w0, true to scale
      const X = (r) => cx + r * s;
      const Y = (q) => y0 + q * s;
      const bottom = Y(stop);

      /* beam profile with the threshold */
      const base = y0 - 16;
      const top = 22;
      const peak = local(shape, ratio, 0) * 1.12;
      const F = (v) => base - (v / peak) * (base - top);
      const curve = () => {
        for (let i = -M; i <= M; i += 2) ctx.lineTo(X(i * DR), F(local(shape, ratio, Math.abs(i * DR))));
      };
      ctx.beginPath();
      ctx.moveTo(X(-RMAX), base);
      curve();
      ctx.lineTo(X(RMAX), base);
      ctx.closePath();
      ctx.fillStyle = alpha(pal.laser, 0.22);
      ctx.fill();
      ctx.beginPath();
      curve();
      ctx.strokeStyle = pal.laser;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = pal.warm;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, F(1));
      ctx.lineTo(W - 8, F(1));
      ctx.stroke();
      ctx.restore();
      label(ctx, t('Fluenz im Strahl'), 8, 15, { color: pal.laser, bold: true, size: 11.5, halo });
      label(ctx, t('Schwelle'), W - 8, F(1) - 5, { color: pal.warm, bold: true, size: 11.5, align: 'right', halo });

      /* layer, hole, copper */
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let i = -M; i <= M; i += 1) ctx.lineTo(X(i * DR), Y(z[Math.abs(i)]));
      ctx.lineTo(W, y0);
      ctx.lineTo(W, bottom);
      ctx.lineTo(0, bottom);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = alpha(pal.warm, 0.75);
      ctx.fillRect(0, bottom, W, Math.max(12, H - bottom));
      label(ctx, t('Kupfer: Abtrag stoppt'), W / 2, Math.min(H - 6, bottom + 14), { color: pal.text, bold: true, size: 11, align: 'center', halo: undefined });

      // earlier profiles as rings
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = alpha(pal.text, 0.28);
      for (let k = 1; k < 6; k += 1) {
        const old = holes[Math.round((n * k) / 6)];
        ctx.beginPath();
        for (let i = -M; i <= M; i += 1) {
          const v = old[Math.abs(i)];
          if (v > 0) ctx.lineTo(X(i * DR), Y(v));
        }
        ctx.stroke();
      }
      ctx.restore();

      const d = diameters(z, stop);
      if (d.top > 0) dimension(ctx, X(-d.top / 2), X(d.top / 2), y0 - 7, '', { color: pal.text });
      if (d.bottom > 0.15) dimension(ctx, X(-d.bottom / 2), X(d.bottom / 2), bottom - 8, '', { color: pal.text });
    },
  });
  view.canvas.setAttribute('aria-label', t('Strahlprofil mit Schwelle, darunter das Loch im Schnitt mit den Zwischenständen'));

  const out = readouts();
  const pulseCtl = control({ label: 'Pulse', unit: '', min: 1, max: 400, value: n, step: 1, fmt: (v) => num(v, 3), onInput: (v) => { cancel?.(); n = Math.round(v); show(); } });
  const beam = segmented([{ id: 'gauss', label: 'Gauß-Strahl' }, { id: 'tophat', label: 'Top-Hat' }], shape, (id) => { shape = id; update(); });
  const ctrls = [
    control({ label: 'Mittelfluenz F / Schwelle F_th', unit: '', min: 2.2, max: 40, value: ratio, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { ratio = v; update(); } }),
    control({ label: 'Schichtdicke', unit: 'µm', min: 5, max: 60, value: layer, log: true, onInput: (v) => { layer = v; update(); } }),
    control({ label: 'Strahlradius w₀', unit: 'µm', min: 5, max: 30, value: w0, log: true, onInput: (v) => { w0 = v; update(); } }),
    control({ label: 'Eindringtiefe δ (frei gewählt)', unit: 'nm', min: 50, max: 1000, value: delta, log: true, onInput: (v) => { delta = v; update(); } }),
  ];
  const play = h('button', { type: 'button', class: 'btn btn-primary btn-slim', onClick: () => {
    const goal = Math.max(n, 40);
    cancel?.();
    cancel = tween(3000, (u) => {
      n = Math.max(1, Math.round(goal * u));
      pulseCtl.set(n);
      show();
    });
  } }, t('Bohren'));

  function show() {
    const stop = layer / w0;
    const d = diameters(holes[n], stop);
    const through = holes.findIndex((z) => z[0] >= 0.995 * stop);
    const wall = d.bottom > 0 ? (Math.atan((d.top - d.bottom) / 2 / stop) * 180) / Math.PI : NaN;
    out.update([
      { label: 'Durchmesser oben', value: si(d.top * w0 * 1e-6, 'm') },
      { label: 'Durchmesser unten', value: d.bottom > 0 ? si(d.bottom * w0 * 1e-6, 'm') : 'noch nicht am Boden' },
      { label: 'Konizität d_unten / d_oben', value: d.bottom > 0 ? `${num((d.bottom / d.top) * 100, 3)} %` : '–', tone: d.bottom / d.top > 0.7 ? 'ok' : 'warn' },
      { label: 'Wandwinkel zur Senkrechten', value: Number.isFinite(wall) ? `${num(wall, 3)}°` : '–' },
      { label: 'Pulse bis zum Boden', value: through > 0 ? String(through) : 'mehr als 400' },
      { label: 'Fluenz in der Mitte / Schwelle', value: num(local(shape, ratio, 0), 3) },
    ]);
    view.redraw();
  }
  function update() {
    holes = drill({ shape, ratio, d: (delta * 1e-3) / w0, n: 400, stop: layer / w0 });
    show();
  }
  update();

  root.append(
    group(box, beam, pulseCtl.el, h('div', { class: 'btn-row' }, play), ...ctrls.map((c) => c.el), out.el),
    note('Vereinfacht: keine Reflexion an der Wand, kein Defokus, keine Abschirmung durch die Wolke, keine Wärme. Beide Strahlen haben dieselbe Energie und denselben Radius.'),
  );
}
