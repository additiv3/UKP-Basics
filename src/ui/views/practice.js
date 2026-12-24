// Practice: level and week, what is due, and free practice by topic or chapter. The rest of the app stays free of points.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import * as store from '../../core/store.js';
import { levelInfo, totalXp, streak, todayXp, dueIds, chapterStats } from '../../core/progress.js';
import { shortTitle } from '../../core/content.js';
import { toDay, diffDays, addDays } from '../../core/dates.js';
import { t, getLang } from '../../core/i18n.js';
import { langSwitch } from '../langswitch.js';
import { sectionHead } from '../tiles.js';
import { weakCount } from './review.js';
import { pinnedTopics } from './home.js';

/** Decorative scene: crystal hit by a green ultrashort pulse train (CSS animated), matching the app icon. */
const SCENE = `<svg viewBox="-40 -30 360 250" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="hc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#40d0ff"/><stop offset="1" stop-color="#0868be"/></linearGradient>
<radialGradient id="hg"><stop offset="0" stop-color="#c8ffb0" stop-opacity=".95"/><stop offset="1" stop-color="#22de74" stop-opacity="0"/></radialGradient>
</defs>
<polygon points="27,39 114,6 183,51 174,138 81,171 18,114" fill="url(#hc)" stroke="url(#hc)" stroke-width="13" stroke-linejoin="round"/>
<polygon points="27,39 114,6 102,87" fill="#fff" fill-opacity=".34"/>
<polygon points="114,6 183,51 102,87" fill="#fff" fill-opacity=".14"/>
<polygon points="174,138 81,171 102,87" fill="#001e3c" fill-opacity=".26"/>
<polygon points="81,171 18,114 102,87" fill="#001e3c" fill-opacity=".34"/>
<g stroke="#fff" stroke-opacity=".35" stroke-width="1.5"><line x1="102" y1="87" x2="27" y2="39"/><line x1="102" y1="87" x2="114" y2="6"/><line x1="102" y1="87" x2="183" y2="51"/><line x1="102" y1="87" x2="174" y2="138"/><line x1="102" y1="87" x2="81" y2="171"/><line x1="102" y1="87" x2="18" y2="114"/></g>
<polygon points="-60,-40 -30,-70 58,21" fill="#22de74" fill-opacity=".33"/>
<g stroke-linecap="round" stroke="#fff" stroke-width="6" fill="none">
<line class="hero-pulse" x1="-50" y1="-84" x2="58" y2="21" pathLength="166"/>
<line class="hero-pulse p2" x1="-50" y1="-84" x2="58" y2="21" pathLength="166"/>
<line class="hero-pulse p3" x1="-50" y1="-84" x2="58" y2="21" pathLength="166"/>
</g>
<g class="hero-spark"><circle cx="58" cy="21" r="26" fill="url(#hg)"/><polygon points="58,-4 62,17 83,21 62,25 58,46 54,25 33,21 54,17" fill="#fff"/></g>
<g class="hero-plume"><circle cx="78" cy="2" r="2.6" fill="#ffd678"/><circle cx="92" cy="-14" r="2" fill="#22de74"/><circle cx="66" cy="-12" r="1.8" fill="#fff"/><circle cx="104" cy="-4" r="2.2" fill="#22de74" style="animation-delay:-.2s"/><circle cx="84" cy="-26" r="1.6" fill="#ffd678" style="animation-delay:-.4s"/></g>
</svg>`;

function goalRing(done, goal) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, goal ? done / goal : 0);
  return h('div', {
    class: 'ring',
    title: t('Tagesziel'),
    html: `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 32 32)"/></svg><span class="ring-text"><strong>${done}</strong><small>/${goal} XP</small></span>`,
  });
}

/** Monday-first week with an activity dot per day. */
function weekStrip(state, today) {
  const dow = (new Date().getDay() + 6) % 7; // 0 = Monday
  const monday = addDays(today, -dow);
  const names = getLang() === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['M', 'D', 'M', 'D', 'F', 'S', 'S'];
  return h(
    'div',
    { class: 'week', role: 'img', 'aria-label': t('Aktivität dieser Woche') },
    names.map((n, i) => {
      const day = addDays(monday, i);
      const active = Boolean(state.days[day]?.n);
      return h('span', { class: `wd ${active ? 'on' : ''} ${day === today ? 'today' : ''} ${day > today ? 'future' : ''}` }, h('i', { html: active ? icon('check', 13) : '' }), h('small', {}, n));
    }),
  );
}

