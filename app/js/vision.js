// @ts-check
// KI-Anbindung für die Mahlzeitenerfassung (Claude oder GPT) und Barcode-Abfrage bei
// Open Food Facts. Bilder werden auf dem Gerät verkleinert und direkt an den gewählten
// Anbieter geschickt; es gibt keinen eigenen Server. Schlüssel und Anbieterwahl liegen
// nur im Browser-Speicher dieses Geräts und sind nie Teil eines Backups.

import {
  LABEL_SCHEMA,
  LABEL_SYSTEM_PROMPT,
  MEAL_SCHEMA,
  MEAL_SYSTEM_PROMPT,
  parseEstimate,
  parseLabel,
  parseOpenFoodFacts,
  parseOffSearch,
  offSearchUrl,
  offSearchaliciousUrl,
  offSearchCodes,
  userPrompt,
} from './domain/foodvision.js';

/** @typedef {'anthropic' | 'openai'} Provider */
/** @typedef {{ provider: Provider, models: Record<Provider, string>, keys: Record<Provider, string> }} AiSettings */

const SETTINGS_KEY = 'gesundheitscockpit.ki';
const LEGACY_KEY = 'gesundheitscockpit.apikey';
/** Längste Bildkante; grössere Bilder verbessern die Erkennung nicht, kosten aber mehr. */
const MAX_EDGE = 1568;

export const PROVIDERS = /** @type {const} */ ({
  anthropic: {
    label: 'Claude (Anthropic)',
    defaultModel: 'claude-opus-5-5',
    keyPattern: /^sk-ant-[A-Za-z0-9_-]{20,}$/,
    console: 'console.anthropic.com',
  },
  openai: { label: 'GPT (OpenAI)', defaultModel: 'gpt-5.5', keyPattern: /^sk-[A-Za-z0-9_-]{20,}$/, console: 'platform.openai.com' },
});

/**
 * Fehler der KI-Anfrage mit Art, damit die Ansicht passend reagieren kann:
 * «connection» = kein Kontakt zum Dienst, «interrupted» = mitten in der Antwort abgebrochen
 * oder während der Anfrage in den Hintergrund gewechselt, «other» = Antwort des Dienstes.
 */
export class AiError extends Error {
  /**
   * @param {string} message
   * @param {'connection' | 'interrupted' | 'other'} [kind]
   */
  constructor(message, kind = 'other') {
    super(message);
    this.name = 'AiError';
    this.kind = kind;
  }
}

/** Scheiterte die Anfrage an der Verbindung (nicht an der Antwort)? @param {unknown} err */
export function isConnectionError(err) {
  return err instanceof AiError && err.kind !== 'other';
}

/** @returns {AiSettings} */
export function getAiSettings() {
  /** @type {AiSettings} */
  const s = {
    provider: 'anthropic',
    models: { anthropic: PROVIDERS.anthropic.defaultModel, openai: PROVIDERS.openai.defaultModel },
    keys: { anthropic: '', openai: '' },
  };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      if (raw.provider === 'openai') s.provider = 'openai';
      for (const p of /** @type {Provider[]} */ (['anthropic', 'openai'])) {
        if (typeof raw.models?.[p] === 'string' && /^[\w.:-]{2,80}$/.test(raw.models[p])) s.models[p] = raw.models[p];
        if (typeof raw.keys?.[p] === 'string') s.keys[p] = raw.keys[p];
      }
    }
    // Frühere Version speicherte nur einen Anthropic-Schlüssel.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy && !s.keys.anthropic) s.keys.anthropic = legacy;
  } catch {
    /* Speicher gesperrt oder defekt: Standardwerte */
  }
  return s;
}

/**
 * @param {AiSettings} s
 * @returns {boolean}
 */
