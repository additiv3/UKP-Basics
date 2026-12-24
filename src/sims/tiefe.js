// Milling a deep pocket: the floor leaves the focus, the spot grows, the fluence falls. With and without refocusing.
// Depths in units of the Rayleigh length. The pulse energy and the raster stay the same, only the spot on the floor changes.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, animate, control, segmented, readouts, group, note, label, niceMax, tween, Plot, alpha, clamp } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = [
  'w(z)=w_0\\sqrt{1+\\Big(\\frac{z}{z_\\mathrm{R}}\\Big)^2},\\qquad F(z)=\\frac{F}{1+(z/z_\\mathrm{R})^2}',
];
export const aufgaben = [
  'Starte weit über dem Optimum, etwa bei $F/F_\\mathrm{th}=40$: Warum trägt eine Überfahrt in der Tiefe zuerst mehr ab als oben? (Dieselbe Energie verteilt sich auf mehr Fläche. Die Fluenz rutscht zum Optimum $e^2F_\\mathrm{th}$, der Abtrag wird effizienter.)',
  'Lass den Fokus oben und fahre immer weiter: Wo ist Schluss? (Dort, wo die Fluenz am Boden auf die Schwelle fällt, also bei $z=z_\\mathrm{R}\\sqrt{F/F_\\mathrm{th}-1}$.)',
  'Halbiere $w_0$ und beobachte die Rayleighlänge: Um wie viel früher musst du nachstellen? ($z_\\mathrm{R}\\propto w_0^2$: Sie fällt auf ein Viertel.)',
];

/** Rayleigh length in µm of an ideal beam, w0 in µm, wavelength in nm. */
export const rayleigh = (w0, lam) => (Math.PI * w0 * w0) / (lam * 1e-3);

/** Removal of one pass in units of delta at the distance z (in z_R) from the focus. ratio: F/F_th in the focus, n2d: pulses per focal area. */
export function removal(ratio, n2d, z) {
  const s = 1 + z * z;
  return ratio > s ? (n2d / 4) * s * Math.log(ratio / s) ** 2 : 0;
}

/** Depth after 0, 1, 2 ... passes in units of z_R. d: delta/z_R, every: refocus after so many passes (0 = never). */
export function mill({ ratio, n2d, d, passes, every }) {
  const depth = [0];
  const foci = [0];
  let focus = 0;
  for (let i = 0; i < passes; i += 1) {
    if (every && i % every === 0) focus = depth[i];
    foci.push(focus);
    depth.push(depth[i] + d * removal(ratio, n2d, depth[i] - focus));
  }
  return { depth, foci };
}

/** Deepest point a beam focused on the surface can reach, in units of z_R. */
export const limit = (ratio) => Math.sqrt(Math.max(0, ratio - 1));

const E2 = Math.E ** 2;

