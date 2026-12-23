// Qualitative two-temperature model (Anisimov 1974): electrons are heated first, the lattice follows via coupling.
// Dimensionless: temperatures in units of the start temperature T0, lattice heat capacity = 1, heat conduction ignored.
// The two vessels show the same numbers: level = temperature, width = heat capacity, area = energy.
import { h } from '../ui/dom.js';
import { num, si } from '../core/format.js';
import { canvasView, control, readouts, group, note, label, scrub, tween, clamp, Plot, alpha } from './kit.js';
import { t } from '../core/i18n.js';

export const meta = { titel: 'Zwei-Temperatur-Modell', kurz: 'Elektronen heizen sich auf, das Gitter hinkt hinterher' };
export const formel = [
  'C_\\mathrm{e}(T_\\mathrm{e})\\frac{\\partial T_\\mathrm{e}}{\\partial t}=-G\\,(T_\\mathrm{e}-T_\\mathrm{l})+S(t)',
  'C_\\mathrm{l}\\frac{\\partial T_\\mathrm{l}}{\\partial t}=G\\,(T_\\mathrm{e}-T_\\mathrm{l})',
];
export const aufgaben = [
  'Spiele die Zeitlupe ab: Welches Gefäß steigt zuerst, und warum steigt es so hoch? (Das der Elektronen. Es ist schmal, also reicht wenig Energie für eine hohe Temperatur.)',
  'Verlängere den Puls bis über die Kopplungszeit: Was passiert mit dem Temperaturunterschied? (Er bleibt klein, denn die Elektronen geben die Energie schon während des Pulses weiter. Der Prozess wird thermisch.)',
  'Hängt die Endtemperatur des Gitters von der Pulsdauer ab? (In diesem Modell nicht. Sie hängt nur von der absorbierten Energie ab, die Pulsdauer bestimmt den Weg dorthin.)',
];

/** Backward-Euler integration with exact energy conservation (electron energy u = eps*Te^2/2). */
export function simulate({ tau, E, tauEp, eps }) {
  const sigma = (tau * 1e-3) / (2 * Math.sqrt(2 * Math.LN2)); // ps
  const tc = 3.2 * sigma;
  const P = (t) => (E / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-((t - tc) ** 2) / (2 * sigma * sigma));
  let t = 0;
  let U = eps / 2;
  let Tl = 1;
  const rows = [{ t: 1e-4, Te: 1, Tl: 1, P: 0 }];
  const tEnd = 300;
  while (t < tEnd) {
    const dt = t < tc + 4 * sigma ? sigma / 16 : t * 0.015; // fine steps only while the pulse is on
    const Q = dt * P(t + dt / 2); // energy absorbed in this step
    const S = U + Tl + Q;
    let Un = U;
    for (let i = 0; i < 40; i += 1) {
      const Te = Math.sqrt((2 * Math.max(Un, 1e-12)) / eps);
      const F = Un - U - Q + (dt / tauEp) * (Te - S + Un);
      const dF = 1 + (dt / tauEp) * (1 / (eps * Te) + 1);
      const step = F / dF;
      Un -= step;
      if (Math.abs(step) < 1e-12 * Math.max(1, Un)) break;
    }
    U = Math.max(Un, 1e-12);
    Tl = S - U;
    t += dt;
    rows.push({ t, Te: Math.sqrt((2 * U) / eps), Tl, P: P(t) });
  }
  return { rows, tc, sigma };
}

const T0 = 1e-3; // ps, left end of the time axis
const T1 = 300;

