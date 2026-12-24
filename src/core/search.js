// Search as you type: ignores case, accents, index notation and the order of the words.

const GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', η: 'eta', θ: 'theta', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ϕ: 'phi', χ: 'chi', ω: 'omega' };

/** Text to search in: lower case, without accents ("García" becomes "garcia"), M² as m2, w₀ as w0, δ as delta. */
export const searchable = (s) =>
  String(s)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[α-ωϕ]/g, (c) => GREEK[c] ?? c);

/** The words of a query, each with its spellings: "ueberlapp" also finds "Überlapp". */
export function words(query) {
  return searchable(query)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => [...new Set([w, w.replace(/([aou])e/g, '$1')])]);
}

const has = (text, spellings) => spellings.some((w) => text.includes(w));

/** True if every word of the query occurs in text; text has gone through searchable(). An empty query matches everything. */
export const matches = (text, query) => words(query).every((w) => has(text, w));

/* ---------- ranking ---------- */

// end beats start: an "Ablationsschwelle" is a "Schwelle", the "Schwellenjäger" is something else
const POINTS = { title: 100, word: 55, end: 48, start: 40, inside: 22, tag: 18, text: 5, first: 5 };
const isLetter = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

function titleScore(title, w) {
  if (title === w) return POINTS.title;
  let best = 0;
  for (let at = title.indexOf(w); at >= 0; at = title.indexOf(w, at + 1)) {
    const [open, close] = [!isLetter(title[at - 1]), !isLetter(title[at + w.length])];
    const points = open && close ? POINTS.word : close ? POINTS.end : open ? POINTS.start : POINTS.inside;
    best = Math.max(best, points + (at === 0 ? POINTS.first : 0));
  }
  return best;
}

const wordScore = (e, spellings) => Math.max(...spellings.map((w) => titleScore(e.title, w) || (e.tags.includes(w) ? POINTS.tag : e.text.includes(w) ? POINTS.text : 0)));

/**
 * Entries that contain every word of the query, best first. entries: { title, tags, text } (all searchable), weight?.
 * A hit in the title counts most, short titles beat long ones.
 */
export function rank(entries, query) {
  const list = words(query);
  if (!list.length) return [];
  const out = [];
  for (const e of entries) {
    let sum = 0;
    for (const w of list) {
      const s = wordScore(e, w);
      if (!s) {
        sum = 0;
        break;
      }
      sum += s;
    }
    if (sum) out.push({ entry: e, score: (sum / list.length) * (e.weight ?? 1) - Math.min(e.title.length, 60) / 60 });
  }
  return out.sort((a, b) => b.score - a.score);
}

/* ---------- nothing found: the closest words ---------- */

/** Edit distance of two words (swapped neighbours count once), or limit + 1 as soon as it is larger. */
function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before = [];
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    if (Math.min(...next) > limit) return limit + 1;
    [before, row] = [row, next];
  }
  return row[b.length];
}

/** The query with its unknown words replaced by the closest ones from titles and tags, or null. */
export function suggest(entries, query) {
  const known = new Set(entries.flatMap((e) => `${e.title} ${e.tags}`.match(/[\p{L}\p{N}]{3,}/gu) ?? []));
  let changed = false;
  const out = words(query).map((spellings) => {
    if (entries.some((e) => has(e.title, spellings) || has(e.tags, spellings) || has(e.text, spellings))) return spellings[0];
    const word = spellings.at(-1);
    const limit = word.length > 7 ? 2 : word.length > 3 ? 1 : 0;
    let best = null;
    for (const k of known) {
      // the start of a longer word is enough: "schwlle" finds "schwellfluenz"
      const d = Math.min(distance(word, k, limit), distance(word, k.slice(0, word.length), limit), distance(word, k.slice(0, word.length + 1), limit));
      if (d <= limit && (!best || d < best.d || (d === best.d && k.length < best.k.length))) best = { k, d };
    }
    if (best) changed = true;
    return best?.k ?? spellings[0];
  });
  return changed ? out.join(' ') : null;
}

/* ---------- plain text of the content markup ---------- */

/** LaTeX -> something you would type: F_\mathrm{th} becomes "Fth", \delta "δ". Layout commands disappear. */
const plainTex = (s) =>
  s
    .replace(/\\(?:text|mathrm|mathit|mathbf|operatorname)\{([^{}]*)\}/g, '$1')
    .replace(/\\(alpha|beta|gamma|delta|epsilon|varepsilon|eta|theta|kappa|lambda|mu|nu|pi|rho|sigma|tau|varphi|phi|chi|omega|Delta|Lambda|Omega|Phi|Theta)(?![A-Za-z])/g, (_, g) => ({ varepsilon: 'ε', varphi: 'φ', Delta: 'Δ', Lambda: 'Λ', Omega: 'Ω', Phi: 'Φ', Theta: 'Θ' })[g] ?? Object.keys(GREEK).find((k) => GREEK[k] === g) ?? g)
    .replace(/\\(?:frac|tfrac|dfrac)\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
    .replace(/\\cdot|\\times/g, '·')
    .replace(/\\approx/g, '≈')
    .replace(/\{,\}/g, ',')
    .replace(/\\[a-zA-Z]+|\\[,;:! ]/g, ' ')
    .replace(/[_^{}&\\]/g, '')
    .replace(/\s+/g, ' ');

/** Content markup (see richtext.js) -> plain text for the index and for snippets. termName: id -> name of a glossary term. */
export const plainText = (value, termName = (id) => id) =>
  (Array.isArray(value) ? value.join(' ') : String(value ?? ''))
    .replace(/\$([^$]+)\$/g, (_, x) => plainTex(x))
    .replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => label ?? termName(id))
    .replace(/\*\*|`/g, '')
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*/g, '$1$2')
    .replace(/^(?:- |\d+\. )/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Piece of text around the first hit: [[string, isHit], …] for highlighting, or null if no word occurs as typed.
 * Accents are compared letter by letter, so the positions stay right.
 */
export function snippet(text, query, len = 130) {
  const folded = [...text].map((c) => searchable(c));
  const flat = folded.join('');
  const at = []; // position in flat -> index of the letter
  folded.forEach((f, i) => { for (let k = 0; k < f.length; k++) at.push(i); });
  const letters = [...text];
  const marks = [];
  for (const spellings of words(query)) {
    for (const w of spellings) {
      const p = flat.indexOf(w);
      if (p < 0) continue;
      marks.push([at[p], (at[p + w.length - 1] ?? letters.length - 1) + 1]);
      break;
    }
  }
  if (!marks.length) return null;
  marks.sort((a, b) => a[0] - b[0]);
  let from = Math.max(0, marks[0][0] - 40);
  while (from > 0 && letters[from - 1] !== ' ') from -= 1;
  let to = Math.min(letters.length, from + len);
  while (to < letters.length && letters[to] !== ' ') to += 1;
  const out = [];
  let i = from;
  const push = (a, b, hit) => b > a && out.push([letters.slice(a, b).join(''), hit]);
  for (const [a, b] of marks) {
    if (a < i || a >= to) continue;
    push(i, a, false);
    push(a, b, true);
    i = b;
  }
  push(i, to, false);
  if (from > 0) out.unshift(['… ', false]);
  if (to < letters.length) out.push([' …', false]);
  return out;
}
