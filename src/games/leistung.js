// Game "Leistung einstellen": set the average power for a target fluence with a λ/2 plate in front of a polarizer.
// P(θ) = Pmax·cos²(2(θ − θ0)); a thermal power meter follows with a time constant (it lags behind).
// Target: P = F·πw0² · f / T with the mean fluence F (T = transmission from the measuring point to the workpiece).
// Freely chosen numbers.
import { h } from '../ui/dom.js';
import { num } from '../core/format.js';
import { canvasView, control, animate, alpha, clamp, label, reducedMotion } from '../sims/kit.js';
import { sub } from '../core/richtext.js';
import { t } from '../core/i18n.js';
import { intro, head, verdict, finishScreen, fill, pick, rand, holdButton } from './_common.js';

export const meta = { titel: 'Leistung einstellen', kurz: 'Ziel-Fluenz in Leistung umrechnen und mit λ/2-Platte und Leistungsmesser einstellen', max: 9 };

const ROUNDS = 3;
const TAU_METER = 1.4; // s, thermal sensor

function newRound() {
  for (;;) {
    const r = {
      Pmax: pick([4, 6, 10, 15, 20]),
      th0: rand(5, 40),
      F: pick([0.25, 0.5, 0.75, 1, 1.5, 2]), // mean fluence, J/cm²
      w0: pick([10, 12, 15, 20, 25]),
      f: pick([50, 100, 200, 400, 600, 1000]),
      T: pick([0.82, 0.85, 0.88, 0.9, 0.92]),
    };
    r.Ep = r.F * Math.PI * (r.w0 * 1e-4) ** 2; // J
    r.P = (r.Ep * r.f * 1e3) / r.T; // W at the meter
    if (r.P > 0.08 * r.Pmax && r.P < 0.85 * r.Pmax) return r;
  }
}

/** Beam path: λ/2 plate turned by th, polarizer, power meter. rel = angle to the position of full transmission. */
function drawPath(c, W, pal, th, rel) {
  const y = 104;
  const plate = Math.round(W * 0.27);
  const cube = Math.round(W * 0.6);
  const head = W - 26;
  const share = Math.cos((2 * rel * Math.PI) / 180) ** 2;
  const beam = (x0, y0, x1, y1, part) => {
    if (part < 0.004) return;
    c.save();
    c.strokeStyle = alpha(pal.laser, 0.25 + 0.75 * part);
    c.lineWidth = 1.5 + 4.5 * part;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
    c.restore();
  };
  // polarization seen along the beam: a double arrow in a circle; horizontal passes the polarizer
  const pol = (x, deg, color) => {
    c.save();
    c.translate(x, 52);
    c.strokeStyle = pal.soft;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, 0, 17, 0, 2 * Math.PI);
    c.stroke();
    c.rotate((-deg * Math.PI) / 180);
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-8, 0);
    c.lineTo(8, 0);
    c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 14, 0);
      c.lineTo(s * 6, -4.5);
      c.lineTo(s * 6, 4.5);
      c.fill();
    }
    c.restore();
  };
  beam(8, y, plate - 6, y, 1);
  beam(plate + 6, y, cube - 21, y, 1);
  beam(cube + 21, y, head - 8, y, share);
  beam(cube, y - 21, cube, 24, 1 - share);
  c.save();
  c.fillStyle = alpha(pal.accent, 0.2);
  c.strokeStyle = pal.accent;
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(plate - 6, y - 30, 12, 60, 3);
  c.roundRect(cube - 21, y - 21, 42, 42, 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(cube - 21, y + 21);
  c.lineTo(cube + 21, y - 21);
  c.stroke();
  c.fillStyle = pal.text;
  c.beginPath();
  c.roundRect(head - 8, y - 20, 14, 40, 3);
  c.fill();
  c.restore();
  pol(Math.max(26, plate - 52), 0, pal.text);
  pol((plate + cube) / 2 - 4, 2 * rel, pal.violet);
  label(c, `λ/2: ${num(th, 3)}°`, plate, y + 46, { color: pal.text, bold: true, size: 12, align: 'center' });
  label(c, t('Polarisator'), cube, y + 46, { color: pal.text, bold: true, size: 12, align: 'center' });
  label(c, t('Polarisation'), (plate + cube) / 2 - 4, 26, { color: pal.violet, bold: true, size: 11.5, align: 'center', halo: pal.surface2 });
  label(c, t('Rest in die Falle'), cube + 9, 30, { color: pal.muted, size: 11.5, maxWidth: W - cube - 14 });
}

