// Data-driven plot for questions ("read the graph"). Spec lives in the content JSON (quiz field "plot"):
//   { x: {label, min, max, log}, y: {...}, kurven: [{f: "expr in x", farbe, label, label_en, gestrichelt}],
//     punkte: [{daten: [[x, y], ...], farbe, label}], linien: [{x | y, label, farbe}], cursor: true, hoehe: 0.62 }
// Curves are evaluated with the calculator parser (no eval). Labels are symbolic, label_en overrides in English.
import { h } from './dom.js';
import { num } from '../core/format.js';
import { sub } from '../core/richtext.js';
import { evaluate } from '../core/calc.js';
import { canvasView, Plot, label, alpha, clamp, scrub } from '../sims/kit.js';
import { t, getLang } from '../core/i18n.js';

const COLORS = { accent: 'accent', laser: 'laser', ok: 'ok', warm: 'warm', muted: 'muted', bright: 'bright', xp: 'xp', bad: 'bad' };
const nameOf = (o) => (getLang() === 'en' && o?.label_en) || o?.label || '';

/** Compile "2*15^2*ln(x/0.5)" into x => value. */
export function compile(expr) {
  return (x) => {
    try {
      const [m, e] = x.toExponential(12).split('e');
      return evaluate(String(expr).replace(/\bx\b/g, `(${m}E${e})`));
    } catch {
      return NaN;
    }
  };
}

const LABEL = { size: 11.5, weight: 600 };

/** Right above the plot area, so that it never covers a curve; a line for curves, a dot for points. */
function drawLegend(c, plot, items, text) {
  const y = plot.y - 11;
  let x = plot.x + plot.w;
  for (const { name, color, dash, dot } of [...items].reverse()) {
    x -= label(c, name, x, y, { ...LABEL, color: text, align: 'right', base: 'middle' }) + 20;
    c.save();
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = 2.6;
    c.setLineDash(dash ? [5, 3] : []);
    c.beginPath();
    if (dot) {
      c.arc(x + 9, y, 3.6, 0, 2 * Math.PI);
      c.fill();
    } else {
      c.moveTo(x + 1, y);
      c.lineTo(x + 15, y);
      c.stroke();
    }
    c.restore();
    x -= 12;
  }
}

/** Pointer on the x axis, inside the plot area: the tick labels stay readable. */
function drawPointer(c, plot, value, color) {
  const x = plot.X(value);
  const y = plot.y + plot.h;
  c.save();
  c.strokeStyle = alpha(color, 0.6);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x, plot.y);
  c.lineTo(x, y);
  c.stroke();
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - 7, y - 11);
  c.lineTo(x + 7, y - 11);
  c.fill();
  c.restore();
}

/** Name of a horizontal line, placed where the curves and the pointer's start leave the most room: right, left or centre. */
function nameLine(c, plot, curves, start, y, name, color, halo) {
  c.font = `${LABEL.weight} ${LABEL.size}px system-ui, sans-serif`;
  const w = c.measureText(name).width;
  const spots = [
    { align: 'right', x: plot.x + plot.w - 6, from: plot.x + plot.w - 6 - w },
    { align: 'left', x: plot.x + 6, from: plot.x + 6 },
    { align: 'center', x: plot.x + plot.w / 2, from: plot.x + (plot.w - w) / 2 },
  ];
  const mid = plot.Y(y) - 10; // centre of the text, which stands on the line
  const gaps = (s) => curves.flatMap((k) => [0, 0.25, 0.5, 0.75, 1].map((q) => Math.abs(plot.Y(k.fn(plot.inv(s.from + q * w))) - mid)));
  const crossed = (s) => start != null && plot.X(start) > s.from - 6 && plot.X(start) < s.from + w + 6;
  const room = (s) => (crossed(s) ? 0 : Math.min(40, ...gaps(s).filter(Number.isFinite)));
  const best = spots.reduce((a, b) => (room(b) > room(a) + 1 ? b : a));
  label(c, name, best.x, plot.Y(y) - 3, { ...LABEL, color, align: best.align, base: 'bottom', halo });
}

export function plotFigure(spec) {
  const curves = (spec.kurven ?? []).map((k, i) => ({ ...k, fn: compile(k.f), farbe: k.farbe ?? (i ? 'laser' : 'accent') }));
  const points = (spec.punkte ?? []).map((s) => ({ ...s, farbe: s.farbe ?? 'warm' }));
  const lines = (spec.linien ?? []).map((l) => ({ ...l, farbe: l.farbe ?? 'muted' }));
  const box = h('div', { class: 'sim-canvas-box plotfig', dataset: { noswipe: '1' } });
  const readout = h('p', { class: 'plot-readout', 'aria-live': 'polite' });
  const start = spec.cursor ? (spec.cursor_start ?? (spec.x.log ? Math.sqrt(spec.x.min * spec.x.max) : (spec.x.min + spec.x.max) / 2)) : null;
  let cx = start;
  let plot = null;

  const view = canvasView(box, {
    aspect: spec.hoehe ?? 0.62,
    draw(c, W, H, pal) {
      const col = (o) => pal[COLORS[o.farbe] ?? 'accent'];
      plot = new Plot(c, pal, { x: 52, y: 22, w: W - 66, h: H - 62 }, { xmin: spec.x.min, xmax: spec.x.max, ymin: spec.y.min, ymax: spec.y.max, xlog: !!spec.x.log, ylog: !!spec.y.log });
      plot.axes({ xlabel: nameOf(spec.x), ylabel: nameOf(spec.y) });
      for (const l of lines) {
        if (l.x != null) plot.vline(l.x, { color: col(l), label: nameOf(l) });
        if (l.y != null) plot.hline(l.y, { color: col(l) });
      }
      for (const k of curves) plot.curve(k.fn, { color: col(k), dash: k.gestrichelt ? [7, 5] : undefined });
      for (const s of points) for (const [x, y] of s.daten) plot.dot(x, y, { color: col(s), r: 4.5 });
      const entry = (o, dot) => ({ name: nameOf(o), color: col(o), dash: o.gestrichelt, dot });
      drawLegend(c, plot, [...curves.map((k) => entry(k, false)), ...points.map((s) => entry(s, true))].filter((e) => e.name), pal.text);
      if (cx != null) {
        drawPointer(c, plot, cx, pal.text);
        for (const k of curves) {
          const y = k.fn(cx);
          if (y >= spec.y.min && y <= spec.y.max) plot.dot(cx, y, { color: col(k), r: 5 });
        }
        showReadout();
      }
      for (const l of lines) if (l.y != null && nameOf(l)) nameLine(c, plot, curves, start, l.y, nameOf(l), col(l), pal.surface2);
    },
  });
  view.canvas.setAttribute('aria-label', t('Diagramm'));

  function showReadout() {
    const parts = [`${spec.x.sym ?? 'x'} = ${num(cx, 3)}`];
    for (const k of curves) {
      const y = k.fn(cx);
      if (Number.isFinite(y)) parts.push(`${k.sym ?? (nameOf(k) || 'y')} = ${num(y, 3)}`);
    }
    readout.innerHTML = parts.map(sub).join('&ensp;|&ensp;');
  }

  if (cx != null) {
    scrub(view.canvas, (px) => {
      if (!plot) return;
      cx = plot.inv(clamp(px, plot.x, plot.x + plot.w));
      view.redraw();
    });
  }

  return h('figure', { class: 'plot-figure' }, box, cx != null ? h('figcaption', {}, h('span', { class: 'hint' }, t('Ziehe im Diagramm, um Werte abzulesen.')), readout) : null);
}
