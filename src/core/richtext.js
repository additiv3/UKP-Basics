import { t, isEn } from './i18n.js';
import { linkSources } from './citations.js';

// Mini markup for content strings -> safe HTML.
//   **fett**   *kursiv*   $latex$ (KaTeX)   `code`   [[glossar-id]] / [[glossar-id|Anzeigetext]]
//   Blank line = new paragraph; lines starting with "- " = list; "1. " = numbered list.
//   Works named in a paragraph ("Franz et al. (2023)") link to the bibliography without markup.
let glossaryTerms = new Map(); // id -> display name

export function setGlossary(map) {
  glossaryTerms = map;
}

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function math(latex, display = false) {
  try {
    if (globalThis.katex) {
      return globalThis.katex.renderToString(latex, { displayMode: display, throwOnError: false, output: 'html' });
    }
  } catch {
    /* fall through to plain code */
  }
  return `<code>${esc(latex)}</code>`;
}

// Formulas exist only once, in German. These words and indices read differently in English.
const FORMULA_WORDS = {
  ges: 'tot',
  krit: 'crit',
  Fl: 'area',
  Rand: 'edge',
  Spur: 'track',
  Fokus: 'focus',
  Gauß: 'Gauss',
  'Gau\\ss': 'Gauss',
  Lawine: 'avalanche',
  Photoionisation: 'photoionization',
  Rekombination: 'recombination',
  '(Mittelfluenz)': '(mean fluence)',
};

/** Formula in the UI language: whole formulas with \text may have an entry in the UI dictionary, else word by word; the decimal separator follows. */
export function tex(latex) {
  const s = /\\text\{/.test(latex) ? t(latex) : latex;
  if (!isEn()) return s.replace(/(\d)\.(\d)/g, '$1{,}$2');
  return s.replace(/\{,\}/g, '.').replace(/\\(text|mathrm)\{([^{}]*)\}/g, (m, cmd, word) => (FORMULA_WORDS[word] ? `\\${cmd}{${FORMULA_WORDS[word]}}` : m));
}

function plain(segment) {
  let t = esc(segment);
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  t = t.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => {
    const name = label ?? esc(glossaryTerms.get(id) ?? id);
    return `<a class="gl" href="#/glossar/${id}">${name}</a>`;
  });
  return t;
}

// "F_th" in plain labels: symbol and index
const INDEX = /([A-Za-z\u0370-\u03ff])_([A-Za-z0-9]+)/g;

/** Plain UI label -> HTML with real subscripts: "F_th (Mittelfluenz)". No other markup. */
export const sub = (s) => esc(s).replace(INDEX, '$1<sub>$2</sub>');

/** The same split into runs for canvas text: [[text, isIndex], ...]. */
export function indexRuns(txt) {
  const out = [];
  let last = 0;
  for (const m of String(txt).matchAll(INDEX)) {
    out.push([txt.slice(last, m.index + 1), false], [m[2], true]);
    last = m.index + m[0].length;
  }
  out.push([String(txt).slice(last), false]);
  return out.filter(([s]) => s);
}

// a formula or code (set aside as \u0001index\u0002) together with the brackets, quotes and punctuation that touch it
const UNIT = /(?:[([„“‚‘]|&quot;)*\u0001(\d+)\u0002(?:[)\].,;:!?…“”‘’%-]|&quot;)*/g;

/** One line of text (no paragraph wrapping). */
export function inline(str) {
  const parts = []; // set aside, so that the markup around them stays in one piece
  const text = String(str).replace(/\$([^$]+)\$|`([^`]+)`/g, (_, latex, code) => `\u0001${parts.push(latex ? math(latex) : `<code>${esc(code)}</code>`) - 1}\u0002`);
  // .unit: no line break inside or before the punctuation, unless it is wider than the line
  return plain(text).replace(UNIT, (m, i) => `<span class="unit">${m.replace(/\u0001\d+\u0002/, () => parts[i])}</span>`);
}

const line = (s) => linkSources(inline(s));

/** Paragraphs and lists. Accepts a string or an array of paragraph strings. */
export function rich(input) {
  const text = Array.isArray(input) ? input.join('\n\n') : String(input ?? '');
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => /^- /.test(l))) return `<ul>${lines.map((l) => `<li>${line(l.slice(2))}</li>`).join('')}</ul>`;
      if (lines.every((l) => /^\d+\. /.test(l)))
        return `<ol>${lines.map((l) => `<li>${line(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
      return `<p>${line(lines.join(' '))}</p>`;
    })
    .join('');
}
