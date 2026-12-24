// Bibliography: all works behind the content, searchable, with the chapters that use them.
import { h } from '../dom.js';
import { sourceRow, sourceUse } from '../sources.js';
import { filterList } from '../filterlist.js';
import { t, getLang } from '../../core/i18n.js';
import { langSwitch } from '../langswitch.js';
import { pageTop } from '../tiles.js';

/** id: one or more entries joined with "+" (a link that names them); without it the whole list. */
export async function render({ id }, app) {
  const { data } = app;
  const use = sourceUse(data);
  const all = [...data.sources.values()].sort((a, b) => a.kurz.localeCompare(b.kurz, getLang(), { numeric: true }));
  const linked = all.filter((s) => id?.split('+').includes(s.id));
  const rows = (linked.length ? linked : all).map((s) => {
    const chapters = use.get(s.id).map((c) => c.id.toUpperCase()).join(', ');
    return { el: sourceRow(s, chapters), text: `${s.kurz} ${s.autoren} ${s.titel} ${s.ort ?? ''} ${s.jahr} ${chapters}` };
  });
  const list = filterList(rows, { placeholder: t('Name, Titel, Jahr oder Kapitel suchen'), label: t('Literatur durchsuchen'), none: t('Keine Quelle gefunden.'), cls: 'source-list' });
  return h(
    'div',
    { class: 'page' },
    pageTop('#/', t('Start'), langSwitch(app)),
    h('h1', {}, t('Literatur')),
    h('p', { class: 'lead' }, t('{n} Quellen hinter den Inhalten. Tippe auf einen Eintrag für Titel, DOI und die Kapitel, in denen er vorkommt.', { n: all.length })),
    linked.length ? h('div', { class: 'chips' }, h('a', { class: 'chip link', href: '#/quellen' }, t('Alle Quellen zeigen'))) : null,
    list.el,
  );
}
