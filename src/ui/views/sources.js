// Bibliography: all works behind the content, searchable, with the chapters that use them.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { sourceRow, sourceUse } from '../sources.js';
import { matches, searchable } from '../../core/search.js';
import { t, getLang } from '../../core/i18n.js';
import { langSwitch } from '../langswitch.js';

export async function render({ id }, app) {
  const { data } = app;
  const use = sourceUse(data);
  const rows = [...data.sources.values()]
    .sort((a, b) => a.kurz.localeCompare(b.kurz, getLang(), { numeric: true }))
    .map((s) => {
      const chapters = use.get(s.id).map((c) => c.id.toUpperCase()).join(', ');
      return { id: s.id, text: searchable(`${s.kurz} ${s.autoren} ${s.titel} ${s.ort ?? ''} ${s.jahr} ${chapters}`), el: sourceRow(s, chapters) };
    });
  const list = h('div', { class: 'source-list' });
  const empty = h('p', { class: 'hint', hidden: true }, t('Keine Quelle gefunden.'));
  const draw = (hits) => {
    list.replaceChildren(...hits.map((r) => r.el));
    empty.hidden = hits.length > 0;
  };
  const search = h('input', {
    type: 'search',
    class: 'input',
    placeholder: t('Name, Titel, Jahr oder Kapitel suchen'),
    'aria-label': t('Literatur durchsuchen'),
    autocomplete: 'off',
    onInput: () => draw(rows.filter((r) => matches(r.text, search.value))),
  });
  const linked = id ? rows.filter((r) => id.split('+').includes(r.id)) : [];
  draw(linked.length ? linked : rows);
  return h(
    'div',
    { class: 'page' },
    h('div', { class: 'row-between' }, h('a', { class: 'back', href: '#/glossar' }, h('span', { html: icon('back', 18) }), t('Glossar')), langSwitch(app)),
    h('h1', {}, t('Literatur')),
    h('p', { class: 'lead' }, t('{n} Quellen hinter den Inhalten. Tippe auf einen Eintrag für Titel, DOI und die Kapitel, in denen er vorkommt.', { n: rows.length })),
    search,
    list,
    empty,
  );
}
