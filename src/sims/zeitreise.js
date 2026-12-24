// One pulse in slow motion: what happens in the surface between a femtosecond and ten microseconds, on a logarithmic time axis.
// A drawing with orders of magnitude (same time windows as the figure in K05), not a calculation.
import { h } from '../ui/dom.js';
import { si } from '../core/format.js';
import { canvasView, animate, control, segmented, readouts, group, note, label, scrub, reducedMotion, alpha, clamp } from './kit.js';
import { t } from '../core/i18n.js';

export const formel = ['s_\\mathrm{Licht}=c\\,t,\\qquad L_\\mathrm{th}\\approx\\sqrt{D\\,t}'];
export const aufgaben = [
  'Halte bei 500 fs an: Was ist heiß und was noch kalt? (Heiß sind die Elektronen. Die Atome des Gitters haben von der Energie noch kaum etwas bekommen.)',
  'Der Puls ist nach 200 fs vorbei. Wann fliegt das erste Material weg? (Erst nach einigen bis vielen Pikosekunden. Der Puls trifft also nie auf seine eigene Abtragswolke.)',
  'Wie weit kommt die Wärme bis zum nächsten Puls nach 5 µs? (Mit $D=1\\,\\mathrm{cm^2/s}$ etwa 22 µm, also weiter als ein üblicher Fokus. Mit $D=0{,}01\\,\\mathrm{cm^2/s}$ nur rund 2 µm: Hier staut sie sich.)',
];

const [U0, U1] = [-15, -5]; // log10 of the time in s
const smooth = (a, b, u) => {
  const q = clamp((u - a) / (b - a), 0, 1);
  return q * q * (3 - 2 * q);
};

/** State of the surface at the time 10^u s: light still arriving, heat of the electrons and of the lattice, removal (all 0..1). */
export function state(u) {
  return {
    light: 1 - smooth(-13.6, -12.65, u),
    electrons: smooth(-14.8, -12.75, u) * (1 - smooth(-12.3, -11, u)),
    lattice: smooth(-12.3, -11, u) * (1 - 0.85 * smooth(-8.2, -5.2, u)),
    removal: smooth(-11, -8.4, u),
  };
}

const BARS = [
  { from: -15, to: -12.7, colour: 'laser' }, // light is absorbed
  { from: -14.8, to: -12, colour: 'accent' }, // hot electrons
  { from: -12.6, to: -11, colour: 'warm' }, // energy moves to the lattice
  { from: -11.7, to: -8, colour: 'violet' }, // material flies off
  { from: -11.4, to: -5, colour: 'soft' }, // heat conduction
];
const PHASES = [
  { to: -13, titel: 'Das Licht wird absorbiert', text: 'Die freien Elektronen nehmen das Licht auf. Das Gitter merkt davon noch nichts.', glas: { text: 'Glas hat keine freien Elektronen. Erst setzen viele Photonen gleichzeitig welche frei, dann schlagen diese weitere heraus.' } },
  { to: -12.2, titel: 'Die Elektronen sind heiß', text: 'Die Elektronen stoßen untereinander und verteilen die Energie. Sie sind extrem heiß, die Atome sitzen noch kalt daneben.', glas: { text: 'Aus dem Isolator ist an dieser Stelle ein heißes Elektronengas geworden. Die Atome sitzen noch kalt daneben.' } },
  { to: -11, titel: 'Die Energie geht ans Gitter', text: 'Stoß für Stoß geben die Elektronen ihre Energie an die Atome ab. Nach etwa zehn Pikosekunden sind beide gleich heiß.' },
  { to: -9, titel: 'Material löst sich', text: 'Das Gitter ist überhitzt und steht unter Druck. Eine Druckwelle läuft in die Tiefe, die oberste Schicht reißt ab oder zerfällt in Dampf und Tröpfchen.' },
  { to: -7, titel: 'Die Wolke steigt auf', text: 'Dampf, Tröpfchen und Plasma fliegen weg. Im MHz-Burst kommt der nächste Teilpuls schon nach 25 ns und trifft auf diese Wolke.' },
  { to: -5.6, titel: 'Die Restwärme verteilt sich', text: 'Was an Wärme geblieben ist, fließt ins Material. Schmelze erstarrt, Partikel landen als Debris neben dem Krater.' },
  { to: 0, titel: 'Der nächste Puls kommt', text: 'Bei 200 kHz liegen 5 µs zwischen zwei Pulsen. Ist die Stelle bis dahin nicht abgekühlt, staut sich die Wärme.' },
];

const SPACING = 15; // px between two atoms
const noise = (i) => ((i * 0.6180339887) % 1) * 2 - 1; // even spread over -1..1

