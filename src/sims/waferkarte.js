// Dies on a wafer: how many whole dies fit, how many catch a defect, and what is left as good silicon.
// Small dies lose area to the streets, large dies lose it to defects (Poisson yield exp(-A D0)).
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, readouts, segmented, group, note, label, scrub, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Waferkarte: Chips, Sägestraßen, Defekte', kurz: 'Kleine Chips verlieren Fläche an die Straßen, große an Defekte' };
export const formel = ['N_\\mathrm{max}\\approx\\frac{\\pi d^2}{4\\,(a+s)^2}\\,,\\qquad Y\\approx e^{-a^2D_0}'];
export const aufgaben = [
  'Stelle $a=26\\,\\mathrm{mm}$ und dann $a=13\\,\\mathrm{mm}$ ein: Wie ändert sich die Ausbeute? (Ein Defekt kostet nur noch ein Viertel der Fläche. Das ist das Argument für Chiplets.)',
  'Wähle $a=2\\,\\mathrm{mm}$ und verkleinere die Straße von 80 auf 20 µm: Wie viele Chips kommen dazu? (Rund 6 %.)',
  'Suche im unteren Diagramm die Chipgröße mit der größten blauen Fläche. Wohin wandert sie, wenn die Defektdichte sinkt? (Zu größeren Chips.)',
];

const EDGE = 3; // mm, unusable rim of the wafer

/** Whole dies on a wafer (all lengths in mm): best of four grid positions. Returns { p, ox, oy, cells: [[i, j], ...] }. */
export function dieMap(d, a, s, edge = EDGE) {
  const p = a + s;
  const r2 = (d / 2 - edge) ** 2;
  const n = Math.ceil(d / 2 / p) + 1;
  let best = null;
  for (const [ox, oy] of [[0, 0], [p / 2, 0], [0, p / 2], [p / 2, p / 2]]) {
    const cells = [];
    for (let i = -n; i <= n; i += 1) {
      const x = i * p + ox + s / 2;
      const fx = Math.max(x * x, (x + a) ** 2);
      if (fx > r2) continue;
      for (let j = -n; j <= n; j += 1) {
        const y = j * p + oy + s / 2;
        if (fx + Math.max(y * y, (y + a) ** 2) <= r2) cells.push([i, j]);
      }
    }
    if (!best || cells.length > best.cells.length) best = { p, ox, oy, cells };
  }
  return best;
}

/** Share of the wafer area (without rim) that ends up as good dies, as bad dies and as streets. a, s in mm, D0 in 1/cm². */
export function areaShares(a, s, D0) {
  const die = (a / (a + s)) ** 2;
  const good = die * Math.exp(-((a / 10) ** 2) * D0);
  return { good, bad: die - good, street: 1 - die };
}