export function mount(root) {
  let tau = 100; // fs
  let E = 10; // absorbed energy relative to C_l*T0
  let tauEp = 1; // ps, coupling time
  let eps = 0.01; // electronic heat capacity per Te relative to lattice
  let at = 0.16; // ps, time cursor
  let cancel = null;
  let plot = null;

  let sim = simulate({ tau, E, tauEp, eps });
  let peak = 1;
  let pmax = 1;

  /** Values at the time x, linear between two steps. */
  function state(x) {
    const { rows } = sim;
    let a = 0;
    let b = rows.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (rows[m].t <= x) a = m;
      else b = m;
    }
    const f = clamp((x - rows[a].t) / (rows[b].t - rows[a].t), 0, 1);
    const mix = (k) => rows[a][k] + (rows[b][k] - rows[a][k]) * f;
    return { Te: mix('Te'), Tl: mix('Tl'), P: mix('P') };
  }

  const tankBox = h('div', { class: 'sim-canvas-box' });
  const tank = canvasView(tankBox, {
    aspect: 0.56,
    draw(ctx, W, H, pal) {
      const s = state(at);
      const yb = H - 28;
      const full = H - 64; // px for the highest temperature
      const Y = (T) => yb - (T / (peak * 1.04)) * full;
      const wl = W * 0.42; // px width of the lattice vessel = heat capacity 1
      const xl = W - 18 - wl;
      const xe = W * 0.22; // axis of the electron vessel
      const half = (T) => Math.max(1.2, (eps * T * wl) / 2); // the heat capacity of the electrons grows with T
      const wall = (path) => {
        ctx.beginPath();
        path();
        ctx.strokeStyle = pal.muted;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
      };
      const Tm = peak * 1.12;
      // pipe between the vessels
      ctx.fillStyle = alpha(pal.warm, 0.3 + 0.5 * clamp((s.Te - s.Tl) / peak, 0, 1));
      ctx.fillRect(xe, yb - 5, xl - xe, 5);
      // electrons
      ctx.beginPath();
      ctx.moveTo(xe - half(0), yb);
      ctx.lineTo(xe - half(s.Te), Y(s.Te));
      ctx.lineTo(xe + half(s.Te), Y(s.Te));
      ctx.lineTo(xe + half(0), yb);
      ctx.closePath();
      ctx.fillStyle = alpha(pal.laser, 0.85);
      ctx.fill();
      wall(() => {
        ctx.moveTo(xe - half(Tm) - 2, Y(Tm));
        ctx.lineTo(xe - half(0) - 2, yb + 1);
        ctx.lineTo(xe + half(0) + 2, yb + 1);
        ctx.lineTo(xe + half(Tm) + 2, Y(Tm));
      });
      // lattice
      ctx.fillStyle = alpha(pal.accent, 0.75);
      ctx.fillRect(xl, Y(s.Tl), wl, yb - Y(s.Tl));
      wall(() => {
        ctx.moveTo(xl - 1, Y(Tm));
        ctx.lineTo(xl - 1, yb + 1);
        ctx.lineTo(xl + wl + 1, yb + 1);
        ctx.lineTo(xl + wl + 1, Y(Tm));
      });
      // laser fills the electron vessel only
      const p = clamp(s.P / pmax, 0, 1);
      if (p > 0.01) {
        ctx.fillStyle = alpha(pal.warm, 0.35 + 0.6 * p);
        const w = 2 + 7 * p;
        ctx.fillRect(xe - w / 2, 0, w, Math.max(4, Y(s.Te)));
        label(ctx, t('Laserpuls'), xe + 9, 14, { color: pal.warm, bold: true, size: 12, halo: pal.surface2 });
      }
      label(ctx, `${num(s.Te, 3)} · T₀`, xe + half(s.Te) + 9, clamp(Y(s.Te) + 5, 34, yb - 8), { color: pal.laser, bold: true, size: 13, halo: pal.surface2 });
      label(ctx, `${num(s.Tl, 3)} · T₀`, xl + wl / 2, Math.min(Y(s.Tl) - 7, yb - 8), { color: pal.accent, bold: true, size: 13, align: 'center', halo: pal.surface2 });
      label(ctx, t('Elektronen'), xe, H - 9, { color: pal.text, size: 12, weight: 600, align: 'center' });
      label(ctx, t('Gitter'), xl + wl / 2, H - 9, { color: pal.text, size: 12, weight: 600, align: 'center' });
      label(ctx, `t = ${si(at * 1e-12, 's', 2)}`, W - 18, 15, { color: pal.text, size: 12.5, bold: true, align: 'right' });
    },
  });
  tank.canvas.setAttribute('aria-label', t('Zwei verbundene Gefäße: schmales Gefäß für die Elektronen, breites für das Gitter; Füllhöhe ist die Temperatur zum gewählten Zeitpunkt'));

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.62,
    draw(ctx, W, H, pal) {
      const top = Math.max(peak * 1.6, 3);
      const p = new Plot(ctx, pal, { x: 40, y: 24, w: W - 54, h: H - 62 }, { xmin: T0, xmax: T1, ymin: 0.42, ymax: top, xlog: true, ylog: true });
      plot = p;
      const names = { 1e-3: '1 fs', 1e-2: '10 fs', 1e-1: '0,1 ps', 1: '1 ps', 10: '10 ps', 100: '100 ps' };
      p.axes({ xlabel: 'Zeit t', ylabel: 'Temperatur T / T₀', xfmt: (v) => t(names[Number(v.toPrecision(1))] ?? ''), yfmt: (v) => num(v, 3), xticks: [1e-3, 1e-2, 1e-1, 1, 10, 100], yticks: [1, 3, 10, 30, 100, 300, 1000].filter((v) => v <= top) });
      p.clip(() => {
        ctx.beginPath();
        ctx.moveTo(p.X(T0), p.y + p.h);
        for (const r of sim.rows) ctx.lineTo(p.X(Math.max(r.t, T0)), p.y + p.h - (r.P / pmax) * (p.Y(0.42) - p.Y(0.9)));
        ctx.lineTo(p.X(T1), p.y + p.h);
        ctx.closePath();
        ctx.fillStyle = alpha(pal.warm, 0.5);
        ctx.fill();
      });
      const line = (key, color) => p.clip(() => {
        ctx.beginPath();
        sim.rows.forEach((r, i) => ctx[i ? 'lineTo' : 'moveTo'](p.X(Math.max(r.t, T0)), p.Y(r[key])));
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.stroke();
      });
      line('Tl', pal.accent);
      line('Te', pal.laser);
      const halo = pal.surface2;
      label(ctx, t('Elektronen T_e'), p.x + 8, p.y + 16, { color: pal.laser, bold: true, size: 12, halo });
      label(ctx, t('Gitter T_l'), p.x + p.w - 6, p.Y(sim.rows.at(-1).Tl) + 18, { color: pal.accent, bold: true, size: 12, align: 'right', halo });
      const xp = p.X(Math.max(sim.tc, T0));
      label(ctx, t('Laserpuls'), xp > p.x + p.w - 90 ? xp - 16 : xp + 16, p.y + p.h - 5, { color: pal.warm, bold: true, size: 11.5, align: xp > p.x + p.w - 90 ? 'right' : 'left', halo });
      const s = state(at);
      p.vline(at, { color: pal.text, dash: [], width: 1.5 });
      p.dot(at, s.Tl, { color: pal.accent, r: 6 });
      p.dot(at, s.Te, { color: pal.laser, r: 6 });
    },
  });
  view.canvas.setAttribute('aria-label', t('Zeitverlauf von Elektronen- und Gittertemperatur auf logarithmischer Zeitachse'));
  const setTime = (x) => {
    at = clamp(x, T0, T1);
    tank.redraw();
    view.redraw();
  };
  scrub(view.canvas, (px) => {
    if (!plot) return;
    cancel?.();
    setTime(plot.inv(clamp(px, plot.x, plot.x + plot.w)));
  });
  const play = h('button', { type: 'button', class: 'btn btn-primary btn-slim', onClick: () => {
    cancel?.();
    const from = Math.max(T0, (sim.tc - 2.4 * sim.sigma) / 3);
    const to = Math.min(T1, Math.max(tauEp * 8, sim.tc * 6));
    cancel = tween(6500, (u) => setTime(from * (to / from) ** u));
  } }, t('Zeitlupe abspielen'));

  /** Time after the pulse at which both temperatures differ by less than 10 %. */
  const equil = () => sim.rows.find((r) => r.t > sim.tc && r.Te - r.Tl < 0.1 * r.Tl)?.t;

  const out = readouts();
  const verdict = h('p', { class: 'sim-verdict', 'aria-live': 'polite' });
  const ctrls = [
    control({ label: 'Pulsdauer τ', unit: 'fs', min: 10, max: 20000, value: tau, log: true, fmt: (v) => si(v * 1e-15, 's'), onInput: (v) => { tau = v; update(); } }),
    control({ label: 'Absorbierte Energie (relativ zu C_l·T₀)', min: 0.5, max: 100, value: E, log: true, fmt: (v) => `${num(v, 3)} ×`, onInput: (v) => { E = v; update(); } }),
    control({ label: 'Kopplungszeit τ_ep (frei gewählt)', unit: 'ps', min: 0.05, max: 30, value: tauEp, log: true, onInput: (v) => { tauEp = v; update(); } }),
    control({ label: 'Elektronische Wärmekapazität ε (frei gewählt)', min: 0.001, max: 0.1, value: eps, log: true, fmt: (v) => num(v, 2), onInput: (v) => { eps = v; update(); } }),
  ];

  function update() {
    sim = simulate({ tau, E, tauEp, eps });
    peak = Math.max(...sim.rows.map((r) => r.Te));
    pmax = Math.max(...sim.rows.map((r) => r.P));
    const teq = equil();
    const ratio = (tau * 1e-3) / tauEp;
    out.update([
      { label: 'Maximale Elektronentemperatur', value: `${num(peak, 3)} · T₀`, tone: 'warn' },
      { label: 'Gittertemperatur am Ende', value: `${num(sim.rows.at(-1).Tl, 3)} · T₀`, tone: 'accent' },
      { label: 'Angleichung nach', value: teq ? si(teq * 1e-12, 's') : '> 300 ps' },
      { label: 'Pulsdauer / Kopplungszeit', value: num(ratio, 3) },
    ]);
    verdict.textContent =
      ratio < 0.1
        ? t('Der Puls ist viel kürzer als die Kopplungszeit: Erst heizen sich die Elektronen auf, danach erst reagiert das Gitter.')
        : ratio < 1
          ? t('Übergangsbereich: Elektronen und Gitter laufen teilweise auseinander.')
          : t('Der Puls ist länger als die Kopplungszeit: Elektronen und Gitter bleiben nahezu im Gleichgewicht, es wird thermisch.');
    tank.redraw();
    view.redraw();
  }
  update();

  root.append(
    group(tankBox, play, box, ...ctrls.map((c) => c.el), out.el, verdict),
    note('Pegel = Temperatur, Breite = Wärmekapazität, Fläche = Energie. Das Gefäß der Elektronen wird nach oben breiter, weil ihre Wärmekapazität mit der Temperatur wächst. Qualitatives Modell mit frei gewählten Parametern: Wärmeleitung, temperaturabhängige Kopplung und Phasenübergänge fehlen.'),
  );
}
