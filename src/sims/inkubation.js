// Incubation: the ablation threshold drops with the number of pulses, F_th(N) = F_th(1) * N^(S-1).
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, scrub, tween, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Inkubation: Schwelle sinkt mit Pulszahl', kurz: 'Wie viele Pulse braucht es unterhalb der Einzelpuls-Schwelle?' };
export const formel = [
  'F_\\mathrm{th}(N)=F_\\mathrm{th}(1)\\,N^{\\,S-1}',
  'N^\\ast=\\left(\\frac{F_\\mathrm{th}(1)}{F}\\right)^{\\frac{1}{1-S}}',
];
export const aufgaben = [
  'Stelle $S=1$ ein: Was bedeutet das? (Keine Inkubation. Die Schwelle bleibt gleich, egal wie viele Pulse kommen.)',
  'Setze $F=0{,}5\\,F_\\mathrm{th}(1)$ und senke $S$ von 0,9 auf 0,8: Wie viele Pulse braucht es, bis Abtrag einsetzt? (Statt rund 1000 nur noch 32, denn $N^\\ast=2^{1/(1-S)}$.)',
  'Warum ist das für Flächenbearbeitung mit hohem Überlapp wichtig? (Jede Stelle bekommt viele Pulse.)',
];

const NMAX = 1e5;

/** Pulses until the threshold has dropped to `ratio` = F/F_th(1). */
export const pulsesToAblation = (ratio, S) => (ratio >= 1 ? 1 : S >= 1 ? Infinity : (1 / ratio) ** (1 / (1 - S)));

