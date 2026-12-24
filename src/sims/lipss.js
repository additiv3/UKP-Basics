// Ripples (LIPSS) seen from above: direction from the polarisation, period from the wavelength, and what a microscope still resolves.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, segmented, readouts, group, note, heatmap, ramp, label, clamp } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = ['\\Lambda_\\mathrm{LSFL}\\sim\\lambda,\\qquad d_\\mathrm{lat}=0{,}61\\,\\frac{\\lambda_\\mathrm{Mikroskop}}{NA}'];
export const aufgaben = [
  'Dreh die Polarisation um 90°: Was machen die Riffel? (Sie drehen sich mit. An der Riffelrichtung liest du ab, wie die Polarisation auf der Probe lag.)',
  'Wechsle zwischen Metall und Quarzglas: Woran erkennst du den Unterschied? (Auf Metallen und Halbleitern stehen die groben Riffel senkrecht zur Polarisation, auf Quarzglas liegen sie parallel.)',
  'Wähle 343 nm und verkleinere die Apertur des Mikroskops: Ab wann siehst du eine glatte Fläche? (Sobald das Auflösungsvermögen an die Periode heranreicht, hier bei einer NA um 0,7. Die Riffel sind noch da, dein Mikroskop zeigt sie nur nicht.)',
];

/** Smallest resolved distance in nm (Rayleigh criterion). */
export const resolution = (lam, na) => (0.61 * lam) / na;

/** Contrast (0..1) that a microscope keeps of a wave with the given period: transfer function of an ideal objective, zero below λ/(2 NA). */
export function contrast(period, lam, na) {
  const s = lam / (2 * na * period);
  return s < 1 ? (2 / Math.PI) * (Math.acos(s) - s * Math.sqrt(1 - s * s)) : 0;
}

/** Angle of the ripples in degrees for the polarisation angle. */
export const direction = (polar, material) => (material === 'glas' ? polar : polar + 90);

const VIEW = 9000; // nm, width of the picture
const COLS = 200;
const ROWS = 136;
const LAM_MIC = 405; // nm, violet laser of a confocal microscope

export function mount(root) {
  let polar = 90;
  let lam = 1030;
  let material = 'metall';
  let na = 0.95;
  let heat = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.68,
    draw(ctx, W, H, pal) {
      heat ??= heatmap(COLS, ROWS);
      const col = ramp(pal);
      const a = (direction(polar, material) * Math.PI) / 180;
      const [nx, ny] = [Math.sin(a), Math.cos(a)]; // normal of the ripples, screen y points down
      const k = (2 * Math.PI) / lam;
      const cell = VIEW / COLS;
      const seen = contrast(lam, LAM_MIC, na);
      heat.paint(ctx, { x: 0, y: 0, w: W, h: H }, col, (i, j) => {
        const x = (i - COLS / 2) * cell;
        const y = (j - ROWS / 2) * cell;
        // slow bending and forks as in real ripples
        const bend = 0.9 * Math.sin(x / 1900 + y / 2600) + 0.7 * Math.sin(y / 1500 - x / 3100 + 1.3);
        const wave = Math.cos(k * (x * nx + y * ny) + bend);
        const spot = Math.exp(-(x * x + y * y) / (2 * 2900 * 2900));
        const zone = clamp((spot - 0.32) * 5, 0, 1); // ripples only where the fluence is high enough
        return 0.1 + 0.34 * zone + 0.4 * zone * wave * seen;
      });
      /* polarisation */
      const [cx, cy, r] = [40, H - 40, 26];
      const e = (polar * Math.PI) / 180;
      ctx.fillStyle = pal.surface;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.fillStyle = pal.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(e) * r, cy + Math.sin(e) * r);
      ctx.lineTo(cx + Math.cos(e) * r, cy - Math.sin(e) * r);
      ctx.stroke();
      for (const s of [-1, 1]) {
        const [tx, ty] = [cx + s * Math.cos(e) * r, cy - s * Math.sin(e) * r];
        ctx.beginPath();
        ctx.moveTo(tx + s * Math.cos(e) * 5, ty - s * Math.sin(e) * 5);
        ctx.lineTo(tx - s * Math.cos(e) * 5 - Math.sin(e) * 5, ty + s * Math.sin(e) * 5 - Math.cos(e) * 5);
        ctx.lineTo(tx - s * Math.cos(e) * 5 + Math.sin(e) * 5, ty + s * Math.sin(e) * 5 + Math.cos(e) * 5);
        ctx.closePath();
        ctx.fill();
      }
      label(ctx, 'E', cx + r + 13, cy + 4, { color: pal.accent, bold: true, size: 14, halo: pal.surface2 });
      /* scale */
      const bar = (1000 / VIEW) * W;
      ctx.fillStyle = pal.text;
      ctx.fillRect(W - 12 - bar, H - 14, bar, 3);
      label(ctx, '1 µm', W - 12, H - 19, { color: pal.text, bold: true, size: 11, align: 'right', halo: pal.surface2 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Riffel im Laserspot von oben, dazu die Richtung der Polarisation'));

  const out = readouts();
  const kind = segmented([{ id: 'metall', label: 'Metall, Halbleiter' }, { id: 'glas', label: 'Quarzglas' }], material, (id) => { material = id; update(); });
  const waves = segmented([{ id: '1030', label: '1030 nm' }, { id: '515', label: '515 nm' }, { id: '343', label: '343 nm' }], String(lam), (id) => { lam = Number(id); update(); });
  const turn = control({ label: 'Polarisation E', unit: '', min: 0, max: 180, value: polar, step: 1, fmt: (v) => `${num(v, 3)}°`, onInput: (v) => { polar = v; update(); } });
  const lens = control({ label: 'Apertur NA des Mikroskops', unit: '', min: 0.1, max: 0.95, value: na, step: 0.01, fmt: (v) => num(v, 2), onInput: (v) => { na = v; update(); } });

  function update() {
    const d = resolution(LAM_MIC, na);
    const seen = contrast(lam, LAM_MIC, na);
    out.update([
      { label: 'Periode Λ (Größenordnung)', value: si(lam * 1e-9, 'm'), tone: 'accent' },
      { label: 'Riffel zur Polarisation', value: material === 'glas' ? 'parallel' : 'senkrecht' },
      { label: 'Auflösung des Mikroskops', value: si(d * 1e-9, 'm') },
      { label: 'Riffel im Bild', value: seen > 0.4 ? 'gut sichtbar' : seen > 0.09 ? 'schwach' : 'nicht zu sehen', tone: seen > 0.4 ? 'ok' : 'warn' },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, kind, waves, turn.el, lens.el, out.el),
    note('Gezeichnet sind die groben Riffel (LSFL) mit Λ = λ. Gemessene Perioden liegen oft etwas darunter und ändern sich mit Fluenz und Pulszahl. Das Mikroskop arbeitet hier mit 405 nm.'),
  );
}
