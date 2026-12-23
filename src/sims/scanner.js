// Galvo scanner: a tilting mirror moves the focus. Behind a simple lens the focus runs on a curved surface and leaves the
// workpiece; an f-theta lens keeps it on the plane and makes the position proportional to the angle.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, animate, control, readouts, segmented, group, note, label, scrub, clamp, niceMax, reducedMotion, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Scanner mit und ohne f-Theta-Linse', kurz: 'Ein Spiegel kippt, der Fokus wandert. Bleibt er auf dem Werkstück?' };
export const formel = ['x=f\\,\\theta\\,,\\qquad w_0=\\frac{M^2\\lambda f}{\\pi w_\\mathrm{in}}'];
export const aufgaben = [
  'Wähle die einfache Linse und schau auf den Feldrand: Warum bricht die Fluenz ein? (Der Fokus liegt auf einer gekrümmten Fläche über dem Werkstück, dort ist der Strahl schon wieder breit.)',
  'Verdopple $f$: Was passiert mit Feldgröße und Fokusradius? (Beide verdoppeln sich. Die Mittelfluenz sinkt auf ein Viertel.)',
  'Wie bekommst du ein großes Feld und trotzdem einen kleinen Fokus? (Strahl vor dem Scanner aufweiten: größeres $w_\\mathrm{in}$.)',
];

const LAM = 1.03e-3; // mm
const M2 = 1.2; // beam quality, as in the worked example
const MAX = 15; // degrees, largest optical deflection shown

/** Spot radius in the focus (mm) for focal length f and input radius win (mm). */
export const spot = (f, win) => (M2 * LAM * f) / (Math.PI * win);
/** Distance between focus and workpiece along the beam behind a simple lens, in mm. */
export const defocus = (f, deg) => f * (1 / Math.cos((deg * Math.PI) / 180) - 1);
/** Beam radius on the workpiece in units of w0. */
export function widening(f, win, deg, simple) {
  if (!simple) return 1;
  const w0 = spot(f, win);
  return Math.hypot(1, defocus(f, deg) / ((Math.PI * w0 * w0) / (M2 * LAM)));
}

