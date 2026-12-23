// @ts-check
// Kleine Vorschaubilder von Mahlzeit-Fotos fürs Tagebuch. Liegen nur auf diesem Gerät in
// IndexedDB (nicht im localStorage, nicht im Backup, nie an die KI) und werden nach
// KEEP_DAYS Tagen oder mit dem Eintrag gelöscht.
// Dazu die Warteschlange: Fotos, deren Auswertung noch aussteht (z. B. weil das WLAN den
// KI-Dienst sperrt oder iOS die App beendet hat). Auch sie bleiben nur auf diesem Gerät.

const DB_NAME = 'gesundheitscockpit-fotos';
const STORE = 'thumbs';
const QUEUE = 'queue';
/** Aufbewahrung der Vorschaubilder in Tagen. */
export const KEEP_DAYS = 60;
const THUMB_EDGE = 240;
/** Nicht ausgewertete Fotos werden nach so vielen Tagen gelöscht. */
export const QUEUE_DAYS = 30;

/** @type {Promise<IDBDatabase> | null} */
let dbPromise = null;
/** Bereits geladene Bilder (Eintrags-ID → Objekt-URL oder null = keins vorhanden). */
const cache = new Map();

function open() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB fehlt'));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      for (const name of [STORE, QUEUE]) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
    };
    req.onsuccess = () => {
      // Ein anderes Fenster mit neuerer Version darf die Datenbank umbauen
      req.result.onversionchange = () => {
        req.result.close();
        dbPromise = null;
      };
      resolve(req.result);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

/**
 * @template T
 * @param {IDBTransactionMode} mode
 * @param {(s: IDBObjectStore) => IDBRequest<T>} fn
 * @param {string} [store]
 * @returns {Promise<T>}
 */
async function tx(mode, fn, store = STORE) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Verkleinertes JPEG (längste Kante 240 px, ca. 10–20 KB).
 * @param {Blob} blob
 * @returns {Promise<Blob>}
 */
export async function makeThumb(blob) {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, THUMB_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Vorschau nicht erstellt'))), 'image/jpeg', 0.72),
  );
}

/**
 * Vorschaubild zu einem Eintrag speichern. Fehler (z. B. privater Modus) bleiben folgenlos.
 * @param {string} id Eintrags-ID
 * @param {Blob} photo
 * @param {string} date JJJJ-MM-TT
 * @returns {Promise<boolean>}
 */
export async function savePhoto(id, photo, date) {
  try {
    const thumb = await makeThumb(photo);
    await tx('readwrite', (s) => s.put({ blob: thumb, date }, id));
    const old = cache.get(id);
    if (old) URL.revokeObjectURL(old);
    cache.set(id, URL.createObjectURL(thumb));
    return true;
  } catch {
    return false;
  }
}

/**
 * Objekt-URL des Vorschaubilds oder null.
 * @param {string} id
 * @returns {Promise<string | null>}
 */
export async function photoUrl(id) {
  if (cache.has(id)) return cache.get(id);
  try {
    const rec = /** @type {{ blob: Blob } | undefined} */ (await tx('readonly', (s) => s.get(id)));
    const url = rec?.blob ? URL.createObjectURL(rec.blob) : null;
    cache.set(id, url);
    return url;
  } catch {
    return null;
  }
}

/**
 * Bereits geladenes Vorschaubild (ohne Warten), sonst undefined.
 * @param {string} id
 * @returns {string | null | undefined}
 */
export function cachedPhotoUrl(id) {
  return cache.get(id);
}

/**
 * Vorschaubilder ohne zugehörigen Eintrag oder älter als KEEP_DAYS löschen.
 * @param {Set<string>} keepIds
 * @param {string} oldest JJJJ-MM-TT; ältere werden gelöscht
 */
