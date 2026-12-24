// Ablation threshold and the D² method (Liu 1982): crater diameter vs pulse energy gives w0 and F_th.
// Fluences are mean fluences F = E_p/(pi w0²); the local fluence peaks at 2F, so the local threshold is 2F_th.
// Reading the diameter a little below the rim (depth z_k) shifts the whole line: the slope stays, the threshold comes out too high.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, group, subhead, label, dimension, niceMax, tween, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = ['D^2=2w_0^2\\,\\ln\\frac{F}{F_\\mathrm{th}},\\qquad F=\\frac{E_\\mathrm{p}}{\\pi w_0^2}'];
export const aufgaben = [
  'Nimm eine Messreihe auf: Warum trägt man $D^2$ über $\\ln E_\\mathrm{p}$ auf? (So liegen die Punkte auf einer Geraden, und ihre Steigung ist $2w_0^2$.)',
  'Was sagt dir der Punkt, an dem die Gerade die Achse $D^2=0$ schneidet? (Die Schwellenenergie $E_\\mathrm{th}$. Mit $w_0$ folgt daraus $F_\\mathrm{th}=E_\\mathrm{th}/(\\pi w_0^2)$.)',
  'Ändere die Schwelle $F_\\mathrm{th}$ und miss erneut: Was ändert sich an der Geraden? (Nur ihre Lage. Die Steigung hängt allein von $w_0$ ab.)',
  'Bei welchem Verhältnis $F/F_\\mathrm{th}$ ist der Krater genau so breit wie der Strahl? (Bei $e^2\\approx7{,}4$.)',
  'Lies den Rand erst in einer Tiefe von $z_\\mathrm{k}=0{,}5\\,\\delta$ ab und miss neu: Welche Größe wird falsch? (Nur die Schwelle, sie kommt um den Faktor $e^{0{,}5}\\approx1{,}65$ zu hoch heraus. Die Steigung und damit $w_0$ bleiben richtig.)',
];

/** Square of the crater diameter in units of w0², read at the depth zk (in units of delta) below the surface. */
export const diameter2 = (ratio, zk = 0) => Math.max(0, 2 * (Math.log(ratio) - zk));

const DEBRIS = Array.from({ length: 26 }, (_, i) => ({ a: ((i * 0.618) % 1) * 2 - 1, v: 0.55 + ((i * 0.377) % 1) * 0.6, r: 1 + ((i * 0.713) % 1) * 1.8 }));

