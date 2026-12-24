// Entry point: load state + content, register routes, start router and service worker.
import * as store from './core/store.js';
import * as storage from './core/storage.js';
import { loadAll } from './core/content.js';
import { setLang, t } from './core/i18n.js';
import { route, redirect, start, match, currentPath, goBack } from './core/router.js';
import { dueIds } from './core/progress.js';
import { toDay } from './core/dates.js';
import { h, toast } from './ui/dom.js';
import { createShell } from './ui/shell.js';
import { openTermSheet } from './ui/termsheet.js';
import { openSourceSheet } from './ui/sources.js';
import { searchShortcut } from './ui/search.js';
import * as home from './ui/views/home.js';
import * as topics from './ui/views/topics.js';
import * as path from './ui/views/path.js';
import * as chapter from './ui/views/chapter.js';
import * as lesson from './ui/views/lesson.js';
import * as practice from './ui/views/practice.js';
import * as review from './ui/views/review.js';
import * as vocab from './ui/views/vocab.js';
import * as reference from './ui/views/reference.js';
import * as glossary from './ui/views/glossary.js';
import * as sources from './ui/views/sources.js';
import * as settings from './ui/views/settings.js';
import * as labor from './ui/views/labor.js';

const root = document.getElementById('app');

/** The block at the top of the screen and its position, to stay there when the content is drawn again (language, lesson view). */
function currentPassage() {
  for (const el of document.querySelectorAll('#view [data-block-id]')) {
    const box = el.getBoundingClientRect();
    if (box.bottom > 90) return { id: el.dataset.blockId, top: box.top };
  }
  return null;
}

function returnTo(passage, y) {
  const el = passage && document.querySelector(`#view [data-block-id="${passage.id}"]`);
  window.scrollTo(0, el ? window.scrollY + el.getBoundingClientRect().top - passage.top : y);
}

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
    passage: currentPassage,
    /** Draw the page again and stay at the same passage. */
    async rerender() {
      const immersive = () => document.body.classList.contains('immersive');
      const [passage, y, before] = [currentPassage(), window.scrollY, immersive()];
      await show(match(currentPath()), null);
      if (before || !immersive()) returnTo(passage, y); // a lesson that changes to pages opens at the top of the right page
    },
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

  // Start: search and everything to look up
  route('/', home.render, 'start');
  route('/themen', topics.renderList, 'start');
  route('/thema/:id', topics.renderTopic, 'start');
  route('/formeln', reference.renderFormulas, 'start');
  route('/konstanten', reference.renderConstants, 'start');
  route('/normen', reference.renderStandards, 'start');
  route('/glossar', glossary.renderList, 'start');
  route('/glossar/:id', glossary.renderTerm, 'start');
  route('/quellen', sources.render, 'start');
  route('/quellen/:id', sources.render, 'start');
  route('/einstellungen', settings.render, 'start');
  // Kapitel: the red thread
  route('/kapitel', path.render, 'kapitel');
  route('/kapitel/:id', chapter.render, 'kapitel');
  route('/kapitel/:id/:lektion', lesson.render, 'kapitel');
  // Labor
  route('/labor', labor.render, 'labor');
  route('/labor/sim/:id', labor.renderSimPage, 'labor');
  route('/labor/spiel/:id', labor.renderGamePage, 'labor');
  route('/labor/:bereich', labor.render, 'labor');
  redirect('/labor/formeln', '/formeln');
  redirect('/labor/normen', '/normen');
  // Üben: questions, cards, level
  route('/ueben', practice.render, 'ueben');
  route('/ueben/:id', review.renderPractice, 'ueben');
  route('/wiederholen', review.render, 'ueben');
  route('/wiederholen/schwach', review.renderWeak, 'ueben');
  route('/vokabeln', vocab.render, 'ueben');

  const message = (title, text) => h('div', { class: 'page' }, h('h1', {}, title), text ? h('p', { class: 'hint' }, text) : null, h('a', { class: 'btn btn-primary', href: '#/' }, t('Zur Startseite')));

  let token = 0;
  /** y: where to scroll to; null: the page is only drawn again. */
  async function show(m, y = 0) {
    const tk = ++token;
    let el;
    try {
      el = m ? await m.view(m.params, app) : message(t('Seite nicht gefunden'));
    } catch (e) {
      console.error(e);
      el = message(t('Da ist etwas schiefgelaufen'), String(e?.message ?? e));
    }
    if (tk !== token) return;
    shell.setView(el, m?.tab, { immersive: el.classList.contains('pager'), y: y ?? 0 });
    el.onShow?.(y === 0); // true for a new visit: a lesson then scrolls to the passage in its address
  }

  const updateBadge = () => shell.setDueCount(dueIds(store.get(), toDay()).filter((id) => app.data.items.has(id)).length);
  store.subscribe(updateBadge);
  updateBadge();

  // Links back to the page you came from return to the same spot there.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a.back');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    goBack(a.getAttribute('href'));
  });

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

  document.addEventListener('keydown', searchShortcut);

  start(show);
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
