// "Weiterlesen": works from the bibliography (ids from content/quellen.json).
import { h } from '../ui/dom.js';
import { sourceRows } from '../ui/sources.js';
import { t } from '../core/i18n.js';

export function render(block, ctx) {
  return h('div', {}, h('strong', { class: 'callout-title' }, block.titel ?? t('Weiterlesen')), sourceRows(block.refs ?? [], ctx.data));
}