export function mount(root) {
  let Ep = 6; // µJ
  let w0 = 15; // µm
  let Fth = 0.4; // J/cm², mean fluence
  let zk = 0; // depth at which the rim is read, in units of delta
  let pts = []; // { Ep, D2 } with D2 in µm²
  let shot = 1; // progress of the shot animation (1 = finished crater)
  let cancel = null;

  const area = () => Math.PI * (w0 * 1e-4) ** 2; // cm²
  const calc = (E = Ep) => {
    const F = (E * 1e-6) / area();
    const ratio = F / Fth;
    const D2 = w0 * w0 * diameter2(ratio, zk); // what you measure
    return { F, ratio, D2, D: Math.sqrt(D2), rim: w0 * Math.sqrt(diameter2(ratio)) };
  };

  const out = readouts();
  const msg = h('p', { class: 'hint sim-note', 'aria-live': 'polite' });
  const ctrls = [
    control({ label: 'Pulsenergie E_p', unit: 'µJ', min: 0.2, max: 200, value: Ep, log: true, onInput: (v) => { Ep = v; update(); } }),
    control({ label: 'Strahlradius w₀ (zu bestimmen)', unit: 'µm', min: 5, max: 50, value: w0, log: true, onInput: (v) => { w0 = v; pts = []; update(); } }),
    control({ label: 'Schwelle F_th (frei gewählt)', unit: 'J/cm²', min: 0.05, max: 3, value: Fth, log: true, onInput: (v) => { Fth = v; pts = []; update(); } }),
    control({ label: 'Rand abgelesen in der Tiefe z_k', unit: 'δ', min: 0, max: 1, step: 0.05, value: zk, onInput: (v) => { zk = v; pts = []; update(); } }),
  ];

  const profBox = h('div', { class: 'sim-canvas-box' });
  const prof = canvasView(profBox, {
    aspect: 0.82,
    draw(ctx, W, H, pal) {
      const { F, ratio, D: read, rim: D } = calc();
      const rmax = 2.2 * w0;
      const plotH = Math.round(H * 0.6);
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 54, h: plotH - 32 }, { xmin: -rmax, xmax: rmax, ymin: 0, ymax: niceMax(Math.max(2.2 * F, 2.8 * Fth)) });
      p.axes({ ylabel: 'Lokale Fluenz F(r) in J/cm²', xticks: [-2, -1, 0, 1, 2].map((k) => k * w0), xfmt: () => '', yfmt: (v) => num(v, 2) });
      const Fr = (r) => 2 * F * Math.exp((-2 * r * r) / (w0 * w0));
      p.areaAbove(Fr, 2 * Fth, alpha(pal.laser, 0.35));
      // mean fluence as a flat disc
      ctx.save();
      ctx.strokeStyle = alpha(pal.accent, 0.8);
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.X(-w0), p.Y(F), p.X(w0) - p.X(-w0), p.Y(0) - p.Y(F));
      ctx.restore();
      p.curve(Fr, { color: pal.accent, width: 3 });
      p.hline(2 * Fth, { color: pal.warm });
      const halo = pal.surface2;
      const free = (D > 0 ? p.X(-D / 2) : p.x + p.w / 2) - p.x - 14; // left of the beam
      label(ctx, `${t('Schwelle')} 2F_th`, p.x + 5, p.Y(2 * Fth) - 5, { color: pal.warm, bold: true, size: 11.5, halo, maxWidth: Math.max(60, free) });
      const yF = p.Y(F);
      const clash = Math.abs(yF - p.Y(2 * Fth)) < 15;
      label(ctx, t('Mittelfluenz F'), p.x + p.w - 5, clash ? yF + 14 : yF - 5, { color: pal.accent, bold: true, size: 11.5, halo, align: 'right' });

      /* cross-section of the sample below */
      const y0 = plotH + 26; // sample surface
      const xl = p.x;
      const xr = p.x + p.w;
      const depthMax = H - y0 - 30;
      const zc = ratio > 1 ? Math.min(1, Math.log(ratio) / Math.log(60)) * depthMax * Math.max(0, (shot - 0.18) / 0.82) : 0;
      ctx.save();
      ctx.fillStyle = pal.surface3 || pal.grid;
      ctx.beginPath();
      ctx.moveTo(xl, y0);
      if (zc > 0) {
        ctx.lineTo(p.X(-D / 2), y0);
        for (let i = 0; i <= 48; i += 1) {
          const u = -1 + (2 * i) / 48;
          ctx.lineTo(p.X((u * D) / 2), y0 + zc * (1 - u * u));
        }
      }
      ctx.lineTo(xr, y0);
      ctx.lineTo(xr, H - 8);
      ctx.lineTo(xl, H - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      label(ctx, t('Probe im Schnitt'), xl + 6, H - 14, { color: pal.muted, size: 11, bold: true });

      if (D > 0) {
        // guides from the intersections down to the crater rim
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = pal.warm;
        ctx.lineWidth = 1.2;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(p.X((s * D) / 2), p.Y(2 * Fth));
          ctx.lineTo(p.X((s * D) / 2), y0);
          ctx.stroke();
        }
        ctx.restore();
        if (shot >= 1 && zk === 0) dimension(ctx, p.X(-D / 2), p.X(D / 2), y0 - 8, `D = ${num(D, 3)} µm`, { color: pal.text, halo, below: false });
        if (shot >= 1 && zk > 0 && read > 0) dimension(ctx, p.X(-read / 2), p.X(read / 2), y0 + (zk / Math.log(ratio)) * zc, `D = ${num(read, 3)} µm`, { color: pal.text, halo, below: false });
      } else {
        label(ctx, t('unter der Schwelle: kein Abtrag'), p.X(0), y0 - 9, { color: pal.muted, bold: true, align: 'center', halo });
      }

      /* shot animation: flash, then debris */
      if (shot < 1) {
        const flash = Math.max(0, 1 - shot / 0.3);
        if (flash > 0) {
          const g = ctx.createLinearGradient(p.X(-w0), 0, p.X(w0), 0);
          g.addColorStop(0, alpha(pal.laser, 0));
          g.addColorStop(0.5, alpha(pal.laser, 0.85 * flash));
          g.addColorStop(1, alpha(pal.laser, 0));
          ctx.fillStyle = g;
          ctx.fillRect(p.X(-w0), p.y, p.X(w0) - p.X(-w0), y0 - p.y);
        }
        if (ratio > 1) {
          const u = Math.max(0, (shot - 0.15) / 0.85);
          const n = Math.min(DEBRIS.length, Math.round(8 + 6 * Math.log(ratio)));
          for (const d of DEBRIS.slice(0, n)) {
            const x = p.X((d.a * D) / 2.6) + d.a * 60 * u;
            const y = y0 - 78 * d.v * u + 34 * u * u;
            ctx.fillStyle = alpha(pal.laser, Math.max(0, 0.95 * (1 - u)));
            ctx.beginPath();
            ctx.arc(x, y, d.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    },
  });
  prof.canvas.setAttribute('aria-label', t('Gauß-Profil der lokalen Fluenz mit Schwelle, darunter der entstehende Krater im Schnitt'));

  const fitBox = h('div', { class: 'sim-canvas-box' });
  const fitView = canvasView(fitBox, {
    aspect: 0.62,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 52, y: 24, w: W - 66, h: H - 62 }, { xmin: 0.2, xmax: 200, ymin: 0, ymax: niceMax(Math.max(400, ...pts.map((q) => q.D2 * 1.1))), xlog: true });
      p.axes({ xlabel: 'Pulsenergie E_p in µJ (log)', ylabel: 'D² in µm²', yfmt: (v) => num(v, 3), xfmt: (v) => num(v, 3) });
      const fit = regress();
      if (fit) {
        p.curve((E) => fit.a * Math.log(E) + fit.b, { color: pal.accent, width: 2.5, dash: [7, 5] });
        p.dot(fit.Eth, 0, { color: pal.warm, r: 6 });
        // up and to the left of the mark, where neither the line nor a point can be
        label(ctx, `E_th ≈ ${num(fit.Eth, 3)} µJ`, Math.max(p.x + 6, p.X(fit.Eth) - 74), p.Y(0) - 14, { color: pal.warm, bold: true, halo: pal.surface2 });
      }
      pts.forEach((q) => p.dot(q.Ep, q.D2, { color: pal.laser, r: 5 }));
      const cur = calc();
      if (pts.length && cur.D2 > 0 && cur.D2 < p.ymax) p.dot(Ep, cur.D2, { color: pal.text, r: 4, ring: true });
      if (!pts.length) {
        label(ctx, t('Noch keine Messpunkte'), p.x + p.w / 2, p.y + p.h * 0.42, { color: pal.muted, size: 13, bold: true, align: 'center', maxWidth: p.w - 20 });
        label(ctx, t('Tippe auf „Messreihe" oder schieße einzelne Krater.'), p.x + p.w / 2, p.y + p.h * 0.42 + 19, { color: pal.muted, size: 12, align: 'center', maxWidth: p.w - 20 });
      }
    },
  });
  fitView.canvas.setAttribute('aria-label', t('Quadrat des Kraterdurchmessers über der Pulsenergie, logarithmische x-Achse, mit linearer Anpassung'));

  function regress() {
    if (pts.length < 2) return null;
    const xs = pts.map((q) => Math.log(q.Ep));
    const ys = pts.map((q) => q.D2);
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    if (sxx < 1e-9) return null;
    const a = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / sxx;
    const b = my - a * mx;
    if (a <= 0) return null;
    const Eth = Math.exp(-b / a);
    const w0fit = Math.sqrt(a / 2);
    const Fthfit = (Eth * 1e-6) / (Math.PI * (w0fit * 1e-4) ** 2);
    return { a, b, Eth, w0fit, Fthfit };
  }

  function shoot(E) {
    const c = calc(E);
    if (c.D2 <= 0) {
      msg.textContent = t('Unter der Schwelle: Hier entsteht kein Krater, also auch kein Messpunkt.');
      return false;
    }
    pts.push({ Ep: E, D2: c.D2 * (1 + (Math.random() - 0.5) * 0.08) }); // measurement noise on D²
    msg.textContent = '';
    return true;
  }

  function fire() {
    shoot(Ep);
    cancel?.();
    cancel = tween(900, (u) => {
      shot = u;
      prof.redraw();
    });
    update();
  }

  const addOne = h('button', { type: 'button', class: 'btn btn-primary btn-slim', onClick: fire }, t('Krater schießen'));
  const addSeries = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-ghost btn-slim',
      onClick: () => {
        const Eth = (Fth * area()) / 1e-6;
        for (let k = 0; k < 7; k += 1) shoot(Eth * 1.3 * 2.2 ** k);
        update();
      },
    },
    t('Messreihe'),
  );
  const clear = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => { pts = []; msg.textContent = ''; update(); } }, t('Löschen'));

  function update() {
    const c = calc();
    const fit = regress();
    out.update([
      { label: 'Mittelfluenz F', value: `${num(c.F, 3)} J/cm²` },
      { label: 'F / F_th', value: num(c.ratio, 3), tone: c.ratio > 1 ? 'ok' : 'warn' },
      { label: 'Kraterdurchmesser D', value: c.D2 > 0 ? si(c.D * 1e-6, 'm') : 'kein Abtrag' },
      { label: 'Messpunkte', value: String(pts.length) },
      { label: 'Aus Fit: w₀', value: fit ? t('{a} µm (wahr: {b})', { a: num(fit.w0fit, 3), b: num(w0, 3) }) : '–', tone: fit ? 'accent' : '' },
      { label: 'Aus Fit: F_th', value: fit ? t('{a} J/cm² (wahr: {b})', { a: num(fit.Fthfit, 3), b: num(Fth, 3) }) : '–', tone: fit ? 'accent' : '' },
    ]);
    prof.redraw();
    fitView.redraw();
  }
  update();

  root.append(group(profBox, ...ctrls.map((c) => c.el), h('div', { class: 'btn-row' }, addOne, addSeries, clear), msg), subhead('Auswertung nach Liu'), fitBox, out.el);
}
