// Private content pack: extra chapters the learner imports from a local JSON file. The pack never lives in the
// public repo; it is kept in localStorage apart from the progress and merged into the content by content.js.
// Format and reasons: docs/adr/0009-private-inhaltspakete.md.
export const PACK_FORMAT = 'UKP-Basics-Paket';
const KEY = 'ukp-basics:paket:v1';
const CHAPTER_ID = /^p\d{2}$/;
const STAGE_ID = /^[A-Z]$/;

/** Parse and check a pack file. Returns the pack object; throws Error with a German message. */
export function parsePack(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist kein gültiges JSON.');
  }
  if (!obj || obj.format !== PACK_FORMAT) throw new Error('Die Datei ist kein Inhaltspaket für UKP-Basics.');
  if (!obj.stufe || !STAGE_ID.test(obj.stufe.id ?? '') || !obj.stufe.titel) throw new Error('Dem Paket fehlt die Etappe (stufe mit id und titel).');
  if (!Array.isArray(obj.kapitel) || !obj.kapitel.length) throw new Error('Das Paket enthält keine Kapitel.');
  const chapterIds = new Set();
  const blockIds = new Set();
  for (const ch of obj.kapitel) {
    if (!ch || !CHAPTER_ID.test(ch.id ?? '')) throw new Error(`Kapitel-ID „${ch?.id}“ ist ungültig (erwartet p01, p02 …).`);
    if (chapterIds.has(ch.id)) throw new Error(`Kapitel ${ch.id} kommt doppelt vor.`);
    chapterIds.add(ch.id);
    if (!ch.titel || !Array.isArray(ch.ziele) || !Array.isArray(ch.lektionen) || !ch.lektionen.length) throw new Error(`Kapitel ${ch.id}: titel, ziele und lektionen fehlen.`);
    for (const l of ch.lektionen) {
      if (!l?.id?.startsWith(`${ch.id}.`) || !Array.isArray(l.blocks)) throw new Error(`Kapitel ${ch.id}: Lektion „${l?.id}“ ist ungültig.`);
      for (const b of l.blocks) {
        // ids carry the chapter prefix, so they can never collide with the public k.. and v.. ids
        if (!b?.id?.startsWith(`${ch.id}.`) || typeof b.typ !== 'string') throw new Error(`Lektion ${l.id}: Block „${b?.id}“ ist ungültig.`);
        if (blockIds.has(b.id)) throw new Error(`Block-ID ${b.id} kommt doppelt vor.`);
        blockIds.add(b.id);
      }
    }
  }
  return obj;
}

let cache;

/** The installed pack or null (read once, then cached). */
export function loadPack() {
  if (cache !== undefined) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? parsePack(raw) : null;
  } catch {
    cache = null;
  }
  return cache;
}

/** Store a parsed pack. Returns false if the browser refuses (e.g. storage full). */
export function savePack(pack) {
  try {
    localStorage.setItem(KEY, JSON.stringify(pack));
    cache = pack;
    return true;
  } catch {
    return false;
  }
}

export function clearPack() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  cache = null;
}

/** Short description for the profile page. */
export function packSummary(pack) {
  if (!pack) return null;
  const lessons = pack.kapitel.reduce((n, ch) => n + ch.lektionen.length, 0);
  return { titel: pack.titel ?? pack.stufe.titel, stand: pack.stand ?? '', chapters: pack.kapitel.length, lessons };
}