export function mount(root) {
  let S = 0.85;
  let ratio = 0.6; // F / Fth(1)
  let N = 1;
  let plot = null;
  let cancel = null;

  const th = (n) => n ** (S - 1);
  const nStar = () => pulsesToAblation(ratio, S);

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.84,
    draw(ctx, W, H, pal) {
      const plotH = Math.round(H * 0.72);
      const p = new Plot(ctx, pal, { x: 46, y: 24, w: W - 58, h: plotH - 58 }, { xmin: 1, xmax: NMAX, ymin: 0.05, ymax: 1.6, xlog: true, ylog: true });
      plot = p;
      p.axes({ xlabel: 'Pulszahl N (log)', ylabel: 'relativ zur Einzelpuls-Schwelle F_th(1)', yticks: [0.1, 0.2, 0.5, 1], yfmt: (v) => num(v, 2) });
      const halo = pal.surface2;
      const ns = nStar();
      // region where the fluence is above the falling threshold
      if (ns < NMAX) {
        p.clip(() => {
          ctx.beginPath();
          ctx.moveTo(p.X(ns), p.Y(ratio));
          ctx.lineTo(p.X(NMAX), p.Y(ratio));
          for (let i = 40; i >= 0; i -= 1) {
            const n = ns * (NMAX / ns) ** (i / 40);
            ctx.lineTo(p.X(n), p.Y(Math.max(th(n), 0.05)));
          }
          ctx.closePath();
          ctx.fillStyle = alpha(pal.laser, 0.22);
          ctx.fill();
        });
      }
      p.hline(ratio, { color: pal.laser, dash: [], width: 2.4 });
      p.curve(th, { color: pal.accent, width: 3 });
      label(ctx, t('Mittelfluenz F'), p.x + p.w - 6, p.Y(ratio) - 7, { color: pal.laser, bold: true, size: 11.5, halo, align: 'right' });
      const nl = 3e4;
      label(ctx, 'F_th(N)', p.X(nl), clamp(p.Y(th(nl)) - 8, p.y + 12, p.y + p.h - 6), { color: pal.accent, bold: true, size: 11.5, halo, align: 'center' });
      if (Number.isFinite(ns) && ns > 1 && ns <= NMAX) {
        p.vline(ns, { color: pal.ok, dash: [4, 4] });
        label(ctx, `N* ≈ ${num(Math.ceil(ns), 3)}`, p.X(ns) + (p.X(ns) > p.x + p.w - 80 ? -6 : 6), p.y + p.h - 7, { color: pal.ok, bold: true, size: 11.5, halo, align: p.X(ns) > p.x + p.w - 80 ? 'right' : 'left' });
      }
      p.vline(N, { color: alpha(pal.text, 0.5), dash: [] });
      if (th(N) > 0.05) p.dot(N, th(N), { color: pal.accent, r: 6.5 });

      /* the spot after N pulses */
      const y0 = plotH + 20;
      const zmax = H - y0 - 12;
      const cx = p.x + p.w / 2;
      const on = N >= ns;
      const depth = on ? zmax * 0.92 * clamp((Math.log10(N) - Math.log10(Math.max(1, ns)) + 0.12) / 3, 0, 1) : 0;
      const half = p.w * 0.13;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.x, y0);
      ctx.lineTo(cx - half, y0);
      for (let i = 0; i <= 40; i += 1) {
        const u = -1 + (2 * i) / 40;
        ctx.lineTo(cx + u * half, y0 + depth * (1 - u * u));
      }
      ctx.lineTo(p.x + p.w, y0);
      ctx.lineTo(p.x + p.w, H - 6);
      ctx.lineTo(p.x, H - 6);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // defects accumulate before ablation starts
      if (!on) {
        const k = clamp(Math.log10(N) / Math.max(0.3, Math.log10(Math.min(ns, NMAX))), 0, 1);
        ctx.fillStyle = alpha(pal.laser, 0.75);
        for (let i = 0; i < Math.round(26 * k); i += 1) {
          const u = ((i * 0.618) % 1) * 2 - 1;
          const v = (i * 0.377) % 1;
          ctx.beginPath();
          ctx.arc(cx + u * half * 0.9, y0 + 4 + v * 14, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      label(ctx, `N = ${num(Math.round(N), 3)}: ${on ? t('Abtrag') : t('noch kein Abtrag')}`, p.x + p.w / 2, y0 - 7, { color: on ? pal.laser : pal.muted, bold: true, size: 12, align: 'center', halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Normierte Schwelle über der Pulszahl, doppelt logarithmisch, mit Fluenzlinie und Schnittpunkt N*'));
  scrub(view.canvas, (px, py) => {
    if (!plot || py > plot.y + plot.h + 24) return;
    cancel?.();
    setN(plot.inv(clamp(px, plot.x, plot.x + plot.w)));
  });

  const out = readouts();
  const ctrls = [
    control({ label: 'Inkubationskoeffizient S (frei gewählt)', unit: '', min: 0.5, max: 1, value: S, step: 0.01, fmt: (v) => num(v, 3), onInput: (v) => { S = v; update(); } }),
    control({ label: 'Mittelfluenz F relativ zu F_th(1)', unit: '', min: 0.2, max: 1.5, value: ratio, step: 0.01, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { ratio = v; update(); } }),
  ];

  function setN(n) {
    N = clamp(n, 1, NMAX);
    update();
  }

  const fire = h('button', { type: 'button', class: 'btn btn-primary btn-slim', onClick: () => {
    cancel?.();
    const end = Math.min(NMAX, Math.max(100, nStar() * 30));
    cancel = tween(3200, (u) => setN(end ** u));
  } }, t('Pulse abgeben'));

  function update() {
    const ns = nStar();
    out.update([
      { label: 'Schwelle nach 100 Pulsen', value: `${num(th(100) * 100, 3)} %` },
      { label: 'Schwelle nach 1000 Pulsen', value: `${num(th(1000) * 100, 3)} %` },
      { label: 'Schwelle beim aktuellen Puls', value: `${num(th(N) * 100, 3)} %` },
      { label: 'Pulse bis Abtrag beginnt (N*)', value: ratio >= 1 ? 'sofort (1)' : Number.isFinite(ns) ? num(Math.ceil(ns), 3) : 'nie (S = 1)', tone: 'accent' },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, ...ctrls.map((c) => c.el), h('div', { class: 'btn-row' }, fire, h('span', { class: 'hint' }, t('Du kannst auch direkt im Bild ziehen.'))), out.el),
    note('Das Potenzgesetz ist ein empirisches Modell. S ist hier frei gewählt, keine Materialangabe.'),
  );
}
