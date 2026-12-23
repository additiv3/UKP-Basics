// Loads all content JSON (small, precached by the service worker) and builds lookup tables.
// German files are the source of truth; English lives in content/en/* as overlays that only carry
// translated fields (ids, indices and numbers stay in the German file). Missing overlay entries fall back to German.
import { setGlossary } from './richtext.js';
import { setSources } from './citations.js';
import { t } from './i18n.js';
import { loadPack } from './pack.js';

// ?nosw (development) bypasses the HTTP cache so edited content shows up immediately
const DEV = typeof location !== 'undefined' && location.search.includes('nosw');
export const fetchInit = DEV ? { cache: 'no-store' } : undefined;

async function getJson(path, optional = false) {
  try {
    const res = await fetch(path, fetchInit);
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    if (optional) return null;
    throw e;
  }
}

let rawCache = null;
const enCache = { loaded: false, index: null, glossar: null, quellen: null, chapters: new Map() };

async function loadRaw() {
  if (rawCache) return rawCache;
  const index = await getJson('content/index.json');
  const [glossar, quellen, labor] = await Promise.all([getJson('content/glossar.json'), getJson('content/quellen.json'), getJson('content/labor.json')]);
  const chapters = new Map();
  await Promise.all(
    index.kapitel
      .filter((k) => k.datei)
      .map(async (k) => {
        chapters.set(k.id, await getJson(`content/${k.datei}`));
      }),
  );
  rawCache = { index, glossar, quellen, labor, chapters };
  return rawCache;
}

async function loadEn(raw) {
  if (enCache.loaded) return enCache;
  enCache.index = await getJson('content/en/index.json', true);
  enCache.glossar ??= await getJson('content/en/glossar.json', true);
  enCache.quellen = await getJson('content/en/quellen.json', true);
  await Promise.all(
    raw.index.kapitel
      .filter((k) => k.datei)
      .map(async (k) => {
        enCache.chapters.set(k.id, await getJson(`content/en/${k.datei}`, true));
      }),
  );
  enCache.loaded = true;
  return enCache;
}

/** Apply a chapter overlay: chapter text, lesson titles and per-block field overrides. */
function localizeChapter(ch, ov) {
  if (!ov) return ch;
  return {
    ...ch,
    titel: ov.titel ?? ch.titel,
    einleitung: ov.einleitung ?? ch.einleitung,
    ziele: ov.ziele ?? ch.ziele,
    lektionen: ch.lektionen.map((l) => ({
      ...l,
      titel: ov.lektionen?.[l.id] ?? l.titel,
      blocks: l.blocks.map((b) => (ov.blocks?.[b.id] ? { ...b, ...ov.blocks[b.id] } : b)),
    })),
  };
}

function localizeIndex(index, ov) {
  if (!ov) return index;
  return {
    ...index,
    stufen: index.stufen.map((s) => ({ ...s, ...(ov.stufen?.[s.id] ?? {}) })),
    kapitel: index.kapitel.map((k) => ({ ...k, ...(ov.kapitel?.[k.id] ?? {}) })),
  };
}

/** Glossary term with display fields: name (UI language) and alt (the other language's term).
 *  de / en hold the texts of both languages (kurz, definition, mehr), so look-ups and vocab cards can offer the other one. */
function localizeTerm(term, ov, lang, enGloss) {
  const merged = { ...term, ...(ov ?? {}) };
  const en = term.englisch || term.begriff;
  const pickText = (o) => (o ? { kurz: o.kurz, definition: o.definition, mehr: o.mehr } : null);
  const texts = { de: pickText(term), en: pickText(enGloss?.[term.id]) };
  return lang === 'en' ? { ...merged, ...texts, name: en, alt: term.begriff } : { ...merged, ...texts, name: term.begriff, alt: term.englisch ?? '' };
}

const para = (...parts) => parts.filter(Boolean).join('\n\n');

/** Answer side of a vocab card: the term, its meaning, the longer explanation and an English example sentence. */
function vocabBack(term, answer) {
  return para(
    `**${answer}**`,
    term.kurz,
    term.definition,
    term.mehr ? `**${t('Genauer erklärt')}:** ${term.mehr}` : null,
    term.beispiel ? `*${t('Im Satz')}:* ${t('„{s}“', { s: term.beispiel })}` : null,
  );
}

/** The same texts in the other language, shown folded on the card. */
function vocabOther(term, lang) {
  const o = lang === 'en' ? term.de : term.en;
  if (!o?.definition) return null;
  return { label: lang === 'en' ? 'Auf Deutsch lesen' : 'Read in English', text: para(o.kurz, o.definition, o.mehr) };
}

/** Synthetic flashcards (DE->EN and EN->DE) for every glossary term; ids are v.<term>.de / v.<term>.en. */
function vocabCards(terms, lang) {
  const out = [];
  for (const term of terms.values()) {
    if (!term.englisch) continue;
    const other = vocabOther(term, lang);
    out.push(
      {
        id: `v.${term.id}.de`,
        typ: 'karte',
        vok: true,
        term: term.id,
        vorne: `**${term.begriff}**\n\n${t('Wie heißt das auf Englisch?')}`,
        hinten: vocabBack(term, term.englisch),
        extra: other,
      },
      {
        id: `v.${term.id}.en`,
        typ: 'karte',
        vok: true,
        term: term.id,
        vorne: `**${term.englisch}**\n\n${t('Was bedeutet das? Wie heißt es auf Deutsch?')}`,
        hinten: vocabBack(term, term.begriff),
        extra: other,
      },
    );
  }
  return out;
}

