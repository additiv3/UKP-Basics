// Area ablation: a pocket built from single craters, pass by pass. Height map, cross-section, depth per pass and texture of the floor.
// Every pulse removes z(r) = delta * ln(F(r)/F_th) = delta * (ln(F/F_th) - 2 r²/w0²) and the craters add up.
// Lengths in units of w0, depths in units of delta. Only F/F_th enters, so the definition of the fluence does not matter.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, segmented, readouts, group, note, heatmap, ramp, label, niceMax, tween, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = [
  '\\Delta z=\\frac{V_\\mathrm{p}}{\\Delta x\\,h}=\\frac{\\pi}{4}\\,\\frac{\\delta\\,w_0^2}{\\Delta x\\,h}\\,\\ln^2\\frac{F}{F_\\mathrm{th}}',
];
export const aufgaben = [
  'Vergrößere nur den Hatch $h$ von 8 auf 16 µm: Was passiert mit der Tiefe und was mit dem Boden? (Die Tiefe pro Überfahrt halbiert sich. Zwischen den Spuren bleiben Stege stehen, $Sa$ steigt stark.)',
  'Verdopple bei gleichem Raster die Überfahrten: Wie ändern sich Tiefe und $Sa$? (Beide verdoppeln sich. Jede Überfahrt trifft dieselben Stellen, also wächst das Muster mit.)',
  'Stelle auf „Versetzt“ oder „Gedreht“ um: Warum wird der Boden glatter, obwohl die Tiefe gleich bleibt? (Die Dosis ist dieselbe, aber jede zweite Überfahrt trägt dort ab, wo die erste Stege gelassen hat.)',
];

const RES = 11; // cells per w0
const WIN = { w: 13, h: 7 }; // window in w0
const FIELD = 9; // width of the scanned field; it runs on above and below the window

/** Depth per pass in units of delta: crater volume over the area that belongs to one pulse. p, q: pulse pitch and hatch in w0. */
export const depthPerPass = (ratio, p, q) => (ratio > 1 ? ((Math.PI / 4) * Math.log(ratio) ** 2) / (p * q) : 0);

/** Depth map of one pass. Tracks run from top to bottom, with `turned` from left to right; `off` shifts the raster by that part of its pitch. */
function passMap({ ratio, p, q, turned = false, off = 0 }) {
  const cols = Math.round(WIN.w * RES);
  const rows = Math.round(WIN.h * RES);
  const z = new Float32Array(cols * rows);
  const L = Math.log(ratio);
  if (L <= 0) return { cols, rows, z };
  // very dense pulses are bundled: the raster stays far finer than a crater
  const kp = Math.max(1, Math.floor(0.12 / p));
  const kq = Math.max(1, Math.floor(0.12 / q));
  const [sx, sy] = turned ? [p * kp, q * kq] : [q * kq, p * kp];
  const R = Math.sqrt(L / 2); // crater radius
  const n = Math.floor(FIELD / sx + 1e-9);
  const x0 = (WIN.w - n * sx) / 2 + off * sx;
  for (let yc = (off - 1 - Math.ceil(R / sy)) * sy; yc < WIN.h + R; yc += sy) {
    const j0 = Math.max(0, Math.ceil((yc - R) * RES - 0.5));
    const j1 = Math.min(rows - 1, Math.floor((yc + R) * RES - 0.5));
    for (let i = 0; i <= n - (off ? 1 : 0); i += 1) {
      const xc = x0 + i * sx;
      const i0 = Math.max(0, Math.ceil((xc - R) * RES - 0.5));
      const i1 = Math.min(cols - 1, Math.floor((xc + R) * RES - 0.5));
      for (let j = j0; j <= j1; j += 1) {
        const c = L - 2 * ((j + 0.5) / RES - yc) ** 2;
        if (c <= 0) continue;
        for (let k = i0; k <= i1; k += 1) {
          const d = c - 2 * ((k + 0.5) / RES - xc) ** 2;
          if (d > 0) z[j * cols + k] += d * kp * kq;
        }
      }
    }
  }
  return { cols, rows, z };
}

const INNER = Math.ceil(((WIN.w - FIELD) / 2 + 1.7) * RES); // columns next to the walls are left out

