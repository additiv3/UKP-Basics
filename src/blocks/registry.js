// Block registry: block type 'foo' is rendered by src/blocks/foo.js exporting render(block, ctx).
// Adding a block type = adding a module. Unknown types render a visible placeholder.
import { h } from '../ui/dom.js';
import { t } from '../core/i18n.js';
import { inline } from '../core/richtext.js';
import { sourceNote } from '../ui/sources.js';

const RESERVED = new Set(['registry', 'scoring']);
const modules = new Map();

async function moduleFor(typ) {
  if (!/^[a-z]+$/.test(typ) || RESERVED.has(typ)) return null;
  if (!modules.has(typ)) {
    try {
      modules.set(typ, await import(`./${typ}.js`));
    } catch {
      modules.set(typ, null);
    }
  }
  return modules.get(typ);
}

/**
 * Blocks with a fluence but without its definition in the text carry fluenz: "mittel" (tools/validate_content.py
 * insists on it): the app then names the convention, below the question or at the end of the block.
 */
function fluenceNote() {
  return h('p', { class: 'fluence-note', html: inline(t('$F$, $F_\\mathrm{th}$ in dieser App: [[mittelfluenz|Mittelfluenz]] $E_\\mathrm{p}/(\\pi w_0^2)$')) });
}

/**
 * ctx = { data, mode: 'lesson' | 'review', onScored?, onNext? }
 * Wraps the rendered element: block class, "ungeprüft" badge, fluence definition (unless note is false), source footnote.
 */
export async function renderBlock(block, ctx, note = true) {
  const mod = await moduleFor(String(block.typ));
  if (!mod?.render) {
    return h('div', { class: 'block block-unknown' }, `Unbekannter Blocktyp „${block.typ}"`);
  }
  const el = await mod.render(block, ctx);
  el.classList.add('block', `block-${block.typ}`);
  if (block.id) el.dataset.blockId = block.id;
  if (block.verifiziert === false) {
    el.prepend(h('span', { class: 'badge badge-warn', title: t('Noch nicht gegen Literatur geprüft') }, t('ungeprüft')));
  }
  if (note && block.fluenz === 'mittel') {
    const question = el.querySelector('.quiz-q, .fc-front');
    if (question) question.after(fluenceNote());
    else el.append(fluenceNote());
  }
  if (block.quelle && block.typ !== 'quelle') {
    el.append(sourceNote(block.quelle, ctx.data));
    el.dataset.source = block.quelle;
  }
  return el;
}

/** Blocks that are read together (a page, a sheet): the fluence definition appears only once, at the first block that needs it. */
export async function renderBlocks(blocks, ctx) {
  const first = blocks.find((b) => b.fluenz === 'mittel');
  return Promise.all(blocks.map((b) => renderBlock(b, ctx, b === first)));
}
