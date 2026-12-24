// Pages to look things up: formulas (collected from the chapters) with rules of thumb, constants, standards.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { formulaBox } from '../formula.js';
import { filterList } from '../filterlist.js';
import { pageTop } from '../tiles.js';
import { langSwitch } from '../langswitch.js';
import { math, inline, rich } from '../../core/richtext.js';
import { plainText } from '../../core/search.js';
import { passageHref } from '../../core/content.js';
import { PREFIXES } from '../../core/calc.js';
import { supNum } from '../../sims/kit.js';
import { t } from '../../core/i18n.js';

const page = (app, title, lead, ...body) => h('div', { class: 'page' }, pageTop('#/', t('Start'), langSwitch(app)), h('h1', {}, title), h('p', { class: 'lead' }, lead), body);

/* ---------- formulas ---------- */

const unit = (u) => h('p', { class: 'formula-unit' }, t('Einheit:'), ' ', h('span', { html: math(u.includes('\\') ? u : `\\mathrm{${u}}`) }));

function formulaCard(entry) {
  const { block, chapter, lesson } = entry;
  return h(
    'article',
    { class: 'fcard' },
    h('div', { class: 'fcard-top' }, h('strong', { html: inline(block.titel) }), h('span', { class: 'chip small' }, block.sammlung)),
    formulaBox(block.latex),
    block.einheit ? unit(block.einheit) : null,
    block.erklaerung ? h('div', { class: 'prose small', html: rich(block.erklaerung) }) : null,
    h('a', { class: 'fcard-src', href: passageHref(entry) }, `${chapter.id.toUpperCase()} · ${lesson.titel}`, h('span', { html: icon('chevron', 14) })),
  );
}

/** By chapter number (from the pulse to the experiment), the maths tools of K00 at the end. */
const rank = ({ chapter }) => (chapter.id === 'k00' ? 'z' : chapter.id);

export async function renderFormulas(_params, app) {
  const { data } = app;
  const entries = [...data.blocks.values()].filter(({ block }) => block.typ === 'formel' && block.sammlung).sort((a, b) => rank(a).localeCompare(rank(b)));
  const formulas = entries.map((entry) => {
    const b = entry.block;
    return { cat: b.sammlung, el: formulaCard(entry), text: `${b.titel} ${b.sammlung} ${b.erklaerung ?? ''} ${plainText(`$${b.latex}$`)}` };
  });
  const list = filterList(formulas, { placeholder: t('Formel oder Größe suchen'), label: t('Formeln durchsuchen'), none: t('Keine Formel gefunden.'), cls: 'formula-list' });
  const pick = (chip, cat) => {
    for (const c of chips) c.classList.toggle('on', c === chip);
    list.only((x) => !cat || x.cat === cat);
  };
  const chips = [null, ...new Set(formulas.map((f) => f.cat))].map((cat) => h('button', { type: 'button', class: `chip btn-chip ${cat ? '' : 'on'}`, onClick: (e) => pick(e.currentTarget, cat) }, cat ?? t('Alle')));
  const [field, ...results] = list.el;
  return page(
    app,
    t('Formeln'),
    t('{n} Formeln aus den Kapiteln. Unter jeder Formel steht, wo sie erklärt wird.', { n: formulas.length }),
    field,
    h('div', { class: 'chips scroll' }, chips),
    results,
    h('h2', {}, t('Faustformeln')),
    h('div', { class: 'formula-list' }, data.referenz.faustformeln.map((r) => h('article', { class: 'fcard' }, h('strong', {}, r.titel), formulaBox(r.latex), r.hinweis ? h('p', { class: 'hint' }, r.hinweis) : null))),
  );
}

/* ---------- constants ---------- */

export async function renderConstants(_params, app) {
  return page(
    app,
    t('Konstanten'),
    t('Exakte SI-Werte seit 2019 bzw. CODATA 2022 (gerundet dargestellt).'),
    h('div', { class: 'const-grid' }, app.data.referenz.konstanten.map((k) => h('div', { class: 'const' }, h('span', { class: 'const-sym', html: math(k.symbol) }), h('span', { class: 'const-name' }, k.name), h('strong', { class: 'const-val', html: math(k.wert) })))),
    h('h2', {}, t('SI-Vorsätze')),
    h('div', { class: 'chips' }, PREFIXES.map(([p, e]) => h('span', { class: 'chip' }, `${p} = 10${supNum(e)}`))),
    h('p', { class: 'hint' }, t('Beides steckt auch im Taschenrechner unter Labor.')),
  );
}

/* ---------- standards ---------- */

export async function renderStandards(_params, app) {
  const card = (n) =>
    h(
      'article',
      { class: 'std' },
      h('div', { class: 'std-top' }, h('strong', { class: 'std-num' }, n.nummer), h('span', { class: 'chip small' }, n.bereich)),
      h('p', { class: 'std-title' }, n.titel),
      h('p', { class: 'small', html: inline(n.wozu) }),
      n.verifiziert === false ? h('span', { class: 'badge badge-warn' }, t('Titel ungeprüft')) : null,
    );
  const list = filterList(
    app.data.referenz.normen.map((n) => ({ el: card(n), text: `${n.nummer} ${n.titel} ${n.bereich} ${n.wozu}` })),
    { placeholder: t('Norm oder Thema suchen'), label: t('Normen durchsuchen'), none: t('Keine Norm gefunden.'), cls: 'std-list' },
  );
  return page(
    app,
    t('Normen'),
    t('Normen, die dir in der Laserbearbeitung und Messtechnik ständig begegnen. Die Titel sind mit den Einträgen von DIN Media und BSI abgeglichen. Den Ausgabestand bitte vor dem Zitieren im Normenverzeichnis der Hochschule prüfen.'),
    list.el,
    h('p', { class: 'hint' }, t('Normen sind urheberrechtlich geschützt; hier steht nur eine kurze Einordnung in eigenen Worten.')),
  );
}