export function mount(root) {
  let f = 160; // mm
  let win = 5; // mm
  let deg = 8;
  let simple = true;
  let auto = !reducedMotion();
  let phase = 0.6;

  const rad = (d) => (d * Math.PI) / 180;
  const pos = (d) => f * (simple ? Math.tan(rad(d)) : rad(d)); // mm

  const box = h('div', { class: 'sim-canvas-box' });
  let geo = null;
  const view = canvasView(box, {
    aspect: 0.74,
    draw(ctx, W, H, pal) {
      const cx = W / 2;
      const yM = 36;
      const yL = H * 0.37;
      const yW = H - 40;
      const reach = W / 2 - 34; // px at the largest angle; angles are drawn larger than they are
      const u = deg / MAX;
      const xL = cx + u * reach * 0.36;
      const xW = cx + (u * reach * pos(deg)) / (f * rad(deg) || 1);
      geo = { cx, reach };
      const wb = 3 + win * 1.7; // half width of the beam in px
      // workpiece
      ctx.fillStyle = alpha(pal.accent, 0.18);
      ctx.fillRect(16, yW, W - 32, 22);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, yW);
      ctx.lineTo(W - 16, yW);
      ctx.stroke();
      label(ctx, t('Werkstück'), 22, yW + 16, { color: pal.text, size: 11.5, weight: 600 });
      // surface on which the focus runs
      const lift = (v) => (simple ? 34 * v * v : 0);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.violet;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -20; i <= 20; i += 1) ctx[i > -20 ? 'lineTo' : 'moveTo'](cx + (i / 20) * reach, yW - lift(i / 20));
      ctx.stroke();
      ctx.restore();
      label(ctx, t('Bahn des Fokus'), W - 16, yW - (simple ? 40 : 7), { color: pal.violet, size: 11.5, bold: true, align: 'right', halo: pal.surface2 });
      // incoming beam and beam between mirror and lens
      ctx.fillStyle = alpha(pal.laser, 0.4);
      ctx.fillRect(0, yM - wb, cx, 2 * wb);
      const quad = (xa, ya, wa, xb, yb, wb2, a = 0.4) => {
        ctx.fillStyle = alpha(pal.laser, a);
        ctx.beginPath();
        ctx.moveTo(xa - wa, ya);
        ctx.lineTo(xb - wb2, yb);
        ctx.lineTo(xb + wb2, yb);
        ctx.lineTo(xa + wa, ya);
        ctx.closePath();
        ctx.fill();
      };
      quad(cx, yM, wb, xL, yL, wb);
      // behind the lens: converge to the focus, then open again
      const yF = yW - lift(u);
      const k = (yF - yL) / (yW - yL);
      const xF = xL + (xW - xL) * k;
      quad(xL, yL, wb, xF, yF, 1.2, 0.5);
      if (yW - yF > 0.5) quad(xF, yF, 1.2, xW, yW, 1.2 + (wb * (yW - yF)) / (yF - yL), 0.5);
      // lens
      ctx.fillStyle = alpha(pal.accent, 0.3);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.8;
      const lw = reach * 0.36 + 34;
      if (simple) {
        ctx.beginPath();
        ctx.moveTo(cx - lw, yL);
        ctx.quadraticCurveTo(cx, yL - 24, cx + lw, yL);
        ctx.quadraticCurveTo(cx, yL + 24, cx - lw, yL);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        for (const [dy, bow, s] of [[-11, 8, 0.82], [0, 5, 0.92], [11, 9, 1]]) {
          ctx.beginPath();
          ctx.moveTo(cx - lw * s, yL + dy - 3);
          ctx.quadraticCurveTo(cx, yL + dy - 3 + bow, cx + lw * s, yL + dy - 3);
          ctx.lineTo(cx + lw * s, yL + dy + 3);
          ctx.quadraticCurveTo(cx, yL + dy + 3 + bow * 1.4, cx - lw * s, yL + dy + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      label(ctx, simple ? t('einfache Linse') : t('f-Theta-Linse'), W - 14, yL - 16, { color: pal.accent, size: 11.5, bold: true, align: 'right', halo: pal.surface2 });
      // mirror: turns by half the deflection
      ctx.save();
      ctx.translate(cx, yM);
      ctx.rotate(-Math.PI / 4 - Math.atan((xL - cx) / (yL - yM)) / 2);
      ctx.fillStyle = pal.text;
      ctx.fillRect(-26, -3, 52, 6);
      ctx.restore();
      label(ctx, t('Spiegel'), cx + 30, yM - 14, { color: pal.text, size: 11.5, weight: 600 });
      label(ctx, `θ = ${num(deg, 2)}°`, cx + 30, yM + 2, { color: pal.text, size: 12.5, bold: true });
    },
  });
  view.canvas.setAttribute('aria-label', t('Laserstrahl trifft auf einen Scannerspiegel, läuft durch eine Linse und trifft auf das Werkstück; gestrichelt die Bahn des Fokus'));

  let plot = null;
  const pBox = h('div', { class: 'sim-canvas-box' });
  const pView = canvasView(pBox, {
    aspect: 0.48,
    draw(ctx, W, H, pal) {
      const xm = niceMax(f * rad(MAX));
      const p = new Plot(ctx, pal, { x: 42, y: 24, w: W - 58, h: H - 62 }, { xmin: -xm, xmax: xm, ymin: 0, ymax: 110 });
      plot = p;
      p.axes({ xlabel: 'Position x auf dem Werkstück in mm', ylabel: 'Mittelfluenz (Feldmitte = 100 %)', yticks: [0, 50, 100] });
      const rel = (x, s) => {
        const d = (s ? Math.atan(x / f) : x / f) * (180 / Math.PI);
        return Math.abs(d) <= MAX ? 100 / widening(f, win, d, s) ** 2 : NaN;
      };
      p.curve((x) => rel(x, !simple), { color: pal.soft, width: 2, steps: 300 });
      p.curve((x) => rel(x, simple), { color: pal.laser, width: 3, steps: 300 });
      label(ctx, simple ? t('f-Theta-Linse') : t('einfache Linse'), p.x + p.w - 8, p.Y(simple ? 100 : 22) + (simple ? 15 : 0), { color: pal.muted, size: 11.5, weight: 600, align: 'right', halo: pal.surface2 });
      p.dot(pos(deg), 100 / widening(f, win, deg, simple) ** 2, { color: pal.accent, r: 6.5 });
    },
  });
  pView.canvas.setAttribute('aria-label', t('Mittelfluenz über der Position im Scanfeld: mit f-Theta-Linse konstant, mit einfacher Linse zum Rand hin stark abfallend'));

  const hold = (d) => {
    auto = false;
    play.hidden = false;
    deg = clamp(d, -MAX, MAX);
    angle.set(deg);
    update();
  };
  scrub(view.canvas, (px) => geo && hold(((px - geo.cx) / geo.reach) * MAX));
  scrub(pView.canvas, (px) => plot && hold((plot.inv(px) / f) * (180 / Math.PI)));

  const play = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', hidden: auto, onClick: () => { auto = true; play.hidden = true; } }, t('Scan abspielen'));
  const out = readouts();
  const lens = segmented([{ id: 'simple', label: 'einfache Linse' }, { id: 'ftheta', label: 'f-Theta-Linse' }], 'simple', (id) => { simple = id === 'simple'; update(); });
  const angle = control({ label: 'Ablenkwinkel θ (optisch)', unit: '°', min: -MAX, max: MAX, value: deg, step: 0.1, onInput: (v) => { auto = false; play.hidden = false; deg = v; update(); } });
  const ctrls = [
    control({ label: 'Brennweite f', unit: 'mm', min: 50, max: 500, value: f, log: true, onInput: (v) => { f = v; update(); } }),
    control({ label: 'Strahlradius vor der Linse w_in', unit: 'mm', min: 1, max: 10, value: win, step: 0.1, onInput: (v) => { win = v; update(); } }),
  ];

  function update() {
    const w0 = spot(f, win) * 1000;
    const wide = widening(f, win, deg, simple);
    out.update([
      { label: 'Position x', value: `${num(pos(deg), 3)} mm` },
      { label: 'Fokusradius w₀', value: `${num(w0, 3)} µm`, tone: 'accent' },
      { label: 'Strahlradius am Werkstück', value: `${num(w0 * wide, 3)} µm`, tone: wide > 1.1 ? 'warn' : '' },
      { label: 'Mittelfluenz zur Feldmitte', value: `${num(100 / wide ** 2, 3)} %`, tone: wide > 1.1 ? 'warn' : 'ok' },
    ]);
    view.redraw();
    pView.redraw();
  }
  update();
  animate(view.canvas, (dt) => {
    if (!auto) return;
    phase += dt * 0.9;
    deg = MAX * Math.sin(phase);
    angle.set(deg);
    update();
  });

  root.append(
    group(box, lens, play, angle.el, pBox, ...ctrls.map((c) => c.el), out.el),
    note('Gerechnet mit λ = 1030 nm und M² = 1,2 wie im Rechenbeispiel. Winkel und Bahn des Fokus sind im Bild stark überhöht. Echte f-Theta-Linsen haben kleine Restfehler, die hier fehlen.'),
  );
}
