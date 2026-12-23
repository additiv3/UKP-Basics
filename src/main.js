// Entry point: load state + content, register routes, start router and service worker.
import * as store from './core/store.js';
import * as storage from './core/storage.js';
import { loadAll } from './core/content.js';
import { setLang, t } from './core/i18n.js';
import { route, start, match, currentPath } from './core/router.js';
import { dueIds } from './core/progress.js';
import { toDay } from './core/dates.js';
import { h, toast } from './ui/dom.js';
import { createShell } from './ui/shell.js';
import { openTermSheet } from './ui/termsheet.js';
import { openSourceSheet } from './ui/sources.js';
import * as home from './ui/views/home.js';
import * as chapter from './ui/views/chapter.js';
import * as lesson from './ui/views/lesson.js';
import * as review from './ui/views/review.js';
import * as vocab from './ui/views/vocab.js';
import * as glossary from './ui/views/glossary.js';
import * as sources from './ui/views/sources.js';
import * as settings from './ui/views/settings.js';
import * as labor from './ui/views/labor.js';

const root = document.getElementById('app');

// full-screen pages without the tab bar (lessons are paged and bring their own bottom bar)
const IMMERSIVE = /^\/kapitel\/[^/]+\/[^/]+$/;

async function boot() {
  store.init();
  storage.requestPersist();
  setLang(store.get().settings.lang);

  let data;
  try {
    data = await loadAll(store.get().settings.lang);
  } catch (e) {
    console.error(e);
    root.replaceChildren(
      h('div', { class: 'page' }, h('h1', {}, 'Inhalte konnten nicht geladen werden / Content could not be loaded'), h('p', {}, 'Bitte einmal mit Internetverbindung öffnen, danach funktioniert die App offline. / Open once with an internet connection; afterwards it works offline.'), h('button', { class: 'btn btn-primary', type: 'button', onClick: () => location.reload() }, 'Neu laden / Reload')),
    );
    return;
  }

  const shell = createShell(root);
  const app = {
    data,
    shell,
    rerender: () => show(match(currentPath())),
    checkUpdate: null,
    async setLang(lang) {
      store.mutate((s) => {
        s.settings.lang = lang;
      });
      setLang(lang);
      app.data = await loadAll(lang);
      shell.relabel();
      updateBadge();
      app.rerender();
      toast(lang === 'en' ? 'Language: English' : 'Sprache: Deutsch');
    },
  };

  route('/', home.render, 'pfad');
  route('/kapitel/:id', chapter.render, 'pfad');
  route('/kapitel/:id/:lektion', lesson.render, 'pfad');
  route('/wiederholen', review.render, 'wiederholen');
  route('/wiederholen/schwach', review.renderWeak, 'wiederholen');
  route('/ueben/:id', review.renderChapterPractice, 'pfad');
  route('/vokabeln', vocab.render, 'wiederholen');
  route('/labor', labor.render, 'labor');
  route('/labor/sim/:id', labor.renderSimPage, 'labor');
  route('/labor/spiel/:id', labor.renderGamePage, 'labor');
  route('/labor/:bereich', labor.render, 'labor');
  route('/glossar', glossary.renderList, 'glossar');
  route('/glossar/:id', glossary.renderTerm, 'glossar');
  route('/quellen', sources.render, 'glossar');
  route('/quellen/:id', sources.render, 'glossar');
  route('/einstellungen', settings.render, 'profil');

  let token = 0;
  async function show(m) {
    const tk = ++token;
    let el;
    try {
      el = m ? await m.view(m.params, app) : h('div', { class: 'page' }, h('h1', {}, t('Seite nicht gefunden')), h('a', { class: 'btn btn-primary', href: '#/' }, t('Zum Lernpfad')));
    } catch (e) {
      console.error(e);
      el = h('div', { class: 'page' }, h('h1', {}, t('Da ist etwas schiefgelaufen')), h('p', { class: 'hint' }, String(e?.message ?? e)), h('a', { class: 'btn btn-primary', href: '#/' }, t('Zum Lernpfad')));
    }
    if (tk === token) shell.setView(el, m?.tab, { immersive: IMMERSIVE.test(currentPath()) && !el.classList.contains('page-plain') });
  }

  const updateBadge = () => shell.setDueCount(dueIds(store.get(), toDay()).filter((id) => app.data.items.has(id)).length);
  store.subscribe(updateBadge);
  updateBadge();

  // Links to terms and sources open the entry in a sheet on top of the current page, so closing it returns to the same
  // spot. On the glossary pages themselves the links to terms navigate as before.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a.gl, a.cite');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.matches('.gl') && currentPath().startsWith('/glossar') && !a.closest('.sheet')) return;
    const id = decodeURIComponent(/^#\/(?:glossar|quellen)\/([^/?#]+)/.exec(a.getAttribute('href') ?? '')?.[1] ?? '');
    if (!id) return;
    e.preventDefault();
    if (a.matches('.gl')) openTermSheet(id, app);
    else openSourceSheet(id.split('+'), app, a.closest('.block')?.dataset.source);
  });

  start((m) => show(m));
  registerServiceWorker(app);
}

async function registerServiceWorker(app) {
  if (!('serviceWorker' in navigator)) return;
  if (location.search.includes('nosw')) {
    // Development: drop service workers and caches so edits show up immediately.
    for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
    for (const key of await caches.keys()) await caches.delete(key);
    return;
  }
  let applying = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) location.reload();
  });
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    const offer = (worker) =>
      app.shell.showUpdate(() => {
        applying = true;
        worker.postMessage('SKIP_WAITING');
      });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
      });
    });
    app.checkUpdate = async () => {
      await reg.update();
      if (!reg.waiting && !reg.installing) toast(t('Du hast die neueste Version.'));
    };
  } catch (e) {
    console.warn('Service worker registration failed', e);
  }
}

boot();