/** Mean depth, Sa and Sq of the floor without the walls. */
export function floorStats({ cols, rows, z }) {
  let sum = 0;
  let abs = 0;
  let sq = 0;
  const each = (fn) => {
    for (let j = 0; j < rows; j += 1) for (let i = INNER; i < cols - INNER; i += 1) fn(z[j * cols + i]);
  };
  each((v) => { sum += v; });
  const n = rows * (cols - 2 * INNER);
  const mean = sum / n;
  each((v) => {
    abs += Math.abs(v - mean);
    sq += (v - mean) ** 2;
  });
  return { mean, sa: abs / n, sq: Math.sqrt(sq / n) };
}

/** Floor after `passes` passes. mode: 'gleich' (same raster), 'versetzt' (every second pass half a pitch off), 'gedreht' (every second pass turned by 90°). */
export function pocket({ ratio, p, q, passes, mode }) {
  const a = passMap({ ratio, p, q });
  if (mode === 'gleich') return { ...a, z: a.z.map((v) => v * passes) };
  const b = passMap({ ratio, p, q, ...(mode === 'gedreht' ? { turned: true } : { off: 0.5 }) });
  const [na, nb] = [Math.ceil(passes / 2), Math.floor(passes / 2)];
  return { ...a, z: a.z.map((v, i) => na * v + nb * b.z[i]) };
}

