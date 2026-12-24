// Tiles and rows that several pages share: topics, simulations, lessons, section heads.
import { h } from './dom.js';
import { icon } from './icons.js';
import { passageHref } from '../core/content.js';
import { t } from '../core/i18n.js';

const tint = (stage) => `--tile: var(--st-${String(stage ?? 'a').toLowerCase()})`;

export const topicTile = (x) =>
  h('a', { class: 'tile topic', href: `#/thema/${x.id}`, style: tint(x.stufe) }, h('span', { class: 'tile-ic', html: icon(x.icon, 22) }), h('strong', { class: 'tile-title' }, x.titel), h('span', { class: 'tile-kurz' }, x.kurz));

/** Simulation from data.labor.sims; foot: line at the bottom, e.g. the chapter. */
export const simTile = (s, foot = null) =>
  h('a', { class: 'tile', href: `#/labor/sim/${s.id}`, style: tint(s.stufe) }, h('span', { class: 'tile-ic', html: icon(s.icon, 22) }), h('strong', { class: 'tile-title' }, s.titel), h('span', { class: 'tile-kurz' }, s.kurz), foot ? h('span', { class: 'tile-foot' }, foot) : null);

/** Row that leads to a lesson, or to a passage of it (entry with block). */
export const lessonLink = (entry) =>
  h('a', { class: 'row-link', href: passageHref(entry) }, h('span', { class: 'row-kicker' }, entry.chapter.id.toUpperCase()), h('span', { class: 'row-title' }, entry.lesson.titel), h('span', { class: 'chev', html: icon('chevron', 18) }));

/** Reading time of a lesson; a private pack may leave it out. */
export const readingTime = (lesson) => (lesson.minuten ? t('ca. {m} min', { m: lesson.minuten }) : null);

/** Heading of a section with an optional link on the right. */
export const sectionHead = (title, link = null) => h('div', { class: 'section-head' }, h('h2', {}, title), link ? h('a', { href: link.href }, link.label) : null);

/** Top of a page: way back on the left, buttons on the right. */
export const pageTop = (href, label, ...right) => h('div', { class: 'page-top' }, h('a', { class: 'back', href }, h('span', { html: icon('back', 18) }), label), h('span', { class: 'grow' }), right);