export async function prunePhotos(keepIds, oldest) {
  try {
    const db = await open();
    await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, 'readwrite');
      const req = t.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (!c) return;
        const id = String(c.key);
        if (!keepIds.has(id) || /** @type {{ date: string }} */ (c.value).date < oldest) {
          c.delete();
          cache.delete(id);
        }
        c.continue();
      };
      t.oncomplete = () => resolve(undefined);
      t.onerror = () => reject(t.error);
    });
  } catch {
    // ohne IndexedDB gibt es nichts aufzuräumen
  }
}

/**
 * Foto, dessen Auswertung aussteht. Gespeichert wird der reine Bildinhalt statt eines Blobs,
 * weil ältere iOS-Versionen Blobs in IndexedDB nicht zuverlässig ablegen.
 * @typedef {{ id: string, date: string, time: string, hint: string, savedAt: number }} WaitingInfo
 * @typedef {WaitingInfo & { url: string, blob: Blob }} Waiting
 */

/** Wartende Fotos im Arbeitsspeicher, älteste zuerst (für die Anzeige ohne Warten). @type {Waiting[]} */
let waiting = [];
/** Erledigte Fotos: Ein noch laufendes Sichern darf sie nicht zurückbringen. @type {Set<string>} */
const done = new Set();

/** @returns {readonly Waiting[]} */
export function waitingPhotos() {
  return waiting;
}

/**
 * Warteschlange beim Start laden und Altes löschen.
 * @param {string} oldest JJJJ-MM-TT; ältere Fotos werden gelöscht
 * @returns {Promise<number>} Anzahl wartender Fotos
 */
export async function loadWaiting(oldest) {
  try {
    const all = /** @type {(WaitingInfo & { data: ArrayBuffer })[]} */ (await tx('readonly', (s) => s.getAll(), QUEUE));
    for (const w of all.filter((x) => x.date < oldest)) await tx('readwrite', (s) => s.delete(w.id), QUEUE);
    for (const w of waiting) URL.revokeObjectURL(w.url);
    waiting = all
      .filter((w) => w.date >= oldest)
      .sort((a, b) => a.savedAt - b.savedAt)
      .map(({ data, ...info }) => {
        const blob = new Blob([data], { type: 'image/jpeg' });
        return { ...info, blob, url: URL.createObjectURL(blob) };
      });
  } catch {
    // ohne IndexedDB (z. B. privater Modus) gibt es keine Warteschlange
  }
  return waiting.length;
}

/**
 * Foto sichern, bevor es ausgewertet wird (oder Angaben zu einem gesicherten Foto ändern).
 * @param {WaitingInfo & { blob: Blob }} w
 * @returns {Promise<boolean>} false, wenn der Browser nicht speichern kann
 */
export async function keepWaiting(w) {
  try {
    const { id, date, time, hint, savedAt, blob } = w;
    const info = { id, date, time, hint, savedAt };
    const data = await blob.arrayBuffer();
    if (done.has(w.id)) return false;
    await tx('readwrite', (s) => s.put({ ...info, data }, w.id), QUEUE);
    if (done.has(w.id)) return (await dropWaiting(w.id), false);
    const old = waiting.find((x) => x.id === w.id);
    if (old) Object.assign(old, info);
    else waiting = [...waiting, { ...info, blob, url: URL.createObjectURL(blob) }];
    return true;
  } catch {
    return false;
  }
}

/** Foto ist erledigt (übernommen oder verworfen). @param {string} id */
export async function dropWaiting(id) {
  done.add(id);
  const w = waiting.find((x) => x.id === id);
  waiting = waiting.filter((x) => x.id !== id);
  // Erst nach dem Neuzeichnen freigeben, sonst blitzt ein kaputtes Bild auf
  if (w) window.setTimeout(() => URL.revokeObjectURL(w.url), 1000);
  await tx('readwrite', (s) => s.delete(id), QUEUE).catch(() => undefined);
}

/** Alle Bilder auf diesem Gerät löschen («Alle Daten löschen»). */
export async function clearPhotos() {
  for (const id of waiting.map((w) => w.id)) await dropWaiting(id);
  await tx('readwrite', (s) => s.clear()).catch(() => undefined);
  cache.clear();
}
