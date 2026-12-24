// Search field of the start page. While it holds a query, the results replace the page below; the query is part of the
// address (?q=), so "back" from a result returns to the list.
import { h, append, clear } from './dom.js';
import { icon } from './icons.js';
import { formulaBox } from './formula.js';
import { inline } from '../core/richtext.js';
import { snippet, rank, suggest } from '../core/search.js';
import { buildIndex, TYPES } from '../core/searchindex.js';
import { query, setQuery } from '../core/router.js';
import { t } from '../core/i18n.js';

const PER_GROUP = 4;
const indexes = new WeakMap(); // data (one per language) -> index

function indexOf(data) {
  if (!indexes.has(data)) indexes.set(data, buildIndex(data));
  return indexes.get(data);
}

/* ---------- one result ---------- */

const PASSAGES = new Set(['text', 'bild', 'kapitel']); // results that quote the text around the words found
const marked = (runs) => runs.map(([text, hit]) => (hit ? h('mark', {}, text) : text));

/** The entry itself where it is short enough to answer the question on the spot: definition, formula. */
function preview(e, q) {
  if (e.type === 'formel') return formulaBox(e.ref.latex, 'small');
  if (e.type === 'begriff') return h('span', { class: 'hit-text', html: inline(e.ref.kurz) });
  const found = PASSAGES.has(e.type) ? snippet(e.body, q) : null;
  return found ? h('span', { class: 'hit-text' }, marked(found)) : null;
}

const LINK_CLASS = { begriff: 'gl', quelle: 'cite' }; // these open as a sheet on top of the results (main.js)

function row(e, q) {
  const type = TYPES.find((x) => x.id === e.type);
  return h(
    'a',
    { class: `hit ${LINK_CLASS[e.type] ?? ''}`, href: e.href },
    h('span', { class: 'hit-ic', html: icon(e.ref?.icon ?? type.icon, 18) }),
    h('span', { class: 'hit-body' }, h('strong', { html: inline(e.name) }), e.sub ? h('small', { html: inline(e.sub) }) : null, preview(e, q)),
  );
}

/* ---------- list ---------- */

/** Passages under the same heading count once: the best one stands for all of them. */
function onePerHeading(hits) {
  const seen = new Set();
  return hits.filter(({ entry: e }) => {
    const key = e.type === 'text' ? `${e.sub} ${e.name}` : e;
    return !seen.has(key) && seen.add(key);
  });
}

/** box: receives the results; filter: chosen type or ''; pick(type): choose a type. */
function draw(box, data, q, filter, pick) {
  const index = indexOf(data);
  let used = q;
  let hits = onePerHeading(rank(index, q));
  if (!hits.length) {
    used = suggest(index, q);
    if (used) hits = onePerHeading(rank(index, used));
  }
  const groups = TYPES.map((type) => ({ type, hits: hits.filter((x) => x.entry.type === type.id) })).filter((g) => g.hits.length);
  groups.sort((a, b) => b.hits[0].score - a.hits[0].score); // best match first
  const shown = groups.some((g) => g.type.id === filter) ? groups.filter((g) => g.type.id === filter) : groups;
  const chip = (id, label, n) => h('button', { type: 'button', class: `chip btn-chip ${id === filter ? 'on' : ''}`, 'aria-pressed': String(id === filter), onClick: () => pick(id) }, `${label} ${n}`);
  append(clear(box), [
    used && used !== q ? h('p', { class: 'hint' }, t('Nichts zu „{q}“ gefunden. Treffer für „{s}“:', { q, s: used })) : null,
    groups.length > 1 ? h('div', { class: 'chips scroll' }, chip('', t('Alle'), hits.length), groups.map((g) => chip(g.type.id, t(g.type.label), g.hits.length))) : null,
    shown.map((g) => {
      const all = shown.length === 1;
      return h(
        'section',
        { class: 'hits' },
        h('h2', {}, t(g.type.label)),
        (all ? g.hits : g.hits.slice(0, PER_GROUP)).map((x) => row(x.entry, used)),
        !all && g.hits.length > PER_GROUP ? h('button', { type: 'button', class: 'hits-more', onClick: () => pick(g.type.id) }, t('Alle {n} zeigen', { n: g.hits.length })) : null,
      );
    }),
    groups.length ? null : h('div', { class: 'empty' }, h('span', { class: 'empty-icon', html: icon('search', 36) }), h('p', {}, t('Nichts zu „{q}“ gefunden.', { q })), h('p', { class: 'hint' }, t('Versuch es mit einem kürzeren Wort oder dem englischen Begriff.'))),
  ]);
}

/** Search field with its result list. rest: the part of the page that is hidden while there are results. */
export function searchBox(app, rest) {
  const params = query();
  let filter = params.get('typ') ?? '';
  const results = h('div', { class: 'results', 'aria-live': 'polite' });
  const input = h('input', {
    type: 'search',
    class: 'input search-input',
    placeholder: t('Suchen: Begriff, Formel, Thema'),
    'aria-label': t('In der ganzen App suchen'),
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
    value: params.get('q') ?? '',
    onInput: () => {
      filter = '';
      update();
    },
    onKeydown: (e) => {
      if (e.key === 'Enter') input.blur(); // puts the phone keyboard away
      if (e.key === 'Escape') reset();
    },
  });
  const clearBtn = h('button', { type: 'button', class: 'search-clear', 'aria-label': t('Suche leeren'), html: icon('close', 18), onClick: () => { reset(); input.focus(); } });

  function reset() {
    input.value = '';
    filter = '';
    update();
  }
  function update() {
    const q = input.value.trim();
    setQuery({ q, typ: filter });
    clearBtn.hidden = !input.value;
    results.hidden = !q;
    rest.hidden = Boolean(q);
    if (q) draw(results, app.data, q, filter, (type) => { filter = type; update(); window.scrollTo(0, 0); });
    else clear(results);
  }
  update();
  return h('search', { class: 'search' }, h('div', { class: 'search-field' }, h('span', { class: 'search-ic', html: icon('search', 20) }), input, clearBtn), results);
}

/** "/" or Ctrl+K on a keyboard: jump into the search. */
export function searchShortcut(e) {
  const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
  if (!(e.key === '/' && !typing) && !(e.key?.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) return;
  e.preventDefault();
  const field = () => document.querySelector('.search-input');
  const focus = (tries) => (field() ? field().select() : tries && setTimeout(focus, 50, tries - 1)); // until the start page is there
  if (!field()) location.hash = '#/';
  focus(40);
}