export function saveAiSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    localStorage.removeItem(LEGACY_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Aktiver Anbieter mit Schlüssel, sonst null. */
export function activeProvider() {
  const s = getAiSettings();
  return s.keys[s.provider] ? { provider: s.provider, model: s.models[s.provider], key: s.keys[s.provider] } : null;
}

/**
 * Bild verkleinern und als JPEG kodieren.
 * @param {Blob} file
 * @returns {Promise<{ base64: string, previewUrl: string, blob: Blob }>}
 */
export async function prepareImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Bitte ein Foto auswählen.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Das Bild konnte nicht gelesen werden. Bitte ein JPEG- oder PNG-Foto verwenden.');
  });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) throw new Error('Bildverarbeitung wird von diesem Browser nicht unterstützt.');
  ctx2d.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  /** @type {Blob} */
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Bild konnte nicht kodiert werden.'))), 'image/jpeg', 0.85),
  );
  return { base64: await blobToBase64(blob), previewUrl: URL.createObjectURL(blob), blob };
}

/**
 * @param {Blob} blob
 * @returns {Promise<string>} Base64 ohne «data:»-Vorspann
 */
export async function blobToBase64(blob) {
  /** @type {string} */
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
    r.readAsDataURL(blob);
  });
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

/** @type {Record<Provider, Promise<any> | null>} */
const sdkCache = { anthropic: null, openai: null };

/** Fehlgeschlagene Ladeversuche; siehe loadSdk. */
let sdkFails = 0;

/**
 * SDK erst bei Bedarf laden (ca. 300–380 KB), damit die App schnell startet.
 * Browser merken sich einen gescheiterten import() für diese Adresse. Darum nach einem Fehler
 * den Merker leeren und mit neuer Adresse laden, sonst bliebe die KI bis zum Neustart kaputt.
 * @param {Provider} p
 * @returns {Promise<any>}
 */
function loadSdk(p) {
  // Pfade als Variable, damit die Typprüfung die gebündelten SDKs nicht analysiert.
  const path = p === 'openai' ? '../vendor/openai-sdk.js' : '../vendor/anthropic-sdk.js';
  sdkCache[p] ??= import(sdkFails ? `${path}?versuch=${sdkFails}` : path).catch(() => {
    sdkCache[p] = null;
    sdkFails++;
    throw new AiError(
      'Das KI-Modul der App konnte nicht geladen werden. Bitte die Internetverbindung prüfen und erneut versuchen.',
      'connection',
    );
  });
  return /** @type {Promise<any>} */ (sdkCache[p]);
}

/** So lange darf eine laufende Antwort ganz ohne neue Daten bleiben. */
const STALL_MS = 120_000;

/**
 * Überwacht eine laufende Antwort: Abbruch durch die App weitergeben, hängende Verbindung
 * beenden und merken, ob die App zwischendurch im Hintergrund war (iOS kappt dann das Netz).
 * @param {AbortSignal | undefined} outer
 */
function watch(outer) {
  const ctrl = new AbortController();
  let timer = 0;
  let stalled = false;
  let hidden = document.visibilityState === 'hidden';
  let started = false;
  const arm = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      stalled = true;
      ctrl.abort();
    }, STALL_MS);
  };
  const onAbort = () => ctrl.abort();
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') hidden = true;
  };
  if (outer?.aborted) ctrl.abort();
  outer?.addEventListener('abort', onAbort, { once: true });
  document.addEventListener('visibilitychange', onVisibility);
  arm();
  return {
    signal: ctrl.signal,
    /** Neue Daten eingetroffen. */
    alive() {
      started = true;
      arm();
    },
    stalled: () => stalled,
    /** Ein zweiter Versuch lohnt sich nur, wenn der Dienst erreichbar war oder iOS die App angehalten hat. */
    kind: () => /** @type {'interrupted' | 'connection'} */ (started || hidden || stalled ? 'interrupted' : 'connection'),
    started: () => started,
    stop() {
      clearTimeout(timer);
      outer?.removeEventListener('abort', onAbort);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

/** Warten, bis die App wieder im Vordergrund ist. @param {AbortSignal | undefined} signal */
function whenVisible(signal) {
  if (document.visibilityState !== 'hidden') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      if (document.visibilityState === 'hidden' && !signal?.aborted) return;
      document.removeEventListener('visibilitychange', done);
      signal?.removeEventListener('abort', done);
      resolve(undefined);
    };
    document.addEventListener('visibilitychange', done);
    signal?.addEventListener('abort', done);
  });
}