/** Small seeded generator, so that a wafer stays the same while you move the sliders. */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function mount(root) {
  let d = 300; // mm
  let a = 13; // mm
  let s = 80; // µm
  let D0 = 0.1; // 1/cm²
  let seed = 7;
  let map = null;
  let hit = new Set();
  let spots = [];

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.9,
    draw(ctx, W, H, pal) {
      const R = Math.min(W / 2 - 12, (H - 40) / 2);
      const cx = W / 2;
      const cy = 32 + R;
      const k = (2 * R) / d;
      ctx.fillStyle = alpha(pal.soft, 0.35);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const gap = Math.max(map.p * k > 5 ? 1 : 0.35, (s / 1000) * k);
      const w = map.p * k - gap;
      for (const cell of map.cells) {
        const x = cx + (cell[0] * map.p + map.ox) * k + gap / 2;
        const y = cy + (cell[1] * map.p + map.oy) * k + gap / 2;
        ctx.fillStyle = hit.has(cell.join()) ? pal.laser : alpha(pal.accent, 0.72);
        ctx.fillRect(x, y, w, w);
      }
      ctx.fillStyle = pal.text;
      const r = spots.length > 250 ? 1.1 : 1.7;
      for (const [x, y] of spots) {
        ctx.beginPath();
        ctx.arc(cx + x * k, cy + y * k, r, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, t('{n} ganze Chips, {g} davon ohne Defekt', { n: num(map.cells.length, 5), g: num(map.cells.length - hit.size, 5) }), W / 2, 19, { color: pal.text, size: 13, bold: true, align: 'center', maxWidth: W - 16 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Wafer mit Chipraster; Chips mit Defekt sind orange'));

  let plot = null;
  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.56,
    draw(ctx, W, H, pal) {
      const p = new Plot(ctx, pal, { x: 38, y: 24, w: W - 52, h: H - 62 }, { xmin: 1, xmax: 33, ymin: 0, ymax: 100 });
      plot = p;
      const share = (x) => areaShares(x, s / 1000, D0);
      const band = (lo, hi, color) => {
        ctx.beginPath();
        const n = 120;
        for (let i = 0; i <= n; i += 1) {
          const x = 1 + (32 * i) / n;
          ctx[i ? 'lineTo' : 'moveTo'](p.X(x), p.Y(100 * hi(share(x))));
        }
        for (let i = n; i >= 0; i -= 1) {
          const x = 1 + (32 * i) / n;
          ctx.lineTo(p.X(x), p.Y(100 * lo(share(x))));
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      band(() => 0, (v) => v.good, alpha(pal.accent, 0.5));
      band((v) => v.good, (v) => v.good + v.bad, alpha(pal.laser, 0.6));
      band((v) => v.good + v.bad, () => 1, alpha(pal.muted, 0.55));
      p.axes({ xlabel: 'Kantenlänge a in mm', ylabel: 'Anteil der Waferfläche in %', xticks: [1, 5, 10, 15, 20, 25, 30] });
      label(ctx, t('gute Chips'), p.x + 12, p.Y(12), { color: pal.text, bold: true, size: 12 });
      if (share(28).bad > 0.2) label(ctx, t('defekte Chips'), p.x + p.w - 8, p.Y(100 * (share(28).good + share(28).bad * 0.5)) + 4, { color: pal.text, bold: true, size: 12, align: 'right' });
      if (share(2).street > 0.12) label(ctx, t('Sägestraßen'), p.X(2.2), p.y + 15, { color: pal.text, bold: true, size: 12 });
      p.vline(a, { color: pal.text, dash: [], width: 2.2 });
      p.dot(a, 100 * share(a).good, { color: pal.accent, r: 6 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Aufteilung der Waferfläche in gute Chips, defekte Chips und Sägestraßen über der Chipgröße'));
  scrub(pView.canvas, (px) => {
    if (!plot) return;
    a = Math.round(clamp(plot.inv(px), 2, 33) * 2) / 2;
    ctrls[0].set(a);
    update();
  });

  const out = readouts();
  const size = segmented([{ id: '200', label: 'Wafer 200 mm' }, { id: '300', label: 'Wafer 300 mm' }], String(d), (id) => { d = Number(id); update(); });
  const ctrls = [
    control({ label: 'Kantenlänge des Chips a', unit: 'mm', min: 2, max: 33, value: a, step: 0.5, onInput: (v) => { a = v; update(); } }),
    control({ label: 'Breite der Sägestraße s', unit: 'µm', min: 10, max: 200, value: s, step: 5, onInput: (v) => { s = v; update(); } }),
    control({ label: 'Defektdichte D₀ (frei gewählt)', unit: '1/cm²', min: 0.01, max: 1, value: D0, log: true, fmt: (v) => `${num(v, 2)}/cm²`, onInput: (v) => { D0 = v; update(); } }),
  ];
  const again = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => { seed += 1; update(); } }, t('Neuer Wafer'));

  function update() {
    map = dieMap(d, a, s / 1000);
    const rnd = random(seed);
    const count = Math.round(D0 * Math.PI * (d / 20) ** 2);
    spots = [];
    hit = new Set();
    const known = new Set(map.cells.map((c) => c.join()));
    for (let i = 0; i < count; i += 1) {
      const r = (d / 2) * Math.sqrt(rnd());
      const phi = 2 * Math.PI * rnd();
      const x = r * Math.cos(phi);
      const y = r * Math.sin(phi);
      spots.push([x, y]);
      const key = [Math.floor((x - map.ox) / map.p), Math.floor((y - map.oy) / map.p)].join();
      if (known.has(key)) hit.add(key);
    }
    const p = a + s / 1000;
    out.update([
      { label: 'Ganze Chips (gezählt)', value: num(map.cells.length, 5), tone: 'accent' },
      { label: 'Obergrenze N_max', value: num(Math.floor((Math.PI * d * d) / (4 * p * p)), 5) },
      { label: 'Ausbeute, dieser Wafer', value: `${num((100 * (map.cells.length - hit.size)) / (map.cells.length || 1), 3)} %` },
      { label: 'Ausbeute im Mittel', value: `${num(100 * Math.exp(-((a / 10) ** 2) * D0), 3)} %`, tone: 'accent' },
    ]);
    view.redraw();
    pView.redraw();
  }
  update();

  root.append(
    group(box, ctrls[0].el, ctrls[1].el, ctrls[2].el, size, again, pBox, out.el),
    note('Annahmen: quadratische Chips, 3 mm Rand unbenutzbar, Defekte zufällig verteilt, jeder Defekt macht einen Chip unbrauchbar. Straßen unter etwa 1 mm sind auf der Karte breiter gezeichnet, als sie sind.'),
  );
}
