// Everything the search finds, as one flat list: { type, title, tags, text } in searchable form (see search.js), plus
// what the result list shows: name, sub (second line), href, body (plain text for the snippet) and ref (the entry itself).
import { searchable, plainText } from './search.js';
import { passageHref, shortTitle } from './content.js';

/** Result groups in the order of the filter chips; weight: a term beats a passage that only mentions the word. */
export const TYPES = [
  { id: 'thema', label: 'Themen', icon: 'bulb', weight: 1.5 },
  { id: 'begriff', label: 'Begriffe', icon: 'book', weight: 1.3 },
  { id: 'formel', label: 'Formeln', icon: 'sigma', weight: 1.15 },
  { id: 'sim', label: 'Animationen', icon: 'play', weight: 1.15 },
  { id: 'kapitel', label: 'Kapitel', icon: 'path', weight: 1 },
  { id: 'bild', label: 'Bilder', icon: 'image', weight: 0.8 },
  { id: 'text', label: 'Textstellen', icon: 'text', weight: 0.7 },
  { id: 'norm', label: 'Konstanten und Normen', icon: 'ruler', weight: 0.9 },
  { id: 'quelle', label: 'Quellen', icon: 'quote', weight: 0.6 },
];
const WEIGHT = Object.fromEntries(TYPES.map((x) => [x.id, x.weight]));

/** Reading texts of a block, without the questions (they would give away the answers). */
const READ = { text: ['inhalt'], merke: ['inhalt'], beispiel: ['aufgabe'], formel: ['erklaerung'], bild: ['unterschrift', 'schritte'] };

/** data: see content.js */
export function buildIndex(data) {
  const name = (id) => data.glossaryNames.get(id) ?? id;
  const plain = (x) => plainText(x, name);
  const out = [];
  const add = (type, { name: label, tags = '', body = '', ...rest }) =>
    out.push({ type, name: label, body, title: searchable(plain(label)), tags: searchable(tags), text: searchable(body), weight: WEIGHT[type], ...rest });

  for (const x of data.topics.values()) add('thema', { name: x.titel, tags: `${x.kurz} ${x.suche ?? ''}`, body: plain(x.inhalt), sub: x.kurz, href: `#/thema/${x.id}`, ref: x });
  for (const x of data.terms.values()) add('begriff', { name: x.name, tags: `${x.begriff} ${x.englisch ?? ''}`, body: plain([x.kurz, x.definition, x.mehr ?? '']), sub: x.alt === x.name ? '' : x.alt, href: `#/glossar/${x.id}`, ref: x });
  for (const [list, path] of [['sims', 'sim'], ['spiele', 'spiel']])
    for (const s of data.labor[list]) add('sim', { name: s.titel, tags: s.kurz, sub: s.kurz, href: `#/labor/${path}/${s.id}`, ref: s });

  for (const meta of data.index.kapitel) {
    const chapter = data.chapters.get(meta.id);
    if (!chapter) continue;
    const no = meta.id.toUpperCase();
    add('kapitel', { name: meta.titel, tags: `${no} ${shortTitle(meta)} ${meta.kurz}`, body: plain(chapter.einleitung), sub: `${no} · ${meta.kurz}`, href: `#/kapitel/${meta.id}`, weight: 1.1 });
    for (const lesson of chapter.lektionen) {
      add('kapitel', { name: lesson.titel, tags: `${no} ${meta.titel}`, body: plain(lesson.kurz ?? ''), sub: `${no} · ${meta.titel}`, href: passageHref({ chapter, lesson }) });
      let heading = lesson.titel; // passages without a heading of their own belong to the one before
      for (const block of lesson.blocks) {
        const fields = READ[block.typ];
        if (!fields) continue;
        if (block.typ === 'text') heading = block.titel ?? heading;
        const body = plain(fields.flatMap((f) => block[f] ?? []));
        const where = { sub: `${no} · ${lesson.titel}`, href: passageHref({ chapter, lesson, block }), ref: block };
        if (block.typ === 'formel') {
          if (block.sammlung) add('formel', { name: block.titel, tags: `${block.sammlung} ${plain(`$${block.latex}$`)} ${plain(`$${block.latex}$`).replace(/\s/g, '')}`, body, ...where });
        } else if (block.typ === 'bild') add('bild', { name: block.unterschrift ?? block.schritte?.[0] ?? lesson.titel, tags: (block.teile ?? []).map((p) => p.titel).join(' '), body, ...where });
        else add('text', { name: block.titel ?? heading, body, ...where });
      }
    }
  }

  for (const k of data.referenz.konstanten) add('norm', { name: k.name, tags: plain(`$${k.symbol}$`), sub: plain(`$${k.wert}$`), href: '#/konstanten', ref: k });
  for (const n of data.referenz.normen) add('norm', { name: n.nummer, tags: n.nummer.replace(/\s/g, ''), body: `${n.titel}. ${plain(n.wozu)}`, sub: n.titel, href: '#/normen' });
  for (const r of data.referenz.faustformeln) add('formel', { name: r.titel, tags: plain(`$${r.latex}$`), body: r.hinweis ?? '', sub: r.hinweis ?? '', href: '#/formeln', ref: r });
  for (const s of data.sources.values()) add('quelle', { name: s.kurz, tags: `${s.autoren} ${s.jahr} ${s.ort ?? ''}`, body: s.titel, sub: s.titel, href: `#/quellen/${s.id}`, ref: s });
  return out;
}