/**
 * Eine strukturierte JSON-Antwort vom gewählten Anbieter holen. Reisst die Verbindung mitten in
 * der Antwort ab, wird genau einmal automatisch wiederholt (jeder Versuch kostet Guthaben).
 * @param {{ system: string, schema: Record<string, unknown>, schemaName: string, text: string, imageBase64?: string, signal?: AbortSignal, onRetry?: () => void }} req
 * @returns {Promise<unknown>}
 */
async function requestJson(req) {
  const active = activeProvider();
  if (!active) throw new Error('Für diese Funktion braucht es einen KI-Schlüssel. Hinterlege ihn unter Profil → KI-Erfassung.');
  const ask = () => (active.provider === 'openai' ? viaOpenAI(active, req) : viaAnthropic(active, req));
  let text = '';
  try {
    text = await ask();
  } catch (err) {
    if (!(err instanceof AiError) || err.kind !== 'interrupted' || req.signal?.aborted) throw err;
    await whenVisible(req.signal);
    if (req.signal?.aborted) throw err;
    req.onRetry?.();
    text = await ask();
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Die Antwort konnte nicht gelesen werden. Bitte erneut versuchen.');
  }
}

/**
 * @param {{ model: string, key: string }} a
 * @param {Parameters<typeof requestJson>[0]} req
 * @returns {Promise<string>}
 */