export function mount(root) {
  let ratio = 5;
  let dx = 6; // µm
  let hatch = 12; // µm
  let w0 = 10; // µm
  let delta = 100; // nm
  let passes = 10;
  let mode = 'gleich';
  let cancel = null;
  let map = null;
  let stats = null;
  let heat = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 1.06,
    draw(ctx, W, H, pal) {
      const s = W / WIN.w; // px per w0
      const mapH = Math.round(WIN.h * s);
      const { cols, rows, z } = map;
      const halo = pal.surface2;

      /* height map, lit from the left */
      const col = ramp(pal);
      const top = Math.max(1e-9, 1.4 * stats.mean);
      heat ??= heatmap(cols, rows);
      const colour = (k) => {
        const i = k % cols;
        const gx = (z[k - (i > 0 ? 1 : 0)] - z[k + (i < cols - 1 ? 1 : 0)]) * RES * 0.5;
        const gy = ((z[k - cols] ?? z[k]) - (z[k + cols] ?? z[k])) * RES * 0.5;
        const g = (gx + 0.5 * gy) / (4 + 0.25 * stats.mean);
        const light = 1 + (0.5 * g) / Math.sqrt(1 + g * g);
        return col(0.1 + 0.62 * Math.min(1, z[k] / top)).map((c) => Math.min(255, c * light + 6));
      };
      heat.paint(ctx, { x: 0, y: 0, w: W, h: mapH }, colour, (i, j) => j * cols + i);
      label(ctx, t('Höhenkarte von oben'), 8, 17, { color: pal.text, bold: true, size: 11.5, halo });
      const bar = [5, 10, 20, 50, 100, 200].find((b) => (b / w0) * s > W * 0.12) ?? 200;
      ctx.fillStyle = pal.text;
      ctx.fillRect(W - 10 - (bar / w0) * s, mapH - 12, (bar / w0) * s, 3);
      label(ctx, `${bar} µm`, W - 10, mapH - 17, { color: pal.text, bold: true, size: 11, align: 'right', halo });
      const yCut = mapH / 2;
      ctx.save();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, yCut);
      ctx.lineTo(W, yCut);
      ctx.stroke();
      ctx.restore();

      /* cross-section along the dashed line */
      const cut = z.subarray(Math.floor(rows / 2) * cols, (Math.floor(rows / 2) + 1) * cols);
      const zoomH = Math.round(H * 0.19);
      const y0 = mapH + 24;
      const y1 = H - zoomH - 26;
      const zmax = niceMax(Math.max(1e-9, 1.12 * Math.max(...cut)));
      const Y = (v) => y0 + (v / zmax) * (y1 - y0);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      cut.forEach((v, i) => ctx.lineTo(((i + 0.5) / cols) * W, Y(v)));
      ctx.lineTo(W, y0);
      ctx.lineTo(W, y1 + 12);
      ctx.lineTo(0, y1 + 12);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      label(ctx, t('Schnitt quer zu den Spuren'), 8, y0 - 7, { color: pal.muted, bold: true, size: 11 });
      if (stats.mean > 0) label(ctx, si(depthPerPass(ratio, dx / w0, hatch / w0) * passes * delta * 1e-9, 'm'), W / 2, Y(stats.mean) - 7, { color: pal.text, bold: true, size: 12, align: 'center', halo });

      /* the floor alone, stretched */
      const yz = H - zoomH - 6;
      const mid = yz + zoomH / 2 + 5;
      const range = Math.max(1e-6, niceMax(Math.max(3 * stats.sq, 1e-4)));
      const floor = cut.subarray(INNER, cols - INNER);
      ctx.fillStyle = alpha(pal.accent, 0.1);
      ctx.fillRect(0, yz, W, zoomH + 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, yz, W, zoomH + 6);
      ctx.clip();
      ctx.strokeStyle = pal.soft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(W, mid);
      ctx.stroke();
      ctx.beginPath();
      floor.forEach((v, i) => {
        const px = (i / (floor.length - 1)) * W;
        const py = mid + ((v - stats.mean) / range) * (zoomH / 2 - 8);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
      label(ctx, t('Boden, vergrößert'), 8, yz + 14, { color: pal.accent, bold: true, size: 11, halo });
      label(ctx, `± ${si(range * delta * 1e-9, 'm')}`, W - 8, yz + 14, { color: pal.accent, bold: true, size: 11, align: 'right', halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Höhenkarte einer abgetragenen Fläche, darunter der Schnitt quer zu den Spuren und der vergrößerte Boden'));

  const out = readouts();
  const passCtl = control({ label: 'Überfahrten', unit: '', min: 1, max: 60, value: passes, step: 1, fmt: (v) => num(v, 3), onInput: (v) => { cancel?.(); passes = Math.round(v); update(); } });
  const ctrls = [
    control({ label: 'Pulsabstand Δx', unit: 'µm', min: 1, max: 30, value: dx, log: true, onInput: (v) => { dx = v; update(); } }),
    control({ label: 'Spurabstand (Hatch) h', unit: 'µm', min: 1, max: 30, value: hatch, log: true, onInput: (v) => { hatch = v; update(); } }),
    passCtl,
    control({ label: 'Mittelfluenz F / Schwelle F_th', unit: '', min: 1.2, max: 30, value: ratio, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { ratio = v; update(); } }),
    control({ label: 'Strahlradius w₀', unit: 'µm', min: 4, max: 40, value: w0, log: true, onInput: (v) => { w0 = v; update(); } }),
    control({ label: 'Eindringtiefe δ (frei gewählt)', unit: 'nm', min: 10, max: 1000, value: delta, log: true, onInput: (v) => { delta = v; update(); } }),
  ];
  const raster = segmented([{ id: 'gleich', label: 'Gleiches Raster' }, { id: 'versetzt', label: 'Versetzt' }, { id: 'gedreht', label: 'Gedreht' }], mode, (id) => { mode = id; update(); });
  const play = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    const goal = Math.max(passes, 12);
    cancel?.();
    cancel = tween(2600, (u) => {
      passes = Math.max(1, Math.round(1 + (goal - 1) * u));
      passCtl.set(passes);
      update();
    });
  } }, t('Überfahrten abspielen'));

  function update() {
    const [p, q] = [dx / w0, hatch / w0];
    map = pocket({ ratio, p, q, passes, mode });
    stats = floorStats(map);
    const each = depthPerPass(ratio, p, q);
    const part = stats.mean > 0 ? stats.sa / stats.mean : 0;
    out.update([
      { label: 'Tiefe pro Überfahrt Δz', value: si(each * delta * 1e-9, 'm') },
      { label: 'Tiefe gesamt', value: si(each * passes * delta * 1e-9, 'm'), tone: 'accent' },
      { label: 'Sa des Bodens (nur Raster)', value: si(stats.sa * delta * 1e-9, 'm'), tone: part > 0.1 ? 'warn' : 'ok' },
      { label: 'Sa im Verhältnis zur Tiefe', value: `${num(part * 100, 2)} %` },
      { label: 'Pulse pro Stelle je Überfahrt N₂D', value: num(Math.PI / (p * q), 3) },
      { label: 'Kraterdurchmesser', value: si(2 * Math.sqrt(Math.log(ratio) / 2) * w0 * 1e-6, 'm') },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, raster, ...ctrls.map((c) => c.el), h('div', { class: 'btn-row' }, play), out.el),
    note('Das Modell kennt nur das Raster: gleiche Krater, die sich addieren. Echte Böden sind rauer, weil Inkubation, LIPSS, Risse und Debris dazukommen.'),
  );
}
