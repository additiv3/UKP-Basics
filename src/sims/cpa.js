// Chirped pulse amplification: stretch, amplify, compress. A pulse runs through the four stations and changes its shape;
// below, the peak power behind each station on a log scale.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, animate, control, readouts, group, note, label, clamp, reducedMotion, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'CPA: strecken, verstärken, komprimieren', kurz: 'Warum der Verstärker den Puls nie in voller Spitzenleistung sieht' };
export const formel = [
  'P_\\mathrm{peak}\\approx\\frac{E_\\mathrm{p}}{\\tau}\\,,\\quad \\tau_\\mathrm{str}=S\\,\\tau_0\\,,\\quad E_\\mathrm{out}=G\\,E_\\mathrm{seed}',
];
export const aufgaben = [
  'Setze den Streckfaktor auf 1: Wie hoch ist dann die Spitzenleistung im Verstärker? (So hoch wie am Ausgang, beim Startwert 500 MW statt 50 kW.)',
  'Erhöhe die Verstärkung 10-fach: Um wie viel muss der Streckfaktor steigen, damit die Spitzenleistung im Verstärker gleich bleibt? (Ebenfalls 10-fach, denn $P=G\\,E_\\mathrm{seed}/(S\\,\\tau_0)$.)',
  'Welche Station ändert die Energie, welche nur die Dauer? (Nur der Verstärker ändert die Energie. Strecker und Kompressor ändern die Dauer.)',
];

const STAGES = ['Oszillator', 'Strecker', 'Verstärker', 'Kompressor'];

/** Energy (J), duration (s) and peak power (W) behind each station. */
export function chain({ tau0, S, G, Eseed }) {
  const E0 = Eseed * 1e-9;
  const t0 = tau0 * 1e-15;
  return [[E0, t0], [E0, t0 * S], [E0 * G, t0 * S], [E0 * G, t0]].map(([E, tau]) => ({ E, tau, P: E / tau }));
}

