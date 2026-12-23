// Heat accumulation of a pulse train on one spot. Every pulse leaves the same residual heat in a thin surface layer;
// heat conduction spreads it until the next pulse arrives. Superposition of instantaneous Gaussian surface sources on a
// half-space (analytic solution of the heat equation, constant properties; approach as in Weber et al. 2014).
// In reduced units only s = 8 D t / w0² counts, so the picture depends on the ratio f·w0²/D alone.
import { h } from '../ui/dom.js';
import { num, si, sci } from '../core/format.js';
import { canvasView, animate, control, readouts, group, note, heatmap, ramp, label, dimension, niceMax, reducedMotion, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Wärmeakkumulation im Pulszug', kurz: 'Kühlt die Stelle ab, bevor der nächste Puls kommt?' };
export const formel = ['\\sqrt{D/f}\\lesssim w_0\\quad\\Leftrightarrow\\quad f\\gtrsim\\frac{D}{w_0^2}'];
export const aufgaben = [
  'Stelle $f$ so ein, dass $f/f_\\mathrm{krit}$ unter 1 liegt: Was sieht der nächste Puls von der Wärme des vorigen? (Fast nichts.)',
  'Erhöhe $f$ um den Faktor 100: Wie verändert sich die Grundtemperatur von Puls zu Puls? (Sie steigt, erst schnell, dann immer langsamer.)',
  'Halbiere $w_0$ und vervierfache $f$: Warum bleibt das Bild gleich? (Nur $f\\,w_0^2/D$ zählt.)',
];

const DEPTH = 0.1; // depth of the heated layer in units of w0 (freely chosen)
const PULSES = 40;
const TAIL = 10; // pulse periods of cooling shown after the last pulse
const SPEED = 5; // pulses per second in the animation

/** Temperature rise at (x, z) [units of w0] a reduced time s after one pulse, in units of its own jump at the surface. */
export const kernel = (x, z, s) => {
  const lat = 1 + s;
  const ax = DEPTH * DEPTH + s / 2;
  return (Math.exp((-2 * x * x) / lat) / lat) * (DEPTH / Math.sqrt(ax)) * Math.exp((-z * z) / ax);
};

/** Surface temperature on the axis just before pulse n+1. */
export function baseAfter(n, sf) {
  let sum = 0;
  for (let i = 1; i <= n; i += 1) sum += kernel(0, 0, i * sf);
  return sum;
}

export function mount(root) {
  let f = 1000; // kHz
  let w0 = 15; // µm
  let D = 1e-5; // m²/s
  let phase = 0; // time in pulse periods
  let curve = [];
  let ymax = 2;

  const fcrit = () => D / (w0 * 1e-6) ** 2; // Hz
  const ratio = () => (f * 1e3) / fcrit();
  const sf = () => 8 / ratio(); // reduced time between two pulses

  /** Surface temperature at time p (pulse periods); pulses hit at p = 0, 1, 2 ... */
  function surface(p) {
    const s1 = sf();
    let sum = 0;
    for (let i = 0; i < PULSES && i <= p; i += 1) sum += kernel(0, 0, (p - i) * s1);
    return sum;
  }

  const map = heatmap(72, 34);
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.84,
    draw(ctx, W, H, pal) {
      const mapH = Math.round(H * 0.44);
      const top = 26; // air above the workpiece
      const bodyH = mapH - top;
      const s1 = sf();
      const p = phase;
      /* cross-section */
      const X0 = 4; // half width in w0
      const Zmax = (bodyH / W) * 2 * X0;
      const active = [];
      for (let i = 0; i < PULSES && i <= p; i += 1) active.push((p - i) * s1);
      const lateral = active.map((s) => Array.from({ length: map.cols }, (_, c) => kernel(((c + 0.5) / map.cols) * 2 * X0 - X0, 0, s)));
      const axial = active.map((s) => {
        const ax = DEPTH * DEPTH + s / 2;
        return Array.from({ length: map.rows }, (_, r) => Math.exp(-((((r + 0.5) / map.rows) * Zmax) ** 2) / ax));
      });
      const col = ramp(pal);
      map.paint(ctx, { x: 0, y: top, w: W, h: bodyH }, col, (c, r) => {
        let sum = 0;
        for (let i = 0; i < active.length; i += 1) sum += lateral[i][c] * axial[i][r];
        return Math.sqrt(sum / 3); // square root: weak heat stays visible
      });
      ctx.strokeStyle = pal.soft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.lineTo(W, top);
      ctx.stroke();
      const pxw = W / (2 * X0); // px per w0
      const frac = p - Math.floor(p);
      if (p < PULSES && frac < 0.22) {
        const a = 1 - frac / 0.22;
        const g = ctx.createLinearGradient(W / 2 - pxw, 0, W / 2 + pxw, 0);
        g.addColorStop(0, alpha(pal.laser, 0));
        g.addColorStop(0.5, alpha(pal.laser, 0.9 * a));
        g.addColorStop(1, alpha(pal.laser, 0));
        ctx.fillStyle = g;
        ctx.fillRect(W / 2 - pxw, 0, 2 * pxw, top + 2);
      }
      label(ctx, t('Querschnitt'), 8, 17, { color: pal.muted, size: 11.5, bold: true });
      label(ctx, p < PULSES ? t('Puls {n}', { n: Math.min(PULSES, Math.floor(p) + 1) }) : t('Laser aus: Abkühlen'), W - 8, 17, { color: pal.text, size: 11.5, bold: true, align: 'right' });
      dimension(ctx, W / 2 - pxw, W / 2 + pxw, top - 5, '2w₀', { color: pal.muted, size: 10.5, below: false });

      /* surface temperature over time */
      const plot = new Plot(ctx, pal, { x: 40, y: mapH + 28, w: W - 52, h: H - mapH - 66 }, { xmin: 0, xmax: PULSES + TAIL, ymin: 0, ymax });
      plot.axes({ xlabel: 'Zeit in Pulsabständen 1/f', ylabel: 'Temperaturanstieg in der Strahlmitte (relativ)', yfmt: (v) => num(v, 2), xticks: [0, 10, 20, 30, 40, 50] });
      const trace = (until, color, width) => plot.clip(() => {
        ctx.beginPath();
        let first = true;
        for (const q of curve) {
          if (q[0] > until) break;
          ctx[first ? 'moveTo' : 'lineTo'](plot.X(q[0]), plot.Y(q[1]));
          first = false;
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.stroke();
      });
      trace(Infinity, alpha(pal.laser, 0.28), 1.5);
      trace(p, pal.laser, 2);
      // base temperature: value just before the next pulse
      plot.clip(() => {
        ctx.beginPath();
        base.forEach((b, n) => ctx[n ? 'lineTo' : 'moveTo'](plot.X(n + 1), plot.Y(b)));
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
      });
      label(ctx, t('Grundtemperatur'), plot.X(PULSES) - 2, plot.Y(base[PULSES - 1]) + (base[PULSES - 1] < ymax * 0.25 ? -8 : 16), { color: pal.accent, bold: true, size: 11.5, align: 'right', halo: pal.surface2 });
      plot.dot(Math.min(p, PULSES + TAIL), surface(p), { color: pal.laser, r: 4.5 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Querschnitt des Werkstücks mit Temperaturverteilung und darunter der Temperaturverlauf an der Oberfläche während eines Pulszugs'));

  let base = [];
  const out = readouts();
  const verdict = h('p', { class: 'sim-verdict', 'aria-live': 'polite' });
  const ctrls = [
    control({ label: 'Repetitionsrate f', unit: 'kHz', min: 1, max: 100000, value: f, log: true, fmt: (v) => si(v * 1e3, 'Hz'), onInput: (v) => { f = v; update(); } }),
    control({ label: 'Strahlradius w₀', unit: 'µm', min: 3, max: 50, value: w0, log: true, onInput: (v) => { w0 = v; update(); } }),
    control({ label: 'Temperaturleitfähigkeit D (frei gewählt)', unit: 'm²/s', min: 5e-8, max: 2e-4, value: D, log: true, fmt: (v) => `${sci(v, 2)} m²/s`, onInput: (v) => { D = v; update(); } }),
  ];

  function update() {
    const s1 = sf();
    base = Array.from({ length: PULSES }, (_, n) => baseAfter(n + 1, s1));
    curve = [];
    const fine = [0, 0.004, 0.01, 0.02, 0.04, 0.07, 0.11, 0.17, 0.25, 0.37, 0.55, 0.78, 0.999];
    for (let n = 0; n < PULSES + TAIL; n += 1) for (const q of fine) curve.push([n + q, surface(n + q)]);
    ymax = Math.max(1.5, niceMax(1.08 * Math.max(...curve.map((q) => q[1]))));
    const r = ratio();
    out.update([
      { label: 'Grenze f_krit ≈ D/w₀²', value: si(fcrit(), 'Hz') },
      { label: 'f / f_krit', value: num(r, 3), tone: r < 1 ? 'ok' : 'warn' },
      { label: 'Rest vor dem nächsten Puls', value: `${num(100 * kernel(0, 0, s1), 2)} %` },
      { label: 'Grundtemperatur nach 40 Pulsen', value: t('{x} × Einzelpuls', { x: num(base[PULSES - 1], 2) }), tone: 'accent' },
    ]);
    verdict.textContent =
      r < 1
        ? t('Zwischen zwei Pulsen kühlt die Stelle praktisch vollständig ab. Jeder Puls trifft auf kaltes Material.')
        : r < 10
          ? t('Übergang: Es bleibt etwas Restwärme liegen, die Grundtemperatur steigt aber kaum.')
          : t('Die Wärme staut sich: Jeder Puls trifft auf wärmeres Material. Schmelze und Wärmeeinflusszone werden wahrscheinlich.');
    if (reducedMotion()) phase = PULSES - 0.6;
    view.redraw();
  }
  update();
  animate(view.canvas, (dt) => {
    phase += dt * SPEED * (phase > PULSES ? 2 : 1);
    if (phase > PULSES + TAIL) phase = 0;
    view.redraw();
  });

  root.append(
    group(box, ...ctrls.map((c) => c.el), out.el, verdict),
    note('Modell: Jeder Puls lässt dieselbe Restwärme in einer dünnen Schicht zurück (Tiefe w₀/10, frei gewählt), die Stoffwerte sind konstant, der Strahl steht still. f_krit ist eine Größenordnung, keine scharfe Grenze. Beim Scannen verteilt sich die Wärme auf neue Stellen.'),
  );
}
