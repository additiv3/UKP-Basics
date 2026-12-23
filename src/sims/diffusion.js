// Heat diffusion during the pulse against the optical penetration depth: temperature profile in the material (exact
// solution for a half-space without losses) and the length L_th = sqrt(D τ) over the pulse duration.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, group, note, ramp, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Wärmediffusion vs. Pulsdauer', kurz: 'Wann bleibt die Wärme im Absorptionsvolumen?' };
export const formel = 'L_\\mathrm{th}\\approx\\sqrt{D\\,\\tau},\\qquad \\tau^\\ast=\\frac{\\delta^2}{D}';
export const aufgaben = [
  'Verlängere den Puls von 300 fs auf 10 ns: Was passiert mit dem Temperaturprofil? (Die Wärme läuft tief ins Material, an der Oberfläche bleibt viel weniger davon übrig.)',
  'Mache die Eindringtiefe 10-mal kleiner: Wie verschiebt sich $\\tau^\\ast$? (Faktor 100 kürzer.)',
  'Erhöhe $D$ um den Faktor 100: Wie viel kürzer muss der Puls werden, damit die Wärme nicht weiter kommt als vorher? (Ebenfalls um den Faktor 100, denn $L_\\mathrm{th}$ hängt nur von $D\\,\\tau$ ab.)',
];

/** Complementary error function (Numerical Recipes erfcc, relative error below 1.2e-7). */
export function erfc(x) {
  const z = Math.abs(x);
  const u = 1 / (1 + 0.5 * z);
  const c = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  const r = u * Math.exp(-z * z + c.reduceRight((s, v) => v + u * s, 0));
  return x >= 0 ? r : 2 - r;
}

/**
 * Temperature at the depth z (in δ) after heat deposited as exp(-z) has spread over s = L_th/δ; 1 = surface before
 * diffusion. Half-space without heat loss at the surface.
 */
export function heatProfile(z, s) {
  if (s < 1e-3) return Math.exp(-z);
  if (s < 4) return 0.5 * Math.exp(s * s) * (Math.exp(-z) * erfc(s - z / (2 * s)) + Math.exp(z) * erfc(s + z / (2 * s)));
  const scaled = (x) => 1 / (Math.sqrt(Math.PI) * (x + 0.5 / (x + 1 / (x + 1.5 / (x + 2 / x)))));
  return 0.5 * Math.exp((-z * z) / (4 * s * s)) * (scaled(s - z / (2 * s)) + scaled(s + z / (2 * s)));
}

const DEPTH = 6; // depth shown in units of δ

