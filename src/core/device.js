// Small notes of this device: hints already shown, reading positions, last visited pages.
// They are a convenience, not part of the exported progress; every access is guarded (private mode).
const PREFIX = 'ukp.';

export const device = {
  get(key) {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, String(value));
    } catch {
      /* private mode */
    }
  },
};

/* ---------- last visited: lessons, topics, simulations ---------- */
const MAX_RECENT = 8;

/** Newest first: [{ path, block? }]; block is the passage a lesson was left at. */
export function recent() {
  try {
    const list = JSON.parse(device.get('recent') ?? '[]');
    return Array.isArray(list) ? list.filter((r) => typeof r?.path === 'string') : [];
  } catch {
    return [];
  }
}

/** Put a page on top of the list, or update its passage. */
export function visit(path, block) {
  const rest = recent().filter((r) => r.path !== path);
  device.set('recent', JSON.stringify([block ? { path, block } : { path }, ...rest].slice(0, MAX_RECENT)));
}
