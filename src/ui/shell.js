// App frame: scrolling view area, bottom tab bar, update banner.
import { h } from './dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

const TABS = [
  { id: 'start', href: '#/', label: 'Start', icon: 'home' },
  { id: 'kapitel', href: '#/kapitel', label: 'Kapitel', icon: 'path' },
  { id: 'labor', href: '#/labor', label: 'Labor', icon: 'flask' },
  { id: 'ueben', href: '#/ueben', label: 'Üben', icon: 'review' },
];

export function createShell(root) {
  const view = h('main', { id: 'view', tabindex: '-1' });
  const banner = h('div', { class: 'update-banner', hidden: true, role: 'status' });
  const badge = h('span', { class: 'tab-badge', hidden: true });
  const labels = new Map();
  // tapping the tab of the page you are on scrolls it to the top; during a search it leads back to the start page
  const onTab = (e) => {
    if (e.currentTarget.getAttribute('href') !== (location.hash || '#/')) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const links = TABS.map((tab) => {
    const label = h('span', { class: 'tab-label' }, t(tab.label));
    labels.set(tab.id, label);
    return h('a', { class: 'tab', href: tab.href, dataset: { tab: tab.id }, 'aria-label': t(tab.label), onClick: onTab }, h('span', { class: 'tab-icon', html: icon(tab.icon, 24) }), label, tab.id === 'ueben' ? badge : null);
  });
  const nav = h('nav', { class: 'tabbar', 'aria-label': t('Hauptnavigation') }, links);
  root.replaceChildren(banner, view, nav);

  return {
    view,
    /** immersive: without the tab bar; y: scroll position. */
    setView(el, tab, { immersive = false, y = 0 } = {}) {
      document.body.classList.toggle('immersive', immersive);
      view.replaceChildren(el);
      window.scrollTo(0, y);
      for (const a of links) {
        const on = a.dataset.tab === tab;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      }
    },
    /** Re-apply texts after a language change. */
    relabel() {
      for (const tab of TABS) {
        labels.get(tab.id).textContent = t(tab.label);
        links.find((a) => a.dataset.tab === tab.id).setAttribute('aria-label', t(tab.label));
      }
      nav.setAttribute('aria-label', t('Hauptnavigation'));
    },
    setDueCount(n) {
      badge.hidden = n <= 0;
      badge.textContent = n > 99 ? '99+' : String(n);
    },
    showUpdate(onApply) {
      banner.hidden = false;
      banner.replaceChildren(h('span', {}, t('Neue Version verfügbar.')), h('button', { type: 'button', class: 'btn btn-small', onClick: onApply }, t('Aktualisieren')));
    },
  };
}