export function mount(root) {
  let ratio = 20;
  let w0 = 10; // µm
  let lam = 1030; // nm
  let delta = 100; // nm
  let n2d = 12; // pulses per focal area and pass
  let passes = 120;
  let every = 0;
  let cancel = null;
  let run = null; // result of mill()
  let sweep = 0;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 1.16,
    draw(ctx, W, H, pal) {
      const zR = rayleigh(w0, lam);
      const z = run.depth[passes] * zR; // µm
      const focus = run.foci[passes] * zR;
      const halo = pal.surface2;

      /* pocket in cross-section with the beam */
      const top = Math.round(H * 0.17); // surface of the sample
      const bottom = Math.round(H * 0.56);
      const zmax = niceMax(Math.max(z * 1.25, 0.6 * zR));
      const Y = (v) => top + (v / zmax) * (bottom - 14 - top);
      const [xl, xr] = [W * 0.17, W * 0.83];
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.lineTo(xl, top);
      ctx.lineTo(xl + 5, Y(z));
      ctx.lineTo(xr - 5, Y(z));
      ctx.lineTo(xr, top);
      ctx.lineTo(W, top);
      ctx.lineTo(W, bottom);
      ctx.lineTo(0, bottom);
      ctx.closePath();
      ctx.fillStyle = pal.grid;
      ctx.fill();
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const px = 11; // px for w0
      const radius = (v) => px * Math.sqrt(1 + ((v - focus) / zR) ** 2);
      const wFloor = radius(z);
      const cx = W / 2 + Math.sin(sweep) * Math.max(0, (xr - xl) / 2 - 8 - wFloor);
      const local = ratio / (1 + ((z - focus) / zR) ** 2);
      ctx.beginPath();
      const z0 = (-top / (bottom - 14 - top)) * zmax; // upper rim of the canvas
      for (let i = 0; i <= 40; i += 1) ctx.lineTo(cx - radius(z0 + ((z - z0) * i) / 40), Y(z0 + ((z - z0) * i) / 40));
      for (let i = 40; i >= 0; i -= 1) ctx.lineTo(cx + radius(z0 + ((z - z0) * i) / 40), Y(z0 + ((z - z0) * i) / 40));
      ctx.closePath();
      ctx.fillStyle = alpha(pal.laser, 0.3);
      ctx.fill();
      ctx.strokeStyle = alpha(pal.laser, 0.8);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // spot on the floor: colour tells on which side of the optimum it is
      const tone = local <= 1 ? pal.muted : local < E2 / 2.5 ? pal.warm : local > E2 * 2.5 ? pal.laser : pal.ok;
      ctx.strokeStyle = tone;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - wFloor, Y(z));
      ctx.lineTo(cx + wFloor, Y(z));
      ctx.stroke();
      ctx.lineCap = 'butt';
      // focus plane
      if (Y(focus) > 4) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(xl + 8, Y(focus));
        ctx.lineTo(xr - 8, Y(focus));
        ctx.stroke();
        ctx.restore();
      }
      label(ctx, t('Fokusebene'), W - 6, Math.min(Y(focus), bottom - 18) - 6, { color: pal.accent, bold: true, size: 11, align: 'right', halo });
      label(ctx, `F/F_th = ${num(local, 3)}`, 8, bottom - 8, { color: pal.text, bold: true, size: 12, halo: pal.grid });
      label(ctx, `${t('Tiefe')} ${si(z * 1e-6, 'm')}`, W - 8, bottom - 8, { color: pal.text, bold: true, size: 12, align: 'right', halo: pal.grid });
      label(ctx, t('Tasche im Schnitt'), 8, 16, { color: pal.muted, bold: true, size: 11, halo });

      /* depth over passes */
      const y0 = bottom + 32;
      const xmax = niceMax(Math.max(10, passes));
      const flat = (delta * 1e-3 * n2d * Math.log(ratio) ** 2) / 4; // µm per pass in focus
      const ymax = niceMax(Math.max(z, flat * passes) * 1.1);
      const p = new Plot(ctx, pal, { x: 44, y: y0, w: W - 56, h: H - y0 - 38 }, { xmin: 0, xmax, ymin: 0, ymax });
      p.axes({ xlabel: 'Überfahrten', ylabel: 'Tiefe in µm' });
      p.curve((n) => flat * n, { color: pal.ok, width: 2, dash: [6, 5] });
      const lim = limit(ratio) * zR;
      if (!every && lim < ymax) p.hline(lim, { color: pal.warm, label: 'Grenze ohne Nachstellen', labelSide: 'right' });
      p.clip(() => {
        ctx.beginPath();
        run.depth.slice(0, passes + 1).forEach((d, i) => ctx.lineTo(p.X(i), p.Y(d * zR)));
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.stroke();
      });
      p.dot(passes, z, { color: pal.accent });
      label(ctx, t('immer im Fokus'), p.x + 8, p.y + 15, { color: pal.ok, bold: true, size: 11.5, halo });
      label(ctx, t('dein Weg'), p.x + 8, p.y + 30, { color: pal.accent, bold: true, size: 11.5, halo });
    },
  });
  view.canvas.setAttribute('aria-label', t('Tasche im Schnitt mit dem Strahl und seiner Fokusebene, darunter die Tiefe über der Zahl der Überfahrten'));
  animate(view.canvas, (dt) => {
    sweep += dt * 1.6;
    view.redraw();
  });

  const out = readouts();
  const passCtl = control({ label: 'Überfahrten', unit: '', min: 1, max: 1500, value: passes, log: true, fmt: (v) => num(Math.round(v), 4), onInput: (v) => { cancel?.(); passes = Math.max(1, Math.round(v)); update(); } });
  const ctrls = [
    control({ label: 'F / F_th im Fokus', unit: '', min: 1.5, max: 60, value: ratio, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { ratio = v; update(); } }),
    control({ label: 'Strahlradius w₀', unit: 'µm', min: 3, max: 40, value: w0, log: true, onInput: (v) => { w0 = v; update(); } }),
    control({ label: 'Pulse pro Stelle je Überfahrt N₂D', unit: '', min: 1, max: 100, value: n2d, log: true, onInput: (v) => { n2d = v; update(); } }),
    control({ label: 'Eindringtiefe δ (frei gewählt)', unit: 'nm', min: 10, max: 1000, value: delta, log: true, onInput: (v) => { delta = v; update(); } }),
  ];
  const refocus = segmented([{ id: '0', label: 'nie' }, { id: '50', label: 'alle 50' }, { id: '10', label: 'alle 10' }, { id: '1', label: 'jedes Mal' }], String(every), (id) => { every = Number(id); update(); });
  const waves = segmented([{ id: '1030', label: '1030 nm' }, { id: '515', label: '515 nm' }, { id: '343', label: '343 nm' }], String(lam), (id) => { lam = Number(id); update(); });
  const play = h('button', { type: 'button', class: 'btn btn-ghost btn-slim', onClick: () => {
    const goal = Math.max(passes, 60);
    cancel?.();
    cancel = tween(3200, (u) => {
      passes = Math.max(1, Math.round(goal * u));
      passCtl.set(passes);
      update();
    });
  } }, t('Überfahrten abspielen'));

  function update() {
    const zR = rayleigh(w0, lam);
    run = mill({ ratio, n2d, d: (delta * 1e-3) / zR, passes, every });
    const z = run.depth[passes];
    const off = z - run.foci[passes];
    const local = ratio / (1 + off * off);
    const rel = removal(ratio, n2d, off) / removal(ratio, n2d, 0);
    out.update([
      { label: 'Tiefe', value: si(z * zR * 1e-6, 'm'), tone: 'accent' },
      { label: 'Rayleighlänge z_R', value: si(zR * 1e-6, 'm') },
      { label: 'F / F_th am Boden', value: num(local, 3), tone: local <= 1 ? 'warn' : 'ok' },
      { label: 'Strahlradius am Boden', value: si(w0 * Math.sqrt(1 + off * off) * 1e-6, 'm') },
      { label: 'Nächste Überfahrt (im Fokus = 100 %)', value: `${num(clamp(rel, 0, 99) * 100, 3)} %`, tone: rel < 0.5 ? 'warn' : '' },
      { label: 'Grenze ohne Nachstellen', value: si(limit(ratio) * zR * 1e-6, 'm') },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, h('span', { class: 'calc-label' }, t('Fokus nachstellen')), refocus, passCtl.el, h('div', { class: 'btn-row' }, play), ...ctrls.map((c) => c.el), h('span', { class: 'calc-label' }, t('Wellenlänge')), waves, out.el),
    note('Idealer Strahl (M² = 1). Ein echtes M² verkürzt die Rayleighlänge um denselben Faktor. Abschattung an der Wand, Debris und Inkubation fehlen.'),
  );
}