/** Half-round gauge from 0 to full power. */
function drawMeter(c, W, H, pal, shown, max, settling) {
  const cx = W * 0.36;
  const cy = H - 22;
  const R = Math.min(W * 0.24, H - 188);
  c.save();
  c.lineWidth = 11;
  c.lineCap = 'round';
  for (const [part, col] of [[1, alpha(pal.soft, 0.45)], [clamp(shown / max, 0.001, 1), pal.accent]]) {
    c.strokeStyle = col;
    c.beginPath();
    c.arc(cx, cy, R, Math.PI, Math.PI * (1 + part));
    c.stroke();
  }
  c.restore();
  label(c, `${num(shown, 3)} W`, cx, cy - 6, { color: pal.text, bold: true, size: 21, align: 'center' });
  label(c, '0', cx - R, cy + 17, { color: pal.muted, size: 11, align: 'center' });
  label(c, String(max), cx + R, cy + 17, { color: pal.muted, size: 11, align: 'center' });
  const x = cx + R + 22;
  label(c, t('Leistungsmesser'), x, cy - 34, { color: pal.text, bold: true, size: 12.5, maxWidth: W - x - 6 });
  label(c, t('(thermisch, träge)'), x, cy - 18, { color: pal.muted, size: 11.5, maxWidth: W - x - 6 });
  label(c, settling ? t('schwingt ein …') : t('stabil'), x, cy, { color: settling ? pal.warm : pal.ok, bold: true, size: 12.5, maxWidth: W - x - 6 });
}

