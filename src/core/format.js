// Number formatting for physics values (separators follow the UI language).
import { locale } from './i18n.js';
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const sup = (n) => String(n).replace(/[0-9-]/g, (c) => SUP[c]);

/**
 * Plain number with significant digits and the decimal separator of the language. No thousands separator below 10 000
 * ("1.030 nm" could be read as 1.03 nm), above that a narrow space.
 */
export function plainNum(x, sig = 3) {
  return Number(x)
    .toLocaleString(locale(), { maximumSignificantDigits: sig, useGrouping: false })
    .replace('-', '−')
    .replace(/^(−?)(\d{5,})/, (_, sign, int) => sign + int.replace(/\B(?=(\d{3})+$)/g, '\u202f'));
}

/** Scientific notation: 9,43 · 10¹³ (de) / 9.43 · 10¹³ (en) */
export function sci(x, sig = 3) {
  if (!Number.isFinite(x) || x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  return `${plainNum(m, sig)} · 10${sup(e)}`;
}

/** Plain number for moderate magnitudes, scientific otherwise. */
export function num(x, sig = 3) {
  if (!Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e6 || a < 1e-3)) return sci(x, sig);
  return plainNum(x, sig);
}

const PREFIXES = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T' };

/** Value with SI prefix: si(3.3e7, 'W') -> '33 MW' */
export function si(x, unit, sig = 3) {
  if (!Number.isFinite(x) || x === 0) return `0 ${unit}`;
  let e3 = Math.floor(Math.log10(Math.abs(x)) / 3) * 3;
  e3 = Math.max(-15, Math.min(12, e3));
  return `${plainNum(x / 10 ** e3, sig)} ${PREFIXES[e3]}${unit}`;
}

/** Number for an input field: no thousands separator (the German one is a dot and would be read as a decimal point). */
export function inputNum(x, sig = 4) {
  const s = String(Number(Number(x).toPrecision(sig)));
  return locale() === 'de-DE' ? s.replace('.', ',') : s;
}

/** Parse 12,5 | 1.2e13 | 1,2 x 10^13 | 10^13 -> number (NaN if unreadable). */
export function parseNumber(input) {
  const s = String(input)
    .trim()
    .replace(/(\d)\s(?=\d{3}(?!\d))/g, '$1') // 37 000
    .replace(/\s+/g, ' ')
    .replace(',', '.')
    .replace(/−/g, '-');
  let m = /^([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)$/.exec(s);
  if (m) return Number(m[1]);
  m = /^([+-]?\d*\.?\d+)?\s*(?:[x×*·]\s*)?10\s*\^\s*\(?([+-]?\d+)\)?$/.exec(s);
  if (m) return (m[1] === undefined ? 1 : Number(m[1])) * 10 ** Number(m[2]);
  return NaN;
}
