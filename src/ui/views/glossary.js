// Glossary: searchable bilingual list and term detail with links back to chapters.
// Terms show the UI-language name first and the other language in brackets.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { inline, rich } from '../../core/richtext.js';
import { t, getLang } from '../../core/i18n.js';
import { langSwitch } from '../langswitch.js';
import { sourceNote } from '../sources.js';
import { filterList } from '../filterlist.js';
import { pageTop } from '../tiles.js';

const termRow = (x) =>
  h('a', { class: 'gloss-row', href: `#/glossar/${x.id}` }, h('span', { class: 'gloss-body' }, h('strong', {}, x.name), x.alt && x.alt !== x.name ? h('small', {}, ` (${x.alt})`) : null, h('span', { class: 'gloss-short', html: inline(x.kurz) })), h('span', { class: 'chev', html: icon('chevron', 18) }));

export async function renderList(_params, app) {
  const terms = [...app.data.terms.values()].sort((a, b) => a.name.localeCompare(b.name, getLang()));
  const list = filterList(
    terms.map((x) => ({ el: termRow(x), text: `${x.begriff} ${x.englisch ?? ''} ${x.kurz}` })),
    { placeholder: t('Begriff suchen (DE oder EN)'), label: t('Glossar durchsuchen'), none: t('Kein Begriff gefunden.'), cls: 'gloss-list' },
  );
  return h(
    'div',
    { class: 'page' },
    pageTop('#/', t('Start'), langSwitch(app)),
    h('h1', {}, t('Glossar')),
    h('p', { class: 'lead' }, t('{n} Begriffe in Deutsch und Englisch, verlinkt aus den Lektionen.', { n: terms.length })),
    h('div', { class: 'chips' }, h('a', { class: 'chip link', href: '#/vokabeln' }, t('Als Vokabelkarten üben'))),
    list.el,
  );
}

export async function renderTerm({ id }, app) {
  const x = app.data.terms.get(id);
  const back = pageTop('#/glossar', t('Glossar'), langSwitch(app));
  if (!x) return h('div', { class: 'page' }, back, h('p', {}, t('Begriff nicht gefunden.')));
  const chapters = [...(app.data.termChapters.get(id) ?? [])].map((cid) => app.data.chapters.get(cid)).filter(Boolean);
  const see = (x.siehe ?? []).map((sid) => app.data.terms.get(sid)).filter(Boolean);
  return h(
    'div',
    { class: 'page' },
    back,
    h('h1', {}, x.name),
    x.alt && x.alt !== x.name ? h('p', { class: 'kicker' }, `${getLang() === 'en' ? 'DE' : 'EN'}: ${x.alt}`) : null,
    x.verifiziert === false ? h('span', { class: 'badge badge-warn static' }, t('ungeprüft')) : null,
    h('div', { class: 'prose', html: rich(x.definition) }),
    x.mehr ? h('div', { class: 'term-more' }, h('strong', { class: 'term-more-title', html: `${icon('bulb', 16)} ${t('Genauer erklärt')}` }), h('div', { class: 'prose', html: rich(x.mehr) })) : null,
    x.beispiel ? h('div', { class: 'term-example' }, h('span', { class: 'term-example-label' }, t('Im Satz (Englisch)')), h('p', { html: inline(x.beispiel) })) : null,
    see.length ? h('section', {}, h('h2', {}, t('Siehe auch')), h('div', { class: 'chips' }, see.map((s) => h('a', { class: 'chip link', href: `#/glossar/${s.id}` }, s.name)))) : null,
    chapters.length ? h('section', {}, h('h2', {}, t('Vorkommen in Kapiteln')), h('div', { class: 'chips' }, chapters.map((c) => h('a', { class: 'chip link', href: `#/kapitel/${c.id}` }, `${c.id.toUpperCase()} ${c.titel}`)))) : null,
    x.quelle ? sourceNote(x.quelle, app.data) : null,
  );
}