export function mount(root, ctx) {
  let round = 0;
  let total = 0;
  let r = null;
  const stage = h('div', { class: 'game-stage' });
  root.append(stage);

  const start = () => {
    round = 0;
    total = 0;
    next();
  };
  function next() {
    round += 1;
    if (round > ROUNDS) return finishScreen(stage, ctx, total, ROUNDS * 3, 'Fluenz → Pulsenergie → mittlere Leistung: E_p = F·πw₀² (F ist die Mittelfluenz), P = E_p·f. Verluste zwischen Messort und Werkstück (Transmission T) musst du vorhalten. Thermische Messköpfe sind träge: Erst ablesen, wenn der Wert steht.', start);
    r = newRound();
    draw();
  }

  function draw() {
    let th = 0;
    let done = false;
    const power = () => r.Pmax * Math.cos((2 * (th - r.th0) * Math.PI) / 180) ** 2;
    let shown = power();

    const task = h(
      'div',
      { class: 'given' },
      h('span', { class: 'given-label' }, t('Gegeben')),
      h('span', { class: 'chip given-chip' }, `F = ${num(r.F, 3)} J/cm²`),
      h('span', { class: 'chip given-chip' }, `w₀ = ${r.w0} µm`),
      h('span', { class: 'chip given-chip' }, `f = ${r.f} kHz`),
      h('span', { class: 'chip given-chip' }, `T = ${num(r.T * 100, 3)} %`),
    );

    const box = h('div', { class: 'sim-canvas-box' });
    const view = canvasView(box, {
      aspect: 0.84,
      draw(c, W, H, pal) {
        drawPath(c, W, pal, th, th - r.th0);
        const settling = Math.abs(shown - power()) > 0.01 * Math.max(power(), 0.05);
        drawMeter(c, W, H, pal, shown, r.Pmax, settling);
      },
    });
    view.canvas.setAttribute('aria-label', t('Strahlengang durch λ/2-Platte und Polarisator zum Leistungsmesser'));
    animate(view.canvas, (dt) => {
      const target = power();
      shown += (target - shown) * (1 - Math.exp(-dt / TAU_METER));
      view.redraw();
    });

    const still = () => {
      if (!reducedMotion()) return;
      shown = power(); // no animation: the meter jumps
      view.redraw();
    };
    const ctl = control({ label: 'Drehwinkel λ/2-Platte', unit: '°', min: 0, max: 90, step: 0.1, value: th, onInput: (v) => { th = v; still(); } });
    const nudge = (d) => () => {
      if (done) return;
      th = Math.min(90, Math.max(0, Math.round((th + d) * 10) / 10));
      ctl.set(th);
      still();
    };
    const fine = h('div', { class: 'quiz-actions', dataset: { noswipe: '1' } }, holdButton({ class: 'btn btn-small' }, '−0,1°', nudge(-0.1)), holdButton({ class: 'btn btn-small' }, '+0,1°', nudge(0.1)));

    const result = h('div', { class: 'game-result', 'aria-live': 'polite' });
    const go = h('button', { type: 'button', class: 'btn btn-primary btn-wide', onClick: () => {
      if (done) return;
      done = true;
      go.disabled = true;
      ctl.el.querySelector('input').disabled = true;
      const P = power();
      const e = Math.abs(P - r.P) / r.P;
      const s = e <= 0.02 ? 3 : e <= 0.05 ? 2 : e <= 0.1 ? 1 : 0;
      total += s;
      const unsettled = Math.abs(shown - P) > 0.01 * P;
      fill(result, 
        verdict(s, t('Eingestellt {a} W, nötig {b} W ({e} % daneben).', { a: num(P, 3), b: num(r.P, 3), e: num(e * 100, 2) })),
        unsettled ? h('p', { class: 'hint' }, t('Der Messkopf war noch nicht eingeschwungen, als du bestätigt hast.')) : null,
        h('p', { class: 'hint', html: sub(t('E_p = F·πw₀² = {e} µJ, am Werkstück E_p·f = {pw} W, am Messort ÷ T = {p} W.', { e: num(r.Ep * 1e6, 3), pw: num(r.P * r.T, 3), p: num(r.P, 3) })) }),
        h('button', { type: 'button', class: 'btn btn-primary btn-wide', onClick: next }, round === ROUNDS ? t('Auswertung') : t('Nächster Auftrag')),
      );
    } }, t('Leistung übernehmen'));

    fill(stage, 
      head(round, ROUNDS, total),
      h('p', { class: 'game-task' }, t('Stelle am Messort (vor Scanner und Objektiv) die mittlere Leistung ein, die am Werkstück die Mittelfluenz F ergibt.')),
      task,
      box,
      ctl.el,
      fine,
      h('details', { class: 'sim-tasks' }, h('summary', {}, t('Tipp')), h('p', { class: 'small' }, t('Rechne zuerst E_p aus (w₀ in cm), dann P = E_p·f, dann durch T teilen. Den Taschenrechner erreichst du über das Rechner-Symbol.'))),
      go,
      result,
    );
  }

  intro(stage, {
    lead: 'Vor jeder Parameterstudie stellst du die Leistung ein. Die Leistung regelst du nicht am Laser, sondern mit einer λ/2-Platte vor einem Polarisator: Die Pulsform bleibt so unverändert.',
    steps: [
      'Ziel-Fluenz in Pulsenergie und mittlere Leistung umrechnen.',
      'Leistungsmesser in den Strahl, λ/2-Platte drehen.',
      'Warten, bis der thermische Messkopf stabil anzeigt.',
      'Verluste der folgenden Optiken (Transmission T) einrechnen.',
    ],
    checklist: ['Laserschutzbrille für die Wellenlänge aufgesetzt', 'Messkopf für die Leistung ausgelegt, Strahl trifft die Mitte'],
    onStart: start,
  });
}
