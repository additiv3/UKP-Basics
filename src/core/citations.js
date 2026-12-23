// Works named in the texts, "Franz et al. (2023)" or "Yang et al. 2023 und 2024", are recognised by the short form
// of their entry in content/quellen.json ("Franz et al. 2023") and become links to it. Authors need no markup for that.
const LABEL = /^(.+) (\d{4})(?: \(.+\))?$/; // names, year, note that tells works of the same year apart
const JOIN = /\s+(?:und|and|&amp;|&)\s+/g;
const YEARS = '\\d{4}(?:(?:,|\\s+(?:und|and|&amp;))\\s+\\d{4})*';

const bare = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const keyOf = (names, year) => `${bare(names).replace(JOIN, ' & ')} ${year}`;
const pattern = (names) =>
  names
    .split(JOIN)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
    .join('\\s+(?:und|and|&amp;|&)\\s+');

let works = new Map(); // "names year" -> [ids]
let mention = null;

/** sources: Map id -> { kurz } */
export function setSources(sources) {
  works = new Map();
  const names = new Set();
  for (const [id, { kurz }] of sources) {
    const [, who, year] = LABEL.exec(kurz) ?? [];
    if (!who) continue;
    const key = keyOf(who, year);
    works.set(key, [...(works.get(key) ?? []), id]);
    names.add(who).add(bare(who));
  }
  const longestFirst = [...names].sort((a, b) => b.length - a.length).map(pattern);
  // the character before the name is part of the match, because older Safari versions know no look-behind
  mention = longestFirst.length ? new RegExp(`(^|[^\\p{L}\\p{N}-])(${longestFirst.join('|')})(\\s+\\(?)(${YEARS})(\\)?)`, 'gu') : null;
}

/** Address of one or more entries; several where the text does not tell works of the same year apart. */
export const sourceHref = (ids) => `#/quellen/${[ids].flat().join('+')}`;

/** Line of HTML with the works it names turned into links. */
export function linkSources(html) {
  if (!mention) return html;
  return html.replace(mention, (all, before, names, gap, years, close) => {
    const inside = gap.includes('(') && years.length === 4; // "Franz et al. (2023)": the bracket belongs to the link
    const linked = years.replace(/\d{4}/g, (year, at) => {
      const text = (at ? '' : names + gap) + year + (inside ? close : '');
      const ids = works.get(keyOf(names, year));
      return ids ? `<a class="cite" href="${sourceHref(ids)}">${text}</a>` : text;
    });
    return before + linked + (inside ? '' : close);
  });
}

function* strings(value) {
  if (typeof value === 'string') yield value;
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* strings(v);
}

/** Ids of all works a chapter refers to: recommended (weiterlesen), as the source of a block or named in a text. */
export function chapterSources(chapter, sources) {
  const found = new Set((chapter.weiterlesen ?? []).filter((id) => sources.has(id)));
  const blocks = chapter.lektionen.flatMap((l) => l.blocks);
  for (const b of blocks) if (sources.has(b.quelle)) found.add(b.quelle);
  if (!mention) return found;
  const named = [];
  for (const text of strings(blocks))
    for (const [, , names, , years] of text.matchAll(mention)) for (const year of years.match(/\d{4}/g)) named.push(works.get(keyOf(names, year)) ?? []);
  // a name that fits several works counts only if none of them is known to belong to the chapter
  named.sort((a, b) => a.length - b.length);
  for (const ids of named) if (!ids.some((id) => found.has(id))) ids.forEach((id) => found.add(id));
  return found;
}
