// Bibliography: rows that lead to an entry, and the entry itself as a sheet on top of the page.
import { h, append, toast } from './dom.js';
import { icon } from './icons.js';
import { openSheet } from './sheet.js';
import { chapterSources, sourceHref } from '../core/citations.js';
import { t } from '../core/i18n.js';

/** Name of a source below a block or term: link if it is in the bibliography, else plain text. */
export function sourceNote(ref, data) {
  const s = data?.sources?.get(ref);
  return h('p', { class: 'src-note' }, t('Quelle:'), ' ', s ? h('a', { class: 'cite', href: sourceHref(ref) }, s.kurz) : t(ref));
}

/** Compact row: short form and title. note: extra line, e.g. the chapters. */
export const sourceRow = (s, note = null) =>
  h('a', { class: 'source-row cite', href: sourceHref(s.id) }, h('span', { class: 'gloss-body' }, h('strong', {}, s.kurz), h('span', { class: 'gloss-short' }, s.titel), note ? h('small', {}, note) : null), h('span', { class: 'chev', html: icon('chevron', 18) }));

export const sourceRows = (ids, data) => h('div', { class: 'source-list' }, [...ids].map((id) => data.sources.get(id)).filter(Boolean).map((s) => sourceRow(s)));

/** Map id -> chapters that refer to the source, sorted by number (worked out once per language). */
export function sourceUse(data) {
  if (!data.sourceUse) {
    data.sourceUse = new Map([...data.sources.keys()].map((id) => [id, []]));
    for (const { id } of data.index.kapitel) {
      const chapter = data.chapters.get(id);
      if (chapter) for (const ref of chapterSources(chapter, data.sources)) data.sourceUse.get(ref).push(chapter);
    }
    for (const chapters of data.sourceUse.values()) chapters.sort((a, b) => a.id.localeCompare(b.id));
  }
  return data.sourceUse;
}

async function copyDoi(doi) {
  try {
    await navigator.clipboard.writeText(doi);
    toast(t('DOI kopiert'));
  } catch {
    toast(doi);
  }
}

function entry(s, data) {
  const chapters = sourceUse(data).get(s.id);
  return h(
    'article',
    { class: 'source-entry' },
    h('h2', { class: 'term-title' }, s.kurz),
    h('p', { class: 'source-title' }, s.titel),
    h('p', { class: 'small' }, s.autoren, h('br'), `${s.ort ?? ''}${s.ort && !String(s.ort).includes(s.jahr) ? ` (${s.jahr})` : ''}`),
    s.doi
      ? h(
          'div',
          { class: 'btn-row' },
          h('a', { class: 'btn btn-slim', href: `https://doi.org/${s.doi}`, target: '_blank', rel: 'noopener' }, h('span', { html: icon('external', 18) }), t('Original öffnen')),
          h('button', { type: 'button', class: 'btn btn-slim', onClick: () => copyDoi(s.doi) }, h('span', { html: icon('copy', 18) }), t('DOI kopieren')),
        )
      : null,
    chapters?.length ? h('div', { class: 'term-see' }, h('strong', {}, t('Vorkommen in Kapiteln')), h('div', { class: 'chips' }, chapters.map((c) => h('a', { class: 'chip link', href: `#/kapitel/${c.id}` }, `${c.id.toUpperCase()} ${c.titel}`)))) : null,
  );
}

/** ids: usually one; several if the text does not tell two works of the same year apart. preferred: the one the block names as its source. */
export function openSourceSheet(ids, app, preferred) {
  const entries = [...ids].sort((a, b) => (b === preferred) - (a === preferred)).map((id) => app.data.sources.get(id)).filter(Boolean);
  if (!entries.length) return;
  const sheet = openSheet({ label: t('Quelle'), actions: [h('button', { type: 'button', class: 'btn btn-primary', onClick: () => sheet.close() }, t('Zurück zum Text'))] });
  append(sheet.body, [
    h('p', { class: 'kicker' }, t('Quelle')),
    entries.length > 1 ? h('p', { class: 'hint' }, t('Zu dieser Angabe passen mehrere Arbeiten:')) : null,
    entries.map((s) => entry(s, app.data)),
    h('p', { class: 'hint' }, t('Mit der DOI legst du den Eintrag in Zotero an (Zauberstab-Symbol). Vor dem Zitieren die Angaben am Original prüfen.')),
  ]);
}
