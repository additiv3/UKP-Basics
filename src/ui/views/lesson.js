// Lesson: by default one page to read (text, formulas, pictures and animations without the questions), on request the
// pager with the questions in between (pager.js). An address with ?b=<block> opens the lesson at that passage.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../../core/i18n.js';
import { inline } from '../../core/richtext.js';
import * as store from '../../core/store.js';
import { isItem, lessonItemIds, markRead } from '../../core/progress.js';
import { chapterMeta } from '../../core/content.js';
import { visit } from '../../core/device.js';
import { toDay } from '../../core/dates.js';
import { query } from '../../core/router.js';
import { renderBlocks } from '../../blocks/registry.js';
import { langSwitch } from '../langswitch.js';
import { lessonMode, modeSwitch } from '../modeswitch.js';
import { pageTop } from '../tiles.js';
import { pagerPage } from './pager.js';

export async function render({ id, lektion }, app) {
  const entry = app.data.lessons.get(lektion);
  if (entry?.chapter.id !== id) return h('div', { class: 'page' }, pageTop('#/kapitel', t('Kapitel')), h('p', {}, t('Lektion nicht gefunden.')));
  visit(`/kapitel/${id}/${lektion}`);
  return lessonMode() === 'fragen' ? pagerPage(entry, app) : readingPage(entry, app);
}

/** Headings of the lesson as jump marks: titled passages and animations. */
function contents(blocks, els, data) {
  const name = (b) => (b.typ === 'text' ? b.titel : b.typ === 'sim' ? (b.titel ?? data.labor.sims.find((s) => s.id === b.modell)?.titel) : null);
  const marks = blocks.map((b, i) => ({ b, el: els[i], label: name(b) })).filter((m) => m.label);
  if (marks.length < 3) return null;
  return h(
    'nav',
    { class: 'contents', 'aria-label': t('In dieser Lektion') },
    h('strong', {}, t('In dieser Lektion')),
    h('ul', {}, marks.map((m) => h('li', {}, h('button', { type: 'button', onClick: () => m.el.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, m.b.typ === 'sim' ? h('span', { class: 'contents-ic', html: icon('play', 13) }) : null, m.label)))),
  );
}

/** Remembers the passage at the top of the screen, and that the lesson was read once its end came into view. */
function track(path, lessonId, els, end) {
  let current = null;
  const passages = new IntersectionObserver(
    (seen) => {
      for (const e of seen) if (e.isIntersecting) current = e.target.dataset.blockId;
      if (current && end.isConnected) visit(path, current);
    },
    { rootMargin: '-70px 0px -75% 0px' },
  );
  const finish = new IntersectionObserver((seen) => {
    if (!seen.some((e) => e.isIntersecting)) return;
    if (!store.get().read[lessonId]) store.mutate((s) => markRead(s, lessonId, toDay()));
    end.classList.add('read');
  });
  els.slice(1).forEach((el) => passages.observe(el)); // the first passage is the top of the page
  finish.observe(end);
}

async function readingPage({ chapter, lesson }, app) {
  const { data } = app;
  const blocks = lesson.blocks.filter((b) => !isItem(b));
  const els = await renderBlocks(blocks, { data, mode: 'lesson' });
  const at = chapter.lektionen.indexOf(lesson);
  const [prev, next] = [chapter.lektionen[at - 1], chapter.lektionen[at + 1]];
  const questions = lessonItemIds([lesson]).length;
  const home = `#/kapitel/${chapter.id}`;
  const end = h(
    'footer',
    { class: 'read-end' },
    h('p', { class: 'read-mark' }, h('span', { html: icon('check', 18) }), t('Gelesen')),
    questions ? h('a', { class: 'btn btn-wide', href: `#/ueben/${lesson.id}` }, h('span', { html: icon('question', 18) }), t(questions === 1 ? '{n} Frage dazu' : '{n} Fragen dazu', { n: questions })) : null,
    next ? h('a', { class: 'btn btn-primary btn-wide', href: `${home}/${next.id}` }, t('Weiter: {x}', { x: next.titel })) : h('a', { class: 'btn btn-primary btn-wide', href: home }, t('Zum Kapitel')),
    prev ? h('a', { class: 'btn btn-ghost btn-wide', href: `${home}/${prev.id}` }, t('Davor: {x}', { x: prev.titel })) : null,
  );
  const page = h(
    'div',
    { class: 'page lesson reading', dataset: { stage: chapterMeta(data, chapter.id).stufe } },
    h('header', { class: 'topbar' }, h('a', { class: 'back', href: home, 'aria-label': t('Zurück zum Kapitel') }, h('span', { html: icon('back', 18) }), chapter.id.toUpperCase()), modeSwitch(app), langSwitch(app)),
    h('p', { class: 'kicker' }, `${chapter.titel} · ${t('Lektion')} ${at + 1}`),
    h('h1', {}, lesson.titel),
    lesson.kurz ? h('p', { class: 'lead', html: inline(lesson.kurz) }) : null, // lessons of a private pack may have none
    contents(blocks, els, data),
    h('div', { class: 'lesson-blocks' }, els),
    end,
  );
  page.onShow = (fresh) => {
    const target = els.find((el) => el.dataset.blockId === query().get('b'));
    if (fresh && target) {
      target.scrollIntoView({ block: 'start' });
      target.classList.add('flash');
    }
    track(`/kapitel/${chapter.id}/${lesson.id}`, lesson.id, els, end);
  };
  return page;
}
