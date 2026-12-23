// Drawing in data coordinates: ticks, the Plot class (axes, curves, areas, lines, dots), labels with real indices.
import { num } from '../../core/format.js';
import { indexRuns } from '../../core/richtext.js';
import { clamp } from './canvas.js';
import { t } from '../../core/i18n.js';

const SUPS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
export const supNum = (n) => String(n).replace(/[0-9-]/g, (c) => SUPS[c]);

/* ---------- ticks ---------- */

function niceStep(range, target = 5) {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

function linTicks(min, max, target = 5) {
  const step = niceStep(max - min, target);
  const out = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/** Round axis maximum just above v (1, 1.5, 2, 3, 4, 5, 7 x 10^n), so a figure grows with the slider instead of rescaling all the time. */
export function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 1.5, 2, 3, 4, 5, 7, 10].find((m) => m * p >= v * 0.9999) * p;
}

const shortLog = (min, max) => max / min < 300; // up to about two decades: 1, 2, 5, 10 ... instead of powers of ten

function logTicks(min, max) {
  const out = [];
  for (let e = Math.floor(Math.log10(min)); 10 ** e <= max * (1 + 1e-9); e += 1) {
    for (const m of shortLog(min, max) ? [1, 2, 5] : [1]) {
      const v = m * 10 ** e;
      if (v >= min * (1 - 1e-9) && v <= max * (1 + 1e-9)) out.push(v);
    }
  }
  return out;
}

const fmtLin = (v) => num(v, 3);
const fmtLog = (v) => `10${supNum(Math.round(Math.log10(v)))}`;

/** Cartesian plot area with optional log axes, grid, ticks and helpers to draw in data coordinates. */
export class Plot {
  constructor(ctx, pal, box, { xmin, xmax, ymin, ymax, xlog = false, ylog = false }) {
    Object.assign(this, { ctx, pal, ...box, xmin, xmax, ymin, ymax, xlog, ylog });
    this.fx = xlog ? (v) => Math.log10(v) : (v) => v;
    this.fy = ylog ? (v) => Math.log10(v) : (v) => v;
  }

  X(v) {
    const { fx, xmin, xmax } = this;
    return this.x + ((fx(v) - fx(xmin)) / (fx(xmax) - fx(xmin))) * this.w;
  }

  Y(v) {
    const { fy, ymin, ymax } = this;
    return this.y + this.h - ((fy(v) - fy(ymin)) / (fy(ymax) - fy(ymin))) * this.h;
  }

  inv(px) {
    const { fx, xmin, xmax } = this;
    const t = (px - this.x) / this.w;
    const v = fx(xmin) + t * (fx(xmax) - fx(xmin));
    return this.xlog ? 10 ** v : v;
  }