export function mount(root) {
  let u = -12.45;
  let material = 'metall';
  let playing = false;
  let clock = 0;
  let axis = null;

  const box = h('div', { class: 'sim-canvas-box' });
  const view = canvasView(box, {
    aspect: 0.98,
    draw(ctx, W, H, pal) {
      const s = state(u);
      const halo = pal.surface2;
      const ya = H - 78; // top of the time axis
      const y0 = Math.round(ya * 0.47); // surface
      const cx = W / 2;
      const spot = W * 0.17; // beam radius
      const heat = (x, depth) => Math.exp((-2 * (x - cx) ** 2) / (spot * spot) - depth / 34);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, ya - 6);
      ctx.clip();
      ctx.fillStyle = alpha(pal.grid, 0.55);
      ctx.fillRect(0, y0, W, ya - y0);

      // residual heat, spreading with time
      const reach = 34 + 95 * smooth(-10.5, -5, u);
      const glow = ctx.createRadialGradient(cx, y0, 2, cx, y0, reach);
      glow.addColorStop(0, alpha(pal.warm, 0.75 * s.lattice));
      glow.addColorStop(1, alpha(pal.warm, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, y0, W, ya - y0);

      // pressure wave
      const wave = clamp((u + 11.3) / 1.9, 0, 1);
      if (wave > 0 && wave < 1) {
        ctx.strokeStyle = alpha(pal.violet, 0.7 * (1 - wave));
        ctx.lineWidth = 3;
        for (const lag of [0, 14]) {
          ctx.beginPath();
          ctx.arc(cx, y0, Math.max(1, 16 + 120 * wave - lag), 0, Math.PI);
          ctx.stroke();
        }
      }

      // lattice: atoms shake with the lattice temperature, the hottest leave
      const colsN = Math.floor(W / SPACING);
      const xOff = (W - (colsN - 1) * SPACING) / 2;
      for (let row = 0; y0 + 8 + row * SPACING < ya; row += 1) {
        for (let c = 0; c < colsN; c += 1) {
          const i = row * colsN + c;
          const x = xOff + c * SPACING;
          const depth = 8 + row * SPACING;
          const g = heat(x, depth);
          const shake = 0.5 + 5 * s.lattice * g;
          let px = x + shake * Math.sin(clock * 9 + i * 2.4);
          let py = y0 + depth + shake * Math.cos(clock * 10.3 + i * 1.7);
          let fade = 1;
          const loose = Math.exp((-2 * (x - cx) ** 2) / (spot * spot)) * 3.1 - row > 0.75;
          if (loose) {
            const q = clamp(s.removal * 1.25 - row * 0.12, 0, 1);
            py -= q * q * (y0 + 40 + 60 * (1 + noise(i)));
            px += q * ((x - cx) * 1.1 + 26 * noise(i + 7));
            fade = 1 - smooth(-8.6, -7.1, u);
          }
          if (fade <= 0) continue;
          ctx.fillStyle = `color-mix(in srgb, ${pal.warm} ${Math.round(Math.min(1, s.lattice * (g * 1.6 + (loose ? 0.4 : 0))) * 100)}%, ${pal.muted})`;
          ctx.globalAlpha = 0.85 * fade;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // debris next to the crater
      const fallen = smooth(-7, -6, u);
      if (fallen > 0) {
        ctx.fillStyle = alpha(pal.muted, 0.85 * fallen);
        for (let i = 0; i < 9; i += 1) {
          const side = i % 2 ? 1 : -1;
          ctx.beginPath();
          ctx.arc(cx + side * (spot + 10 + 44 * Math.abs(noise(i + 3))), y0 - 2.5, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // electrons: small and fast; in glass they only appear while the light arrives
      const free = material === 'glas' ? smooth(-14.4, -13, u) * (1 - smooth(-11.6, -10.6, u)) : 1;
      ctx.fillStyle = pal.accent;
      for (let i = 0; i < 80 * free; i += 1) {
        const near = i % 3 !== 0;
        const bx = near ? cx + noise(i) * spot * 1.1 : ((noise(i) + 1) / 2) * W;
        const by = y0 + 6 + (near ? 46 : ya - y0 - 12) * ((noise(i * 3 + 1) + 1) / 2);
        const hot = s.electrons * heat(bx, by - y0);
        const run = 2 + 26 * hot;
        const px = bx + run * Math.sin(clock * (4 + 18 * hot) + i * 1.9);
        const py = by + run * 0.7 * Math.cos(clock * (5 + 15 * hot) + i * 2.7);
        if (py < y0 + 3) continue;
        ctx.globalAlpha = 0.45 + 0.55 * Math.min(1, hot * 2);
        ctx.beginPath();
        ctx.arc(px, py, 1.7 + 1.2 * hot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // light of this pulse and of the next one
      const next = smooth(-5.5, -5.25, u);
      const light = Math.max(s.light, next);
      if (light > 0) {
        const beam = ctx.createLinearGradient(cx - spot, 0, cx + spot, 0);
        beam.addColorStop(0, alpha(pal.laser, 0));
        beam.addColorStop(0.5, alpha(pal.laser, 0.8 * light));
        beam.addColorStop(1, alpha(pal.laser, 0));
        ctx.fillStyle = beam;
        ctx.fillRect(cx - spot, 0, 2 * spot, next > 0 ? y0 * next : y0);
      }
      ctx.restore();
      label(ctx, `t = ${si(10 ** u, 's', 2)}`, 10, 20, { color: pal.text, bold: true, size: 15, halo });
      const key = [['muted', t('Atom')], ['accent', t('Elektron')]];
      key.forEach(([colour, name], i) => {
        ctx.fillStyle = pal[colour];
        ctx.beginPath();
        ctx.arc(W - 66, 15 + i * 15, i ? 2.4 : 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, name, W - 57, 19 + i * 15, { color: pal.muted, bold: true, size: 11, halo });
      });

      /* logarithmic time axis */
      const X = (e) => 14 + ((e - U0) / (U1 - U0)) * (W - 28);
      axis = { x0: X(U0), x1: X(U1), y: ya - 10 };
      BARS.forEach((b, i) => {
        ctx.strokeStyle = pal[b.colour];
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(X(b.from) + 3, ya + 4 + i * 9.5);
        ctx.lineTo(X(b.to) - 3, ya + 4 + i * 9.5);
        ctx.stroke();
      });
      ctx.lineCap = 'butt';
      ['1 fs', '1 ps', '1 ns', '1 µs'].forEach((name, i) => {
        const x = X(U0 + 3 * i);
        ctx.strokeStyle = pal.soft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, ya - 2);
        ctx.lineTo(x, H - 18);
        ctx.stroke();
        label(ctx, name, x, H - 5, { color: pal.muted, bold: true, size: 11, align: i ? 'center' : 'left' });
      });
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(u), ya - 6);
      ctx.lineTo(X(u), H - 18);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.beginPath();
      ctx.arc(X(u), ya - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    },
  });
  view.canvas.setAttribute('aria-label', t('Oberfläche mit Atomen und Elektronen zu einem wählbaren Zeitpunkt nach dem Puls, darunter eine logarithmische Zeitachse'));

  const title = h('strong');
  const text = h('p', { class: 'hint' });
  const time = control({ label: 'Zeit nach Beginn des Pulses', unit: '', min: 1e-15, max: 1e-5, value: 10 ** u, log: true, fmt: (v) => si(v, 's', 2), onInput: (v) => { stop(); u = Math.log10(v); update(); } });
  const kind = segmented([{ id: 'metall', label: 'Metall' }, { id: 'glas', label: 'Quarzglas' }], material, (id) => { material = id; update(); });
  const button = h('button', { type: 'button', class: 'btn btn-primary btn-slim', onClick: () => {
    if (playing) stop();
    else {
      if (u > U1 - 0.1) u = U0;
      playing = true;
      button.textContent = t('Anhalten');
    }
  } }, t('Abspielen'));
  const stop = () => {
    playing = false;
    button.textContent = t('Abspielen');
  };
  scrub(view.canvas, (px) => {
    if (!axis) return;
    stop();
    u = U0 + (clamp(px, axis.x0, axis.x1) - axis.x0) / (axis.x1 - axis.x0) * (U1 - U0);
    time.set(10 ** u);
    update();
  });
  animate(view.canvas, (dt) => {
    clock += dt;
    if (playing) {
      u = Math.min(U1, u + dt * 0.6);
      time.set(10 ** u);
      if (u >= U1) stop();
      update();
    }
    view.redraw();
  });

  const out = readouts();
  function update() {
    const phase = PHASES.find((p) => u <= p.to);
    title.textContent = t(phase.titel);
    text.textContent = t((phase[material] ?? phase).text);
    const D = material === 'glas' ? 1e-6 : 1e-4; // m²/s, example values
    out.update([
      { label: 'So weit kommt Licht (Vakuum)', value: si(2.998e8 * 10 ** u, 'm', 2) },
      { label: material === 'glas' ? 'So weit kommt Wärme (D = 0,01 cm²/s)' : 'So weit kommt Wärme (D = 1 cm²/s)', value: si(Math.sqrt(D * 10 ** u), 'm', 2) },
    ]);
    view.redraw();
  }
  update();

  root.append(
    group(box, h('div', { class: 'sim-phase', 'aria-live': reducedMotion() ? 'polite' : 'off' }, title, text), h('div', { class: 'btn-row' }, button), time.el, kind, out.el),
    note('Größenordnungen, nicht maßstäblich. Die Zeitfenster überlappen und verschieben sich mit Material und Fluenz. D sind Zahlenbeispiele.'),
  );
}
