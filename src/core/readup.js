// "Nachlesen": which passage of a lesson answers a question? Pure functions (unit-tested).
const WORD = /[a-zäöüß0-9]{5,}/g;
const STOP = new Set(['einen', 'einer', 'eines', 'welche', 'welcher', 'welches', 'warum', 'nicht', 'durch', 'gegen', 'deine', 'deinen', 'diese', 'dieser', 'dieses', 'kleiner', 'größer', 'which', 'where', 'there', 'their', 'about', 'because', 'would', 'should']);
// LaTeX commands that say something about the topic; all others are layout
const SYMBOL = /\\(alpha|beta|gamma|delta|theta|lambda|sigma|tau|omega|nu|ln|log|exp|sqrt|sin|cos|tan)\b/g;

/** All strings of a value, however deeply nested. */
function strings(v) {
  if (typeof v === 'string') return [v];
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings);
  return [];
}

/** Word stems (first 7 letters), glossary links and formula symbols of a block. */
function terms(block) {
  const { id, typ, quelle, figur, plot, fluenz, sammlung, ...rest } = block;
  const text = strings(rest).join(' ').toLowerCase();
  const links = [...text.matchAll(/\[\[([a-z0-9-]+)/g)].map((m) => `#${m[1]}`);
  const symbols = text.match(SYMBOL) ?? [];
  const words = (text.replace(/\\[a-z]+/g, ' ').match(WORD) ?? []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 7));
  return new Set([...links, ...symbols, ...words]);
}

const READ = new Set(['text', 'merke', 'formel', 'bild', 'beispiel']);

/** Reading blocks of a lesson, in order. */
export const readingBlocks = (lesson) => lesson.blocks.filter((b) => READ.has(b.typ));

/**
 * Index (within readingBlocks) of the passage that fits the question best: shared words, rare ones count more.
 * Without any match the passage right before the question wins.
 */
export function bestPassage(lesson, question) {
  const blocks = readingBlocks(lesson);
  const sets = blocks.map(terms);
  const want = terms(question);
  const weight = (w) => 1 / sets.filter((s) => s.has(w)).length;
  let best = { score: 0, i: -1 };
  sets.forEach((s, i) => {
    const hits = [...want].filter((w) => s.has(w));
    const score = hits.reduce((sum, w) => sum + weight(w), 0) / Math.sqrt(20 + s.size);
    if (score > best.score) best = { score, i };
  });
  if (best.i >= 0) return best.i;
  const at = lesson.blocks.indexOf(question);
  return Math.max(0, lesson.blocks.slice(0, at < 0 ? undefined : at).filter((b) => READ.has(b.typ)).length - 1);
}
