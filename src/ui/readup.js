// "Nachlesen" after a wrong answer: the lesson text in a bottom sheet, opened at the passage that fits the question.
// The question stays where it is; closing the sheet returns to it.
import { h } from './dom.js';
import { openSheet } from './sheet.js';
import { renderBlocks } from '../blocks/registry.js';
import { readingBlocks, bestPassage } from '../core/readup.js';
import { t } from '../core/i18n.js';

/** Lesson entry { chapter, lesson, block } of a question, or null (vocabulary cards have no lesson). */
const entryOf = (id, data) => {
  const e = data?.items?.get(id);
  return e?.lesson?.blocks && readingBlocks(e.lesson).length ? e : null;
};

async function openReadUp({ chapter, lesson, block }, data) {
  const back = h('button', { type: 'button', class: 'btn btn-primary', onClick: () => sheet.close() }, t('Zurück zur Frage'));
  const sheet = openSheet({ label: t('Nachlesen'), title: t('Nachlesen'), cls: 'read-up', actions: [back] });
  const blocks = readingBlocks(lesson);
  const els = await renderBlocks(blocks, { data, mode: 'lesson' });
  const hit = els[bestPassage(lesson, block)];
  hit.classList.add('read-hit');
  sheet.body.append(h('p', { class: 'kicker' }, `${chapter.titel} · ${lesson.titel}`), h('div', { class: 'lesson-blocks' }, els));
  // blocks have their final height only after layout
  requestAnimationFrame(() => {
    sheet.body.scrollTop += hit.getBoundingClientRect().top - sheet.body.getBoundingClientRect().top - 12;
  });
}

/** Button for a question or card; null if there is nothing to read. */
export function readUpButton(id, ctx, cls = 'btn btn-ghost') {
  const entry = entryOf(id, ctx?.data);
  return entry ? h('button', { type: 'button', class: cls, onClick: () => openReadUp(entry, ctx.data) }, t('Nachlesen')) : null;
}