  axes({ xlabel, ylabel, xticks, yticks, xfmt, yfmt, noYTicks = false } = {}) {
    const { ctx, pal } = this;
    const xt = xticks ?? (this.xlog ? logTicks(this.xmin, this.xmax) : linTicks(this.xmin, this.xmax, Math.max(3, Math.round(this.w / 70))));
    const yt = yticks ?? (this.ylog ? logTicks(this.ymin, this.ymax) : linTicks(this.ymin, this.ymax, Math.max(3, Math.round(this.h / 46))));
    const xf = xfmt ?? (this.xlog && !shortLog(this.xmin, this.xmax) ? fmtLog : fmtLin);
    const yf = yfmt ?? (this.ylog && !shortLog(this.ymin, this.ymax) ? fmtLog : fmtLin);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = pal.grid;
    ctx.fillStyle = pal.muted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const v of xt) {
      const px = Math.round(this.X(v)) + 0.5;
      if (px < this.x - 1 || px > this.x + this.w + 1) continue;
      ctx.beginPath();
      ctx.moveTo(px, this.y);
      ctx.lineTo(px, this.y + this.h);
      ctx.stroke();
      const s = xf(v);
      const half = ctx.measureText(s).width / 2; // labels at the rim stay inside the canvas
      ctx.fillText(s, clamp(px, half + 1, ctx.canvas.clientWidth - half - 2), this.y + this.h + 5);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of yt) {
      const py = Math.round(this.Y(v)) + 0.5;
      if (py < this.y - 1 || py > this.y + this.h + 1) continue;
      ctx.beginPath();
      ctx.moveTo(this.x, py);
      ctx.lineTo(this.x + this.w, py);
      ctx.stroke();
      if (!noYTicks) ctx.fillText(yf(v), this.x - 6, py);
    }
    ctx.strokeStyle = pal.soft;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w, this.h);
    ctx.restore();
    const style = { color: pal.muted, size: 11.5, weight: 600, base: 'bottom', maxWidth: this.w + 20 };
    if (xlabel) label(ctx, t(xlabel), this.x + this.w, this.y + this.h + 34, { ...style, align: 'right' });
    if (ylabel) label(ctx, t(ylabel), this.x, this.y - 6, style);
  }

  clip(fn) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x, this.y - 2, this.w, this.h + 4);
    ctx.clip();
    fn();
    ctx.restore();
  }

  /** Draw y = fn(x) over the x range; with `fill` the area between the curve and y = base (default: lower edge). */
  curve(fn, { color, width = 2.5, dash, steps = 160, fill, base = this.ymin } = {}) {
    const { ctx } = this;
    this.clip(() => {
      ctx.beginPath();
      let first = true;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const v = this.xlog ? 10 ** (Math.log10(this.xmin) + t * (Math.log10(this.xmax) - Math.log10(this.xmin))) : this.xmin + t * (this.xmax - this.xmin);
        const y = fn(v);
        if (!Number.isFinite(y) || (this.ylog && y <= 0)) {
          first = true;
          continue;
        }
        const px = this.X(v);
        const py = this.Y(y);
        if (first) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        first = false;
      }
      if (fill) {
        ctx.save();
        ctx.lineTo(this.X(this.xmax), this.Y(base));
        ctx.lineTo(this.X(this.xmin), this.Y(base));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
        return;
      }
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash(dash ?? []);
      ctx.stroke();
    });
  }

  /** Fill the area between fn(x) and a baseline y0 where fn(x) > y0 (clipped to the plot). */
  areaAbove(fn, y0, color, steps = 220) {
    const { ctx } = this;
    this.clip(() => {
      ctx.beginPath();
      let open = false;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const v = this.xmin + t * (this.xmax - this.xmin);
        const y = fn(v);
        if (y > y0) {
          if (!open) {
            ctx.moveTo(this.X(v), this.Y(y0));
            open = true;
          }
          ctx.lineTo(this.X(v), this.Y(y));
        } else if (open) {
          ctx.lineTo(this.X(v), this.Y(y0));
          ctx.closePath();
          open = false;
        }
      }
      if (open) {
        ctx.lineTo(this.X(this.xmax), this.Y(y0));
        ctx.closePath();
      }
      ctx.fillStyle = color;
      ctx.fill();
    });
  }

  hline(y, { color, width = 1.5, dash = [6, 5], label: name, labelSide = 'left' } = {}) {
    const { ctx } = this;
    const py = this.Y(y);
    if (py < this.y || py > this.y + this.h) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(this.x, py);
    ctx.lineTo(this.x + this.w, py);
    ctx.stroke();
    ctx.restore();
    if (name) label(ctx, t(name), labelSide === 'left' ? this.x + 6 : this.x + this.w - 6, py - 3, { color, size: 11.5, weight: 600, align: labelSide, base: 'bottom', halo: this.pal.surface2 });
  }

  vline(x, { color, width = 1.5, dash = [6, 5], label: name, labelBelow = false } = {}) {
    const { ctx } = this;
    const px = this.X(x);
    if (px < this.x - 1 || px > this.x + this.w + 1) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(px, this.y);
    ctx.lineTo(px, this.y + this.h);
    ctx.stroke();
    ctx.restore();
    if (name) {
      const right = px > this.x + this.w - 60;
      label(ctx, t(name), px + (right ? -5 : 5), labelBelow ? this.y + this.h - 4 : this.y + 4, { color, size: 11.5, weight: 600, align: right ? 'right' : 'left', base: labelBelow ? 'bottom' : 'top', halo: this.pal.surface2 });
    }
  }

  dot(x, y, { color, r = 5.5, ring = true } = {}) {
    const { ctx } = this;
    const px = this.X(x);
    const py = this.Y(y);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    if (ring) {
      ctx.strokeStyle = this.pal.surface;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  text(txt, x, y, opts = {}) {
    label(this.ctx, t(txt), x, y, { color: this.pal.text, ...opts });
  }
}

/**
 * Text on a canvas; "F_th" gets a real index. halo: outline colour for text on top of curves; maxWidth: shrink until it fits.
 * Returns the width of the text.
 */
export function label(ctx, txt, x, y, { color, size = 12, bold = false, weight, align = 'left', base = 'alphabetic', halo, maxWidth } = {}) {
  const runs = indexRuns(txt);
  const wt = weight ?? (bold ? 700 : 400);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = base;
  let s = size;
  const font = (small) => `${wt} ${small ? s * 0.76 : s}px system-ui, sans-serif`;
  const widths = () => runs.map(([r, small]) => {
    ctx.font = font(small);
    return ctx.measureText(r).width;
  });
  let w = widths();
  const total = () => w.reduce((a, q) => a + q, 0);
  while (maxWidth && s > 9 && total() > maxWidth) {
    s -= 0.5;
    w = widths();
  }
  const x0 = align === 'center' ? x - total() / 2 : align === 'right' ? x - total() : x;
  const pass = (paint) => {
    let px = x0;
    runs.forEach(([r, small], i) => {
      ctx.font = font(small);
      paint(r, px, y + (small ? s * 0.22 : 0));
      px += w[i];
    });
  };
  if (halo) {
    ctx.strokeStyle = halo;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    pass((r, px, py) => ctx.strokeText(r, px, py));
  }
  ctx.fillStyle = color;
  pass((r, px, py) => ctx.fillText(r, px, py));
  ctx.restore();
  return total();
}

/** Double-headed arrow with a centred label, e.g. a crater diameter. */
export function dimension(ctx, x0, x1, y, txt, { color, halo, size = 12, below = true } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  const a = Math.min(6, Math.abs(x1 - x0) / 3);
  for (const [x, dir] of [[x0, 1], [x1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * a, y - a * 0.6);
    ctx.lineTo(x + dir * a, y + a * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  label(ctx, txt, (x0 + x1) / 2, below ? y + 6 : y - 6, { color, halo, size, bold: true, align: 'center', base: below ? 'top' : 'bottom' });
}