/**
 * Merge the private pack (src/core/pack.js) into the public content: its stage goes to the end of the path,
 * its chapters behave like any other chapter. The pack carries its English texts itself (pack.en).
 */
function withPack(raw, pack) {
  if (!pack) return { raw, enIndex: null, enChapters: new Map() };
  const stufe = { id: pack.stufe.id, titel: pack.stufe.titel, beschreibung: pack.stufe.beschreibung ?? '' };
  const metas = pack.kapitel.map((ch) => ({
    id: ch.id,
    stufe: stufe.id,
    titel: ch.titel,
    kurz: ch.kurz ?? '',
    bezug: ch.bezug,
    voraussetzungen: ch.voraussetzungen ?? [],
    privat: true,
  }));
  const index = { ...raw.index, stufen: [...raw.index.stufen.filter((s) => s.id !== stufe.id), stufe], kapitel: [...raw.index.kapitel, ...metas] };
  const chapters = new Map(raw.chapters);
  for (const ch of pack.kapitel) chapters.set(ch.id, ch);
  const en = pack.en ?? {};
  const enIndex = {
    stufen: en.stufe ? { [stufe.id]: en.stufe } : {},
    // only fields that are present, so a missing translation keeps the German text
    kapitel: Object.fromEntries(Object.entries(en.kapitel ?? {}).map(([id, o]) => [id, Object.fromEntries(['titel', 'kurz', 'bezug'].filter((k) => o[k] != null).map((k) => [k, o[k]]))])),
  };
  return { raw: { ...raw, index, chapters }, enIndex, enChapters: new Map(Object.entries(en.kapitel ?? {})) };
}

const dataCache = new Map();

/** Forget the merged content, e.g. after a pack was installed or removed. */
export function resetContentCache() {
  dataCache.clear();
}

export async function loadAll(lang = 'de') {
  if (dataCache.has(lang)) {
    const cached = dataCache.get(lang);
    setGlossary(cached.glossaryNames); // glossary link labels follow the active language
    setSources(cached.sources);
    return cached;
  }
  const publicRaw = await loadRaw();
  const en = lang === 'en' ? await loadEn(publicRaw) : null;
  const merged = withPack(publicRaw, loadPack());
  const raw = merged.raw;

  const mergeOv = (a, b) => (b ? { stufen: { ...(a?.stufen ?? {}), ...b.stufen }, kapitel: { ...(a?.kapitel ?? {}), ...b.kapitel } } : a);
  const index = lang === 'en' ? localizeIndex(raw.index, mergeOv(en.index, merged.enIndex)) : raw.index;
  const chapters = new Map();
  for (const [id, ch] of raw.chapters) chapters.set(id, lang === 'en' ? localizeChapter(ch, en.chapters.get(id) ?? merged.enChapters.get(id)) : ch);

  // the English glossary is small and always loaded, so both languages are at hand in look-ups and vocab cards
  if (!enCache.glossar) enCache.glossar = await getJson('content/en/glossar.json', true);
  const enGloss = enCache.glossar;
  const terms = new Map(raw.glossar.begriffe.map((b) => [b.id, localizeTerm(b, lang === 'en' ? enGloss?.[b.id] : null, lang, enGloss)]));
  const glossaryNames = new Map([...terms.values()].map((b) => [b.id, b.name]));
  setGlossary(glossaryNames);

  const items = new Map(); // quiz/karte id -> { chapter, lesson, block }
  const termChapters = new Map(); // glossary id -> Set(chapter ids)
  for (const chapter of raw.chapters.values()) {
    for (const m of JSON.stringify(chapter).matchAll(/\[\[([a-z0-9-]+)/g)) {
      if (!termChapters.has(m[1])) termChapters.set(m[1], new Set());
      termChapters.get(m[1]).add(chapter.id);
    }
  }
  for (const chapter of chapters.values()) {
    for (const lesson of chapter.lektionen) {
      for (const block of lesson.blocks) {
        if (block.typ === 'quiz' || block.typ === 'karte') items.set(block.id, { chapter, lesson, block });
      }
    }
  }
  const vocabChapter = { id: 'vok', titel: t('Vokabeln'), lektionen: [] };
  const vocabLesson = { id: 'vok.l', titel: t('Fachbegriffe DE ↔ EN') };
  const vocab = vocabCards(terms, lang);
  for (const card of vocab) items.set(card.id, { chapter: vocabChapter, lesson: vocabLesson, block: card });

  const sources = new Map(raw.quellen.quellen.map((q) => [q.id, lang === 'en' ? { ...q, ...(en.quellen?.[q.id] ?? {}) } : q]));
  setSources(sources);
  const data = { lang, index, chapters, items, terms, termChapters, sources, labor: raw.labor, vocab, glossaryNames };
  dataCache.set(lang, data);
  return data;
}

export const chapterMeta = (data, id) => data.index.kapitel.find((k) => k.id === id);
