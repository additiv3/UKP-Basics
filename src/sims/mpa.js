// Multiphoton absorption: photon energy against band gap (band diagram) and what the photon number n does to the rate:
// in a log-log plot I^n is a straight line of slope n.
import { h } from '../ui/dom.js';
import { num, sci } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { HC_EV_NM } from '../core/constants.js';

export const meta = { titel: 'Mehrphotonenabsorption', kurz: 'Wie viele Photonen brauchst du für die Bandlücke?' };
export const formel = ['n=\\left\\lceil \\frac{E_\\mathrm{g}}{h\\nu}\\right\\rceil,\\qquad \\mathrm{Rate}\\propto I^{\\,n}'];
export const aufgaben = [
  'Halbiere die Wellenlänge auf 515 nm: Wie viele Photonen braucht es nun? (Bei 5 eV Bandlücke 3 statt 5. Jedes Photon trägt doppelt so viel Energie.)',
  'Ziehe im unteren Diagramm auf doppelte Intensität: Wie stark steigt die Rate bei $n=4$? (Faktor $2^4=16$.)',
  'Warum absorbiert Glas nur in der Mitte des Fokus? (Schon bei halber Intensität bleibt mit $n=8$ nur noch $1/256$ der Rate übrig.)',
];

/** Smallest number of photons whose energy adds up to the band gap. */
export const photonCount = (Eg, lam) => Math.ceil((Eg * lam) / HC_EV_NM - 1e-9);