export function mount(root) {
  const v = { tau0: 200, S: 1e4, G: 1e5, Eseed: 1 }; // fs, 1, 1, nJ
  let phase = reducedMotion() ? 2.5 : 0; // position along the four stations, 0 ... 4

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 1,
    draw(ctx, W, H, pal) {
      const st = chain(v);
      const x0 = 12;
      const slot = (W - 2 * x0) / 4;
      const cx = (i) => x0 + slot * (i + 0.5);
      const logP = st.map((s) => Math.log10(s.P));
      const lo = Math.min(...logP);
      const span = Math.max(1, Math.max(...logP) - lo);
      const tall = (lp) => 9 + 35 * clamp((lp - lo) / span, 0, 1); // px, height of the pulse
      const wide = (lt) => 5 + 22 * clamp((lt - Math.log10(st[0].tau)) / 5, 0, 1); // px, half width

      /* stations */
      const rowY = 26;
      STAGES.forEach((name, i) => {
        const w = slot - 8;
        ctx.fillStyle = alpha(i === 2 ? pal.laser : pal.accent, 0.16);
        ctx.strokeStyle = i === 2 ? pal.laser : pal.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(cx(i) - w / 2, rowY - 15, w, 30, 8);
        ctx.fill();
        ctx.stroke();
        label(ctx, t(name), cx(i), rowY + 1, { color: pal.text, bold: true, size: 11.5, align: 'center', base: 'middle', maxWidth: w - 8 });
      });

      /* pulse lane: the shape behind each station, and one pulse on its way */
      const base = rowY + 72;
      ctx.strokeStyle = pal.soft;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, base);
      ctx.lineTo(W - x0, base);
      ctx.stroke();
      const shape = (x, w, hgt, style, fill) => {
        ctx.beginPath();
        for (let k = -24; k <= 24; k += 1) ctx[k > -24 ? 'lineTo' : 'moveTo'](x + (k / 24) * w * 1.25, base - hgt * Math.exp(-((k / 24) ** 2) * 4.2));
        ctx.strokeStyle = style;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      st.forEach((s, i) => {
        shape(cx(i), wide(Math.log10(s.tau)), tall(logP[i]), alpha(pal.warm, 0.7), alpha(pal.warm, 0.2));
        label(ctx, si(s.tau, 's', 2), cx(i), base + 15, { color: pal.muted, size: 11, weight: 600, align: 'center' });
      });
      const u = clamp(phase - 0.5, 0, 3);
      const i = Math.min(2, Math.floor(u));
      const f = u - i;
      const mix = (a, b) => a + (b - a) * f * f * (3 - 2 * f);
      shape(x0 + slot * (u + 0.5), mix(wide(Math.log10(st[i].tau)), wide(Math.log10(st[i + 1].tau))), mix(tall(logP[i]), tall(logP[i + 1])), pal.laser, alpha(pal.laser, 0.45));

      /* peak power behind each station */
      const pMin = Math.floor(lo - 0.4);
      const pMax = Math.ceil(Math.max(...logP) + 1.2);
      const y0 = base + 46;
      const p = new Plot(ctx, pal, { x: 42, y: y0, w: W - 54, h: H - y0 - 26 }, { xmin: 0, xmax: 4, ymin: 10 ** pMin, ymax: 10 ** pMax, ylog: true });
      p.axes({ ylabel: 'Spitzenleistung in W', xticks: [], yticks: Array.from({ length: pMax - pMin + 1 }, (_, k) => 10 ** (pMin + k)).filter((_, k, all) => all.length < 7 || (k + pMin) % 3 === 0) });
      const bw = p.w / 4 - 16;
      st.forEach((s, k) => {
        const x = p.x + (k / 4) * p.w + 8;
        const y = p.Y(s.P);
        ctx.fillStyle = k === 2 ? alpha(pal.laser, 0.85) : alpha(pal.accent, 0.8);
        ctx.beginPath();
        ctx.roundRect(x, y, bw, p.y + p.h - y, [5, 5, 0, 0]);
        ctx.fill();
        label(ctx, si(s.P, 'W', 2), x + bw / 2, y - 5, { color: pal.text, bold: true, size: 11.5, align: 'center', halo: pal.surface2 });
        label(ctx, t(STAGES[k]), x + bw / 2, p.y + p.h + 15, { color: pal.muted, size: 11, weight: 600, align: 'center', maxWidth: bw + 14 });
      });
      // what the amplifier would have to stand without the stretcher
      const yn = p.Y(st[3].P);
      const room = p.Y(st[2].P) - yn - 19; // above the label of the bar
      if (room > 8) {
        const x = p.x + 0.5 * p.w + 8;
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = pal.crack;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, yn, bw, room);
        ctx.restore();
        if (room > 28) {
          label(ctx, t('ohne'), x + bw / 2, yn + 13, { color: pal.crack, bold: true, size: 11, align: 'center' });
          label(ctx, t('Strecker'), x + bw / 2, yn + 25, { color: pal.crack, bold: true, size: 11, align: 'center', maxWidth: bw });
        }
      }
    },
  });
  view.canvas.setAttribute('aria-label', t('Schema der gestreckten Pulsverstärkung mit Spitzenleistung je Stufe'));

  const out = readouts();
  const ctrls = [
    control({ label: 'Streckfaktor S', min: 1, max: 1e5, value: v.S, log: true, fmt: (x) => `${num(x, 3)} ×`, onInput: (x) => { v.S = x; update(); } }),
    control({ label: 'Verstärkung G', min: 10, max: 1e7, value: v.G, log: true, fmt: (x) => `${num(x, 3)} ×`, onInput: (x) => { v.G = x; update(); } }),
    control({ label: 'Pulsdauer am Oszillator τ₀', unit: 'fs', min: 30, max: 2000, value: v.tau0, log: true, onInput: (x) => { v.tau0 = x; update(); } }),
    control({ label: 'Seed-Pulsenergie', unit: 'nJ', min: 0.1, max: 100, value: v.Eseed, log: true, onInput: (x) => { v.Eseed = x; update(); } }),
  ];

  function update() {
    const st = chain(v);
    out.update([
      { label: 'Spitzenleistung im Verstärker', value: si(st[2].P, 'W', 3), tone: 'accent' },
      { label: 'Ohne Strecker wären es', value: si(st[3].P, 'W', 3), tone: 'warn' },
      { label: 'Pulsenergie nach Verstärkung', value: si(st[2].E, 'J', 3) },
      { label: 'Gestreckte Pulsdauer', value: si(st[1].tau, 's', 3) },
    ]);
    view.redraw();
  }
  update();
  animate(view.canvas, (dt) => {
    phase = (phase + dt * 0.55) % 4.2;
    view.redraw();
  });

  root.append(
    group(box, ...ctrls.map((c) => c.el), out.el),
    note('Höhe und Breite der Pulse sind logarithmisch gezeichnet. Idealisiert: Verluste, Pulsformverzerrungen und die Grenze durch die Zerstörschwelle im Verstärker sind nicht modelliert. Die Zerstörschwelle hängt von Fluenz und Strahlgröße ab, nicht nur von der Spitzenleistung.'),
  );
}