async function viaAnthropic(a, req) {
  const mod = await loadSdk('anthropic');
  /** @type {typeof import('@anthropic-ai/sdk').default} */
  const Anthropic = mod.default;
  const client = new Anthropic({ apiKey: a.key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 120_000 });
  /** @type {import('@anthropic-ai/sdk/resources/beta').BetaContentBlockParam[]} */
  const content = [];
  if (req.imageBase64) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: req.imageBase64 } });
  content.push({ type: 'text', text: req.text });
  const t0 = Date.now();
  const w = watch(req.signal);
  let response;
  try {
    // Streaming: Die Antwort trifft laufend ein (inkl. «ping»). iOS bricht Verbindungen ab,
    // auf denen rund 60 s lang nichts ankommt; ohne Streaming kommt bis zum Schluss nichts.
    const stream = client.beta.messages.stream(
      {
        model: a.model,
        max_tokens: 16000,
        // Bei einer Ablehnung durch Sicherheitsfilter übernimmt automatisch ein Ersatzmodell.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: req.schema } },
        system: req.system,
        messages: [{ role: 'user', content }],
      },
      { signal: w.signal },
    );
    stream.on('streamEvent', () => w.alive());
    response = await stream.finalMessage();
    // Ende ohne Abschluss: Das SDK gibt dann die halbe Nachricht ohne stop_reason zurück
    if (!response.stop_reason) throw new Error('Antwort unvollständig');
  } catch (err) {
    throw explainAnthropic(err, Anthropic, t0, w);
  } finally {
    w.stop();
  }
  if (response.stop_reason === 'refusal') throw new Error('Die Anfrage wurde abgelehnt. Bitte ein anderes Foto versuchen.');
  if (response.stop_reason === 'max_tokens') throw new Error('Die Antwort wurde abgeschnitten. Bitte erneut versuchen.');
  return response.content
    .filter(/** @returns {b is import('@anthropic-ai/sdk/resources/beta').BetaTextBlock} */ (b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

/**
 * @param {{ model: string, key: string }} a
 * @param {Parameters<typeof requestJson>[0]} req
 * @returns {Promise<string>}
 */
async function viaOpenAI(a, req) {
  const mod = await loadSdk('openai');
  /** @type {typeof import('openai').default} */
  const OpenAI = mod.default;
  const client = new OpenAI({ apiKey: a.key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 120_000 });
  /** @type {import('openai/resources/responses/responses').ResponseInputContent[]} */
  const content = [];
  if (req.imageBase64) content.push({ type: 'input_image', image_url: `data:image/jpeg;base64,${req.imageBase64}`, detail: 'auto' });
  content.push({ type: 'input_text', text: req.text });
  const t0 = Date.now();
  let text = '';
  let refused = false;
  /** @type {string | null} */
  let status = null;
  const w = watch(req.signal);
  try {
    // Streaming und kurze Denkzeit: iOS bricht Verbindungen ab, auf denen rund 60 s lang
    // nichts ankommt. Ohne Streaming kommt bis zur fertigen Antwort kein einziges Byte.
    const stream = await client.responses.create(
      {
        model: a.model,
        instructions: req.system,
        input: [{ role: 'user', content }],
        text: { format: { type: 'json_schema', name: req.schemaName, schema: req.schema, strict: true } },
        ...(/^(gpt-5|o\d)/.test(a.model) ? { reasoning: { effort: /** @type {const} */ ('low') } } : {}),
        stream: true,
      },
      { signal: w.signal },
    );
    for await (const ev of stream) {
      w.alive();
      if (ev.type === 'response.output_text.delta') text += ev.delta;
      else if (ev.type === 'response.refusal.delta') refused = true;
      else if (ev.type === 'response.completed' || ev.type === 'response.incomplete') status = ev.response.status ?? null;
      else if (ev.type === 'response.failed') throw new AiError(ev.response.error?.message ?? 'Die Auswertung ist fehlgeschlagen.');
      else if (ev.type === 'error') throw new AiError(ev.message || 'Die Auswertung ist fehlgeschlagen.');
    }
    // Ende ohne Abschlussmeldung: Verbindung gekappt (das SDK meldet das nicht als Fehler)
    if (status === null && !refused && !isJson(text)) throw new Error(w.stalled() ? 'keine Antwort' : 'Antwort unvollständig');
  } catch (err) {
    throw explainOpenAI(err, OpenAI, t0, w);
  } finally {
    w.stop();
  }
  if (status === 'incomplete') throw new Error('Die Antwort wurde abgeschnitten. Bitte erneut versuchen.');
  if (refused) throw new Error('Die Anfrage wurde abgelehnt. Bitte ein anderes Foto versuchen.');
  return text;
}

/** @param {string} text */
function isJson(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Mahlzeit per Foto oder Beschreibung schätzen.
 * @param {{ imageBase64?: string, description?: string, hint: string, kcalLeft: number | null, proteinLeft: number | null, dayContext?: string, signal?: AbortSignal, onRetry?: () => void }} p
 */
export async function analyzeMeal(p) {
  const raw = await requestJson({
    system: MEAL_SYSTEM_PROMPT,
    schema: MEAL_SCHEMA,
    schemaName: 'mahlzeit',
    text: userPrompt({
      hint: p.hint,
      description: p.description,
      kcalLeft: p.kcalLeft,
      proteinLeft: p.proteinLeft,
      dayContext: p.dayContext,
    }),
    imageBase64: p.imageBase64,
    signal: p.signal,
    onRetry: p.onRetry,
  });
  return parseEstimate(raw);
}

/**
 * Nährwerttabelle oder Barcode auf einem Verpackungsfoto lesen.
 * @param {{ imageBase64: string, signal?: AbortSignal, onRetry?: () => void }} p
 */
export async function readLabel(p) {
  const raw = await requestJson({
    system: LABEL_SYSTEM_PROMPT,
    schema: LABEL_SCHEMA,
    schemaName: 'naehrwerttabelle',
    text: 'Lies die Nährwerttabelle und, falls vorhanden, den Barcode auf diesem Foto ab.',
    imageBase64: p.imageBase64,
    signal: p.signal,
    onRetry: p.onRetry,
  });
  return parseLabel(raw);
}

/**
 * Barcode direkt im Browser erkennen (Chrome/Android). iPhone-Safari kann das nicht;
 * dort liest die KI die Ziffern vom Foto.
 * @param {Blob} blob
 * @returns {Promise<string>}
 */
export async function detectBarcode(blob) {
  const BD = /** @type {any} */ (globalThis).BarcodeDetector;
  if (!BD) return '';
  try {
    const detector = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    const bitmap = await createImageBitmap(blob);
    const codes = await detector.detect(bitmap);
    bitmap.close();
    return codes[0]?.rawValue ?? '';
  } catch {
    return '';
  }
}

/** Meldung, wenn Open Food Facts nicht antwortet (offline oder Server überlastet). */
function offUnavailable() {
  return new Error(
    typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'Keine Internetverbindung. Die Schweizer Nährwertdatenbank (Suche oben) funktioniert auch offline.'
      : 'Open Food Facts ist gerade überlastet oder nicht erreichbar. Bitte in einer Minute erneut versuchen. Die Schweizer Nährwertdatenbank (Suche oben) funktioniert weiterhin.',
  );
}

/**
 * fetch mit Zeitlimit; ein Abbruch durch die App (signal) wird als AbortError weitergereicht.
 * @param {string} url
 * @param {AbortSignal | undefined} signal
 * @param {number} ms
 */
async function fetchWithTimeout(url, signal, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** @param {AbortSignal | undefined} signal */
function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Abgebrochen', 'AbortError');
}

/**
 * Produkt in Open Food Facts nachschlagen (frei, ohne Schlüssel, Daten aus der Community).
 * Bei Netzfehlern einmal wiederholen (Mobilnetz, kurz überlasteter Server).
 * @param {string} barcode
 * @param {AbortSignal} [signal]
 */
export async function lookupBarcode(barcode, signal) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,product_name_de,generic_name,brands,quantity,serving_quantity,nutriments,nova_group`;
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await fetchWithTimeout(url, signal, 12000);
    } catch {
      throwIfAborted(signal);
      continue;
    }
    if (res.status === 404) return parseOpenFoodFacts(await res.json().catch(() => null), barcode);
    if (res.status >= 500 || res.status === 429) continue;
    if (!res.ok) throw new Error(`Open Food Facts antwortet nicht (Fehler ${res.status}).`);
    return parseOpenFoodFacts(await res.json().catch(() => null), barcode);
  }
  throw offUnavailable();
}

/**
 * Produkte aus der Schweiz in Open Food Facts suchen (z. B. von Migros oder Coop).
 * Zuerst die neue, schnelle Suche (search-a-licious), bei Fehlern die klassische Suche.
 * Treffer ohne Nährwerte werden einzeln über den Strichcode nachgeladen.
 * Open Food Facts begrenzt Suchen auf wenige pro Minute; die App sucht deshalb nur auf
 * Knopfdruck, nicht bei jedem Tastendruck.
 * @param {string} query
 * @param {string} store
 * @param {AbortSignal} [signal]
 * @param {(attempt: number, of: number) => void} [onRetry] Rückmeldung für die Anzeige
 * @returns {Promise<import('./domain/foodvision.js').Product[]>}
 */
export async function searchProducts(query, store, signal, onRetry) {
  const key = `${store}|${query.trim().toLowerCase()}`;
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.list;
  // Open Food Facts antwortet zeitweise nicht: automatisch bis zu 3 Durchgänge mit Pause,
  // statt den Nutzer mehrmals tippen zu lassen. Bei «zu viele Suchen» nicht nachhaken.
  let last = /** @type {Error} */ (offUnavailable());
  for (let round = 0; round < 3; round++) {
    if (round > 0) {
      onRetry?.(round + 1, 3);
      await wait(round * 2000, signal);
    }
    const r = await searchOnce(query, store, signal);
    if (Array.isArray(r)) {
      searchCache.set(key, { at: Date.now(), list: r });
      return r;
    }
    last = r;
    if (r.message.startsWith('Zu viele')) break;
  }
  throw last;
}

/**
 * Ergebnisse der letzten Suchen (30 Minuten), spart Anfragen bei wiederholter Suche.
 * @type {Map<string, { at: number, list: import('./domain/foodvision.js').Product[] }>}
 */
const searchCache = new Map();

/**
 * @param {number} ms
 * @param {AbortSignal | undefined} signal
 */
function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('Abgebrochen', 'AbortError'));
      },
      { once: true },
    );
  });
}

/**
 * Ein Durchgang: neue Suche, dann klassische Suche. Gibt Produkte oder einen Fehler zurück.
 * @param {string} query
 * @param {string} store
 * @param {AbortSignal | undefined} signal
 * @returns {Promise<import('./domain/foodvision.js').Product[] | Error>}
 */
async function searchOnce(query, store, signal) {
  let limited = false;
  let answered = false;
  for (const [url, ms] of /** @type {const} */ ([
    [offSearchaliciousUrl(query, store), 10000],
    [offSearchUrl(query, store), 20000],
  ])) {
    let res;
    try {
      res = await fetchWithTimeout(url, signal, ms);
    } catch {
      throwIfAborted(signal);
      continue;
    }
    if (res.status === 429) {
      limited = true;
      continue;
    }
    if (!res.ok) continue;
    const json = await res.json().catch(() => null);
    if (json === null) continue;
    const found = parseOffSearch(json);
    if (found.length) return found;
    // Treffer ohne Nährwerte: die ersten 8 einzeln nachladen
    const codes = offSearchCodes(json).slice(0, 8);
    if (!codes.length) {
      // Keine Treffer: die andere Suche könnte anders filtern, daher noch versuchen
      answered = true;
      continue;
    }
    const loaded = await Promise.all(codes.map((c) => lookupBarcode(c, signal).catch(() => null)));
    throwIfAborted(signal);
    return loaded.filter((p) => p !== null);
  }
  if (answered) return [];
  if (limited) return new Error('Zu viele Suchen in kurzer Zeit. Bitte eine Minute warten.');
  return offUnavailable();
}

/**
 * Verfügbare Modelle des Anbieters (für die Auswahl in den Einstellungen).
 * @param {Provider} provider
 * @param {string} key
 * @returns {Promise<string[]>}
 */
export async function listModels(provider, key) {
  const mod = await loadSdk(provider);
  if (provider === 'openai') {
    /** @type {typeof import('openai').default} */
    const OpenAI = mod.default;
    const client = new OpenAI({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 0 });
    const ids = [];
    try {
      for await (const m of client.models.list()) if (/^(gpt|o\d)/.test(m.id)) ids.push(m.id);
    } catch (err) {
      throw explainOpenAI(err, OpenAI);
    }
    return ids.sort().reverse();
  }
  /** @type {typeof import('@anthropic-ai/sdk').default} */
  const Anthropic = mod.default;
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 0 });
  const ids = [];
  try {
    for await (const m of client.models.list()) ids.push(m.id);
  } catch (err) {
    throw explainAnthropic(err, Anthropic);
  }
  return ids;
}

/**
 * Verbindungsfehler genauer erklären. Der Browser meldet nur «Load failed» oder «Failed to fetch»,
 * egal ob das Gerät offline ist, ein Netz den Dienst sperrt oder iOS die App im Hintergrund
 * angehalten hat. Darum: Offline-Status prüfen, Ursache anhängen, typische Gründe nennen.
 * @param {unknown} err
 * @param {string} host
 * @param {number} [t0] Startzeit der Anfrage (ms); die Dauer hilft bei der Ursachensuche
 * @param {boolean} [started] Der Dienst hatte schon geantwortet, die Verbindung riss danach ab
 * @returns {string}
 */
export function connectionMessage(err, host, t0, started = false) {
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!online) return 'Kein Internet. Die KI-Erfassung braucht eine Verbindung.';
  const secs = t0 ? Math.round((Date.now() - t0) / 1000) : null;
  const detail = [rootCause(err), secs !== null ? `nach ${secs} s` : ''].filter(Boolean).join(', ');
  const info = detail ? ` (${detail})` : '';
  if (started)
    return (
      `Die Verbindung zu ${host} ist während der Antwort abgebrochen${info}. ` +
      'Häufige Gründe: schwacher Empfang, Wechsel zwischen WLAN und Mobilnetz, oder die App wurde verlassen bzw. der Bildschirm gesperrt. ' +
      'Tipp: In der App bleiben und «Erneut versuchen».'
    );
  return (
    `Keine Verbindung zu ${host}${info}, obwohl das Gerät online ist. ` +
    'Häufige Gründe: die App wurde während der Auswertung verlassen oder der Bildschirm gesperrt, ' +
    'oder das WLAN (z. B. Firmennetz), ein VPN oder ein Inhaltsblocker sperrt KI-Dienste. ' +
    'Tipp: In der App bleiben und «Erneut versuchen», sonst WLAN aus und mit mobilen Daten probieren.'
  );
}

/**
 * Meldung des Browsers hinter dem SDK-Fehler (z. B. «Load failed»), ohne die nichtssagende
 * SDK-Meldung «Connection error.».
 * @param {unknown} err
 */
function rootCause(err) {
  if (!(err instanceof Error)) return '';
  if (err.cause instanceof Error) return err.cause.message;
  return /^connection error\.?$/i.test(err.message) ? '' : err.message.slice(0, 80);
}

/** @typedef {ReturnType<typeof watch>} Watch */

/**
 * Verständliche Fehlermeldung aus den typisierten SDK-Fehlern (Anthropic).
 * @param {unknown} err
 * @param {typeof import('@anthropic-ai/sdk').default} A
 * @param {number} [t0] Startzeit der Anfrage (ms)
 * @param {Watch} [w]
 * @returns {AiError}
 */
function explainAnthropic(err, A, t0, w) {
  return explain(
    err,
    A,
    'api.anthropic.com',
    t0,
    w,
    'Die Anfrage wurde abgelehnt. Häufigste Ursache: Guthaben des API-Kontos aufgebraucht.',
  );
}

/**
 * Verständliche Fehlermeldung aus den typisierten SDK-Fehlern (OpenAI).
 * @param {unknown} err
 * @param {typeof import('openai').default} O
 * @param {number} [t0] Startzeit der Anfrage (ms)
 * @param {Watch} [w]
 * @returns {AiError}
 */
function explainOpenAI(err, O, t0, w) {
  return explain(err, O, 'api.openai.com', t0, w, 'Die Anfrage wurde abgelehnt (ungültige Anfrage oder Modell ohne Bildunterstützung).');
}

/**
 * Beide SDKs haben dieselben Fehlerklassen. Alles, was keine Antwort des Dienstes ist
 * (auch rohe Browserfehler wie «Load failed» mitten im Datenstrom), ist ein Verbindungsfehler.
 * @param {unknown} err
 * @param {typeof import('openai').default | typeof import('@anthropic-ai/sdk').default} S
 * @param {string} host
 * @param {number | undefined} t0
 * @param {Watch | undefined} w
 * @param {string} badRequest
 * @returns {AiError}
 */
function explain(err, S, host, t0, w, badRequest) {
  if (err instanceof AiError) return err;
  const lost = () => new AiError(connectionMessage(err, host, t0, w?.started()), w?.kind() ?? 'connection');
  // Eigener Abbruch nach langer Stille: für den Nutzer ein Verbindungsfehler, kein «Abgebrochen»
  if (w?.stalled()) return lost();
  if (err instanceof S.APIUserAbortError) return new AiError('Abgebrochen.');
  if (err instanceof S.AuthenticationError) return new AiError('Der API-Schlüssel ist ungültig. Bitte unter Profil → KI-Erfassung prüfen.');
  if (err instanceof S.PermissionDeniedError) return new AiError('Der API-Schlüssel hat keine Berechtigung für dieses Modell.');
  if (err instanceof S.NotFoundError)
    return new AiError('Das gewählte Modell gibt es nicht. Bitte unter Profil → KI-Erfassung ein anderes wählen.');
  if (err instanceof S.RateLimitError) return new AiError('Zu viele Anfragen oder Guthaben aufgebraucht. Bitte später erneut versuchen.');
  if (err instanceof S.BadRequestError) return new AiError(badRequest);
  if (err instanceof S.APIConnectionTimeoutError) return new AiError('Zeitüberschreitung. Bitte erneut versuchen.', 'connection');
  if (err instanceof S.APIConnectionError) return lost();
  if (err instanceof S.APIError)
    return new AiError(`Dienst nicht verfügbar (Fehler ${err.status ?? 'unbekannt'}). Bitte später erneut versuchen.`);
  return lost();
}