export function mount(root) {
  let lam = 1030; // nm
  let Eg = 5; // eV
  let rel = 1; // intensity relative to a freely chosen reference

  const hv = () => HC_EV_NM / lam;
  const nPh = () => photonCount(Eg, lam);

  const bandBox = h('div', { class: 'sim-canvas-box' });
  const band = canvasView(bandBox, {
    aspect: 0.72,
    draw(ctx, W, H, pal) {
      const n = nPh();
      const e = hv();
      const x0 = 46;
      const x1 = W - 14;
      const top = 14;
      const bottom = H - 14;
      const eMax = Math.max(Eg, n * e) + 0.16 * Eg + 0.5;
      const eMin = -0.13 * eMax;
      const Y = (E) => bottom - ((E - eMin) / (eMax - eMin)) * (bottom - top);
      ctx.fillStyle = alpha(pal.accent, 0.3);
      ctx.fillRect(x0, Y(0), x1 - x0, bottom - Y(0));
      ctx.fillStyle = alpha(pal.accent, 0.14);
      ctx.fillRect(x0, top, x1 - x0, Y(Eg) - top);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.5;
      for (const E of [0, Eg]) {
        ctx.beginPath();
        ctx.moveTo(x0, Y(E));
        ctx.lineTo(x1, Y(E));
        ctx.stroke();
      }
      label(ctx, t('Valenzband: voll besetzt'), x1 - 8, bottom - 7, { color: pal.text, size: 11.5, weight: 600, align: 'right' });
      label(ctx, t('Leitungsband: frei beweglich'), x0 + 8, top + 15, { color: pal.text, size: 11.5, weight: 600 });
      // band gap with its value
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0 - 9, Y(0) - 1);
      ctx.lineTo(x0 - 9, Y(Eg) + 1);
      ctx.moveTo(x0 - 13, Y(0) - 1);
      ctx.lineTo(x0 - 5, Y(0) - 1);
      ctx.moveTo(x0 - 13, Y(Eg) + 1);
      ctx.lineTo(x0 - 5, Y(Eg) + 1);
      ctx.stroke();
      ctx.save();
      ctx.translate(x0 - 18, (Y(0) + Y(Eg)) / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, `E_g = ${num(Eg, 3)} eV`, 0, 0, { color: pal.text, size: 12, bold: true, align: 'center' });
      ctx.restore();
      // photons, one step each; the electron ends above the band edge
      const slot = Math.min(40, (x1 - x0 - 40) / n);
      const xs = (i) => x0 + 26 + slot * (i + 0.5);
      for (let i = 0; i < n; i += 1) {
        const a = Y(i * e);
        const b = Y((i + 1) * e);
        const px = xs(i);
        ctx.strokeStyle = pal.laser;
        ctx.fillStyle = pal.laser;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let s = 0; s <= 1.001; s += 0.04) ctx[s ? 'lineTo' : 'moveTo'](px + Math.sin(s * Math.PI * 4) * Math.min(4, slot * 0.18), a + (b + 6 - a) * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, b);
        ctx.lineTo(px - 5, b + 8);
        ctx.lineTo(px + 5, b + 8);
        ctx.closePath();
        ctx.fill();
        if (i < n - 1) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = alpha(pal.laser, 0.6);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px - slot * 0.4, b);
          ctx.lineTo(xs(i + 1), b);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.lineWidth = 2;
      for (const [px, E, solid] of [[xs(0), 0, false], [xs(n - 1), n * e, true]]) {
        ctx.beginPath();
        ctx.arc(px, Y(E) - (solid ? 7 : 0), 5.5, 0, 2 * Math.PI);
        ctx.fillStyle = solid ? pal.accent : pal.surface;
        ctx.strokeStyle = pal.accent;
        ctx.fill();
        ctx.stroke();
      }
      // the staircase climbs to the right, so the corner below it is free
      label(ctx, `${n} × ${num(e, 4)} eV = ${num(n * e, 4)} eV`, x1 - 8, Y(Eg * 0.1), { color: pal.text, size: 12.5, bold: true, align: 'right', halo: pal.surface2 });
    },
  });
  band.canvas.setAttribute('aria-label', t('Banddiagramm mit gestapelten Photonen, die zusammen die Bandlücke überwinden'));

  let plot = null;
  const rateBox = h('div', { class: 'sim-canvas-box' });
  const rate = canvasView(rateBox, {
    aspect: 0.56,
    draw(ctx, W, H, pal) {
      const n = nPh();
      const p = new Plot(ctx, pal, { x: 46, y: 24, w: W - 60, h: H - 62 }, { xmin: 0.1, xmax: 10, ymin: 1e-6, ymax: 1e6, xlog: true, ylog: true });
      plot = p;
      p.axes({ xlabel: 'Intensität I/I₀', ylabel: 'Absorptionsrate (relativ)', xticks: [0.1, 0.2, 0.5, 1, 2, 5, 10], xfmt: (v) => num(v, 2), yticks: [1e-6, 1e-3, 1, 1e3, 1e6] });
      if (n > 1) {
        p.curve((v) => v, { color: pal.muted, width: 1.8 });
        label(ctx, t('n = 1 (linear)'), p.x + p.w - 8, p.Y(1) - 3, { color: pal.muted, weight: 600, size: 11.5, align: 'right', base: 'top' });
      }
      p.curve((v) => v ** n, { color: pal.laser, width: 3.2, steps: 60 });
      const xl = Math.min(6, 10 ** (3.8 / n)); // label left of the line, about a third below the upper edge
      label(ctx, `n = ${n}`, p.X(xl) - 9, p.Y(xl ** n) + 2, { color: pal.laser, bold: true, size: 13, align: 'right', halo: pal.surface2 });
      p.dot(1, 1, { color: pal.muted, r: 4 });
      p.vline(rel, { color: pal.accent, dash: [4, 4] });
      p.dot(rel, clamp(rel ** n, 1e-6, 1e6), { color: pal.accent, r: 7 });
    },
  });
  rate.canvas.setAttribute('aria-label', t('Absorptionsrate über der Intensität, beide Achsen logarithmisch: Geraden mit der Steigung n'));
  scrub(rate.canvas, (px) => {
    if (!plot) return;
    rel = Number(plot.inv(clamp(px, plot.x, plot.x + plot.w)).toPrecision(2));
    ctrls[2].set(rel);
    update();
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Wellenlänge λ', unit: 'nm', min: 250, max: 2500, value: lam, log: true, onInput: (v) => { lam = v; update(); } }),
    control({ label: 'Bandlücke E_g (frei gewählt)', unit: 'eV', min: 1, max: 12, value: Eg, step: 0.1, onInput: (v) => { Eg = v; update(); } }),
    control({ label: 'Intensität I/I₀', min: 0.1, max: 10, value: rel, log: true, fmt: (v) => `× ${num(v, 2)}`, onInput: (v) => { rel = v; update(); } }),
  ];
  const harmonics = segmented([{ id: '1030', label: '1030 nm' }, { id: '515', label: '515 nm' }, { id: '343', label: '343 nm' }], '1030', (id) => { lam = Number(id); ctrls[0].set(lam); update(); });

  function update() {
    const n = nPh();
    const r = rel ** n;
    out.update([
      { label: 'Photonenenergie hν', value: `${num(hv(), 3)} eV` },
      { label: 'Mindestzahl Photonen n', value: String(n), tone: 'accent' },
      { label: 'Rate bei doppelter Intensität', value: `× ${num(2 ** n, 4)}` },
      { label: 'Rate bei I/I₀', value: `× ${r >= 1e4 || r < 1e-3 ? sci(r, 2) : num(r, 3)}` },
    ]);
    for (const b of harmonics.children) {
      const on = Number(b.dataset.id) === Math.round(lam);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    band.redraw();
    rate.redraw();
  }
  update();

  root.append(
    group(bandBox, harmonics, ctrls[0].el, ctrls[1].el),
    group(rateBox, ctrls[2].el, out.el),
    note('I₀ ist eine frei gewählte Bezugsintensität. Die Gerade gilt, solange Mehrphotonenabsorption überwiegt; bei sehr hoher Intensität übernimmt das Tunneln, und die Lawinenionisation kommt dazu.'),
  );
}