function hero(state, today) {
  const lv = levelInfo(totalXp(state));
  const days = streak(state, today);
  return h(
    'section',
    { class: 'hero' },
    h('div', { class: 'hero-scene', html: SCENE }),
    h(
      'div',
      { class: 'hero-main' },
      h('p', { class: 'hero-lv' }, `Level ${lv.level}`),
      h('h2', {}, lv.title),
      h('div', { class: 'xpbar', role: 'progressbar', 'aria-valuenow': Math.round(lv.fraction * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('div', { class: 'xpbar-fill', style: `width:${Math.round(lv.fraction * 100)}%` })),
      h('p', { class: 'hero-sub' }, t('{xp} XP · noch {rest} bis Level {next}', { xp: lv.xp, rest: lv.next - lv.xp, next: lv.level + 1 })),
      h('span', { class: `streak ${days ? 'on' : ''}` }, h('span', { html: icon('flame', 18) }), days ? t(days === 1 ? '{n} Tag in Folge' : '{n} Tage in Folge', { n: days }) : t('Starte deine Serie heute')),
    ),
    goalRing(todayXp(state, today), state.settings.dailyGoal),
    weekStrip(state, today),
  );
}

const tile = (href, ic, title, sub, tint, badge) =>
  h('a', { class: 'qa', href, style: `--tile: ${tint}` }, h('span', { class: 'qa-ic', html: icon(ic, 24) }), badge ? h('span', { class: 'qa-badge' }, badge) : null, h('strong', {}, title), h('small', {}, sub));

export async function render(_params, app) {
  const { data } = app;
  const state = store.get();
  const today = toDay();
  const due = dueIds(state, today).filter((id) => data.items.has(id));
  const dueVocab = due.filter((id) => id.startsWith('v.')).length;
  const weak = weakCount(state, data);
  const lastExport = state.profile.lastExport;
  const exportOverdue = Object.keys(state.days).length > 0 && (!lastExport || diffDays(lastExport, today) > 14);
  const chapters = data.index.kapitel.filter((k) => data.chapters.has(k.id));
  const topics = pinnedTopics(data);

  return h(
    'div',
    { class: 'page practice' },
    h('div', { class: 'row-between' }, h('h1', {}, t('Üben')), langSwitch(app)),
    hero(state, today),
    exportOverdue ? h('a', { class: 'notice', href: '#/einstellungen' }, lastExport ? t('Dein letztes Backup ist über 14 Tage alt.') : t('Du hast noch kein Backup deines Fortschritts.'), ' ', h('strong', {}, t('Jetzt sichern'))) : null,
    h('h2', {}, t('Heute')),
    h(
      'div',
      { class: 'qa-grid' },
      tile('#/wiederholen', 'review', t('Wiederholen'), due.length ? t('{n} fällig', { n: due.length }) : t('Nichts fällig'), 'var(--accent)', due.length || null),
      tile('#/wiederholen/schwach', 'target', t('Schwachstellen'), weak ? t('{n} zum Üben', { n: weak }) : t('Gerade keine'), 'var(--laser)', weak || null),
      tile('#/vokabeln', 'vocab', t('Vokabeln'), dueVocab ? t('{n} fällig', { n: dueVocab }) : t('Englisch trainieren'), 'var(--st-c)', dueVocab || null),
      tile('#/labor/spiel/rechenwerkstatt', 'calc', t('Rechenwerkstatt'), t('Aufgaben mit Taschenrechner'), 'var(--st-f)'),
    ),
    sectionHead(t('Frei üben'), { href: '#/labor/spiele', label: t('Spiele') }),
    h('p', { class: 'hint' }, t('Such dir aus, was du gerade brauchst. Es kommen erst die Fragen, die wackeln, dann neue.')),
    topics.length ? [h('h3', {}, t('Nach Thema')), h('div', { class: 'chips' }, topics.map((x) => h('a', { class: 'chip link', href: `#/ueben/${x.id}` }, x.titel)))] : null,
    h('h3', {}, t('Nach Kapitel')),
    h(
      'div',
      { class: 'practice-list' },
      chapters.map((k) => {
        const { items, mature } = chapterStats(state, data.chapters.get(k.id));
        return items ? h('a', { class: 'row-link', href: `#/ueben/${k.id}`, dataset: { stage: k.stufe } }, h('span', { class: 'row-kicker' }, k.id.toUpperCase()), h('span', { class: 'row-title' }, shortTitle(k)), h('small', {}, t('{d}/{n} sicher', { d: mature, n: items })), h('span', { class: 'chev', html: icon('chevron', 18) })) : null;
      }),
    ),
  );
}
