// Mode locking: the waves of N resonator modes add up to noise (random phases) or to a pulse train (equal phases).
import { h, shuffled } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, tween, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';
import { C } from '../core/constants.js';

export const meta = { titel: 'Modenkopplung', kurz: 'Aus vielen Wellen wird ein Puls, sobald ihre Phasen zusammenpassen' };
export const formel = ['T_\\mathrm{R}=\\frac{2L}{c}\\,,\\qquad \\tau\\approx\\frac{T_\\mathrm{R}}{N}'];
export const aufgaben = [
  'Tippe auf „Phasen koppeln": Was passiert mit der Leistung im Mittel und in der Spitze? (Das Mittel bleibt gleich, die Spitze wächst auf das $N$-Fache.)',
  'Verdopple die Zahl der Moden: Wie ändern sich Pulsdauer und Spitze? (Halbe Dauer, doppelte Spitze.)',
  'Verdopple die Resonatorlänge: Was ändert sich am Pulszug? (Der Pulsabstand verdoppelt sich, die Rate halbiert sich.)',
];

const SPAN = 2.4; // round trips shown
const SHOWN = 6; // modes drawn as single waves
const MAX = 60;

/** Power of N equal waves with the given phases at time u (in round trips); its mean over time is 1. */
export function modePower(u, phases) {
  let re = 0;
  let im = 0;
  for (let n = 0; n < phases.length; n += 1) {
    const a = 2 * Math.PI * n * u + phases[n];
    re += Math.cos(a);
    im += Math.sin(a);
  }
  return (re * re + im * im) / phases.length;
}

// evenly spread and shuffled: always looks random, never locked by chance
const dice = () => shuffled(Array.from({ length: MAX }, (_, i) => 2 * Math.PI * ((i * 0.618034) % 1)));

export function mount(root) {
  let N = 12;
  let L = 1.5; // m
  let start = dice();
  let lock = 0; // 0 = random phases, 1 = all equal
  let cancel = null;

  const TR = () => (2 * L) / C; // s
  const phases = () => start.slice(0, N).map((p) => p * (1 - lock));

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.92,
    draw(ctx, W, H, pal) {
      const ph = phases();
      const x = 42;
      const w = W - x - 12;
      const top = 26;
      const waves = Math.min(SHOWN, N);
      const rowH = (H * 0.42 - top) / waves;
      const X = (u) => x + ((u + 0.2) / SPAN) * w;
      label(ctx, t('Einzelne Moden'), x, 16, { color: pal.muted, size: 11.5, weight: 600 });
      // moments where all crests meet
      if (lock > 0.98) {
        ctx.fillStyle = alpha(pal.laser, 0.16);
        for (const u of [0, 1, 2]) ctx.fillRect(X(u) - 5, top - 2, 10, H - top - 38);
      }
      for (let n = 0; n < waves; n += 1) {
        const y = top + rowH * (n + 0.5);
        ctx.beginPath();
        for (let px = 0; px <= w; px += 1.5) {
          const u = (px / w) * SPAN - 0.2;
          const v = Math.cos(2 * Math.PI * (n + 1) * u + ph[n]);
          ctx[px ? 'lineTo' : 'moveTo'](x + px, y - v * rowH * 0.4);
        }
        ctx.strokeStyle = alpha(pal.accent, 0.85 - n * 0.08);
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
      const y0 = H * 0.42 + 34;
      const unit = TR() * SPAN > 2e-9 ? { f: 1e9, u: 'ns' } : { f: 1e12, u: 'ps' };
      const p = new Plot(ctx, pal, { x, y: y0, w, h: H - y0 - 40 }, { xmin: -0.2 * TR() * unit.f, xmax: (SPAN - 0.2) * TR() * unit.f, ymin: 0, ymax: N * 1.12 });
      p.axes({ xlabel: t('Zeit in {u}', { u: unit.u }), ylabel: 'Summe: Leistung (Mittel = 1)', xfmt: (v) => num(v, 2), yfmt: (v) => num(v, 2) });
      const I = (v) => modePower(v / (TR() * unit.f), ph);
      p.curve(I, { color: pal.laser, fill: alpha(pal.laser, 0.22), steps: 700 });
      p.curve(I, { color: pal.laser, width: 2.2, steps: 700 });
      p.hline(1, { color: pal.accent, label: 'Mittelwert', labelSide: 'right' });
    },
  });
  view.canvas.setAttribute('aria-label', t('Oben einzelne Moden als Wellen, unten die Leistung ihrer Summe über der Zeit: mit gleichen Phasen ein Pulszug, mit zufälligen Phasen Rauschen'));

  const btn = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    const from = lock;
    const to = lock > 0.5 ? 0 : 1;
    if (!to) start = dice();
    cancel?.();
    cancel = tween(1600, (u) => {
      lock = from + (to - from) * u;
      view.redraw();
    }, update);
    btn.textContent = to ? t('Phasen würfeln') : t('Phasen koppeln');
  } }, t('Phasen koppeln'));

  const out = readouts();
  const ctrls = [
    control({ label: 'Zahl der Moden N', min: 3, max: MAX, step: 1, value: N, onInput: (v) => { N = Math.round(v); update(); } }),
    control({ label: 'Resonatorlänge L', unit: 'm', min: 0.1, max: 4, value: L, log: true, onInput: (v) => { L = v; update(); } }),
  ];

  function update() {
    const locked = lock > 0.98;
    out.update([
      { label: 'Repetitionsrate c/(2L)', value: si(1 / TR(), 'Hz') },
      { label: 'Umlaufzeit = Pulsabstand', value: si(TR(), 's') },
      { label: 'Pulsdauer ≈ T_R/N', value: locked ? si(TR() / N, 's') : 'kein Puls', tone: locked ? 'accent' : '' },
      { label: 'Spitze / Mittelwert', value: locked ? `${N}` : 'schwankt', tone: locked ? 'accent' : '' },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, btn, ...ctrls.map((c) => c.el), out.el),
    note('Echte Laser koppeln viel mehr Moden: Ein 300-fs-Puls braucht rund 1,5 THz Bandbreite. Bei 40 MHz Modenabstand sind das etwa 37 000 Moden. Hier sind es wenige, damit du sie einzeln sehen kannst.'),
  );
}