export function mount(root) {
  let D = 0.1; // cm²/s
  let delta = 100; // nm
  let tau = 300; // fs

  const Lth = (tFs) => Math.sqrt(D * 1e-4 * tFs * 1e-15) * 1e9; // nm (D in m²/s)
  const limit = () => ((delta * 1e-9) ** 2 / (D * 1e-4)) * 1e15; // fs

  const bodyBox = h('div', { class: 'sim-canvas-box' });
  const body = canvasView(bodyBox, {
    aspect: 0.52,
    draw(ctx, W, H, pal) {
      const s = Lth(tau) / delta;
      const col = ramp(pal);
      const p = new Plot(ctx, pal, { x: 34, y: 30, w: W - 48, h: H - 68 }, { xmin: 0, xmax: DEPTH, ymin: 0, ymax: 1.05 });
      const n = 120;
      for (let i = 0; i < n; i += 1) {
        ctx.fillStyle = `rgb(${col(heatProfile(((i + 0.5) / n) * DEPTH, s) * 0.92).map(Math.round).join(',')})`;
        ctx.fillRect(p.x + (i / n) * p.w, p.y, p.w / n + 0.8, p.h);
      }
      p.axes({ xlabel: 'Tiefe z in Vielfachen von δ', xticks: [0, 1, 2, 3, 4, 5, 6], yticks: [] });
      p.curve((z) => Math.exp(-z), { color: pal.muted, width: 2, dash: [5, 4] });
      p.curve((z) => heatProfile(z, s), { color: pal.text, width: 3, steps: 240 });
      const halo = pal.surface2;
      label(ctx, t('Temperatur im Material am Ende des Pulses'), p.x, 18, { color: pal.text, bold: true, size: 12.5, maxWidth: p.w });
      ctx.fillStyle = pal.laser;
      for (let i = 0; i < 3; i += 1) {
        const y = p.y + p.h * (0.25 + 0.25 * i);
        ctx.fillRect(4, y - 1.2, 17, 2.4);
        ctx.beginPath();
        ctx.moveTo(p.x - 4, y);
        ctx.lineTo(p.x - 13, y - 5);
        ctx.lineTo(p.x - 13, y + 5);
        ctx.fill();
      }
      label(ctx, t('- - absorbiert'), p.x + p.w - 6, p.y + 16, { color: pal.muted, bold: true, size: 12, align: 'right', halo });
      label(ctx, t('nach dem Puls'), p.x + p.w - 6, p.y + 32, { color: pal.text, bold: true, size: 12, align: 'right', halo });
      if (s < DEPTH) {
        const y = p.y + p.h - 11;
        ctx.strokeStyle = pal.violet;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(p.X(0), y);
        ctx.lineTo(Math.max(p.X(0) + 2, p.X(s)), y);
        ctx.stroke();
        label(ctx, 'L_th', Math.max(p.X(0) + 2, p.X(s)) + 5, y + 4, { color: pal.violet, bold: true, size: 12.5, halo });
      }
    },
  });
  body.canvas.setAttribute('aria-label', t('Temperatur über der Tiefe am Ende des Pulses, farbig hinterlegt; gestrichelt das Profil direkt nach der Absorption'));

  let plot = null;
  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.64,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 44, y: 24, w: W - 60, h: H - 62 }, { xmin: 1, xmax: 1e9, ymin: 0.1, ymax: 1e6, xlog: true, ylog: true });
      plot = p;
      ctx.fillStyle = alpha(pal.accent, 0.1);
      ctx.fillRect(p.X(1), p.y, p.X(1e4) - p.X(1), p.h);
      const names = { 1: '1 fs', 1e3: '1 ps', 1e6: '1 ns', 1e9: '1 µs' };
      p.axes({ xlabel: 'Pulsdauer τ', ylabel: 'Länge in nm', xticks: [1, 1e3, 1e6, 1e9], xfmt: (v) => names[v], yticks: [1, 1e2, 1e4, 1e6] });
      p.text('UKP', p.X(1) + 7, p.y + 15, { color: pal.accent, bold: true, size: 12 });
      p.vline(tau, { color: pal.text, dash: [], width: 1.5 });
      p.curve(Lth, { color: pal.laser, width: 3 });
      p.hline(delta, { color: pal.accent, label: 'Eindringtiefe δ' });
      const ts = limit();
      if (ts >= 1 && ts <= 1e9) {
        p.dot(ts, delta, { color: pal.ok, r: 6 });
        label(ctx, 'τ*', p.X(ts) - 9, p.Y(delta) - 8, { color: pal.ok, bold: true, size: 13, align: 'right', halo: pal.surface2 });
      }
      p.dot(tau, Lth(tau), { color: pal.laser, r: 6.5 });
      label(ctx, 'L_th = √(D·τ)', p.x + p.w - 8, p.y + p.h - 9, { color: pal.laser, bold: true, size: 12, align: 'right', halo: pal.surface2 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Wärmediffusionslänge über der Pulsdauer im Vergleich zur Absorptionstiefe, doppelt logarithmisch'));
  scrub(view.canvas, (px) => {
    if (!plot) return;
    tau = Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(3));
    ctrls[0].set(tau);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Pulsdauer τ', unit: 'fs', min: 1, max: 1e9, value: tau, log: true, fmt: (v) => si(v * 1e-15, 's'), onInput: (v) => { tau = v; update(); } }),
    control({ label: 'Eindringtiefe δ (frei gewählt)', unit: 'nm', min: 5, max: 10000, value: delta, log: true, onInput: (v) => { delta = v; update(); } }),
    control({ label: 'Temperaturleitfähigkeit D (frei gewählt)', unit: 'cm²/s', min: 0.001, max: 10, value: D, log: true, onInput: (v) => { D = v; update(); } }),
  ];
  const verdict = h('p', { class: 'sim-verdict', 'aria-live': 'polite' });

  function update() {
    const L = Lth(tau);
    const s = L / delta;
    out.update([
      { label: 'Diffusionslänge L_th bei τ', value: si(L * 1e-9, 'm'), tone: 'accent' },
      { label: 'Verhältnis L_th / δ', value: num(s, 3), tone: s < 1 ? 'ok' : 'warn' },
      { label: 'Grenzpulsdauer τ*', value: si(limit() * 1e-15, 's') },
      { label: 'Rest an der Oberfläche', value: `${num(100 * heatProfile(0, s), 3)} %` },
    ]);
    verdict.textContent =
      s < 0.5
        ? t('Die Wärme bleibt während des Pulses im Absorptionsvolumen. Das Material kann abtragen, bevor viel davon abfließt, die Wärmeeinflusszone bleibt klein.')
        : s < 2
          ? t('Grenzbereich: Wärmeleitung und Absorption sind vergleichbar.')
          : t('Wärme diffundiert deutlich über das Absorptionsvolumen hinaus: schmelzdominierter, thermischer Abtrag wird wahrscheinlich.');
    body.redraw();
    view.redraw();
  }
  update();

  root.append(
    group(bodyBox, ctrls[0].el, box, ctrls[1].el, ctrls[2].el, out.el, verdict),
    note('Vereinfachung: Die ganze Energie kommt am Anfang des Pulses, die Stoffwerte sind konstant, nichts schmilzt oder verdampft. Die Diffusionslänge hängt von der Definition ab (√(Dτ), √(4Dτ) …). In Dielektrika ist die Übergabe der Energie ans Gitter ein eigener Schritt.'),
  );
}
