// Hash router: '#/kapitel/k01/k01.l02?b=k01.l02.b03' -> view with params { id, lektion }; the query is read with query().
const routes = [];
const moved = new Map();

export function route(pattern, view, tab) {
  const keys = [];
  const re = new RegExp(
    '^' +
      pattern.replace(/:([a-z]+)/g, (_, k) => {
        keys.push(k);
        return '([^/]+)';
      }) +
      '/?$',
  );
  routes.push({ re, keys, view, tab });
}

/** An address that has moved: old bookmarks and links keep working. */
export const redirect = (from, to) => moved.set(from, to);

/** Path part of an address like '#/labor?x=1', by default of the current page. */
export const pathOf = (hash = location.hash) => decodeURIComponent(hash.replace(/^#/, '').split('?')[0] || '/');
export const currentPath = () => pathOf();

export const query = () => new URLSearchParams(location.hash.split('?')[1] ?? '');

export function match(path) {
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) return { view: r.view, tab: r.tab, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

export function go(path) {
  location.hash = '#' + path;
}

/* ---------- history: "back" returns to the same spot, a link starts at the top ---------- */
// Every history entry carries { n, prev } (its number and the entry it was opened from) in history.state.
const entries = new Map(); // n -> { hash, y }
let last = 0;

const here = () => entries.get(history.state?.n) ?? {};

/** Change the query of the current page without a new history entry and without drawing the page again. */
export function setQuery(params) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  history.replaceState(history.state, '', `#${currentPath()}${q ? `?${q}` : ''}`);
  here().hash = location.hash;
}

/** Follow a "back" link: if it leads to the page you came from, go back in the history, so that page returns as you left it. */
export function goBack(href) {
  const from = entries.get(history.state?.prev);
  if (from && pathOf(from.hash) === pathOf(href)) history.back();
  else location.hash = href;
}

/** onRoute(match, y): y is where this history entry was left, 0 for a new one. */
export function start(onRoute) {
  history.scrollRestoration = 'manual';
  let entry = null;
  const run = () => {
    const to = moved.get(currentPath());
    if (to) history.replaceState(history.state, '', `#${to}`);
    if (entries.has(entry)) entries.get(entry).y = window.scrollY; // the old page is still on screen
    if (history.state?.n === undefined) history.replaceState({ n: last + 1, prev: entry }, '');
    entry = history.state.n;
    last = Math.max(last, entry);
    if (!entries.has(entry)) entries.set(entry, { y: 0 });
    here().hash = location.hash;
    onRoute(match(currentPath()), here().y);
  };
  window.addEventListener('hashchange', run);
  run();
}
